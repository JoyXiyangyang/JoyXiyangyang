// Run node scripts/profile.mjs to rebuild the five self-contained SVGs.
// All text, lighting, motion and masks are separate from the original drawings.
import { readFile, writeFile } from 'node:fs/promises'

const asset = name => new URL('../assets/' + name, import.meta.url)
const webp = async name => 'data:image/webp;base64,' + await readFile(asset(name + '.webp'), 'base64')
const save = (name, data) => writeFile(asset(name + '.svg'), data.trim() + '\n')
const font = "'Segoe UI','PingFang SC','Microsoft YaHei','Noto Sans CJK SC',sans-serif"
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
let seed = 1129
function rng(lo, hi) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return +(lo + (hi - lo) * seed / 2 ** 32).toFixed(2)
}

const stops = points => points.map(([offset, alpha]) =>
  `<stop offset="${offset}" stop-color="white" stop-opacity="${alpha}"/>`).join('')

// Disturb only the alpha channel at the outer edge. The line art stays crisp.
function feather(w, h, header = false) {
  const area = `x="0" y="0" width="${w}" height="${h}"`
  const fade = (a, b) => stops([[0,0],[a,0],[b,1],[1-b,1],[1-a,0],[1,0]])
  return `
  <linearGradient id="sides">${fade(.006, header ? .098 : .055)}</linearGradient>
  <linearGradient id="ends" x2="0" y2="1">${fade(.024, header ? .23 : .137)}</linearGradient>
  <filter id="bristles" filterUnits="userSpaceOnUse" ${area} color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".013 .072" numOctaves="3" seed="7" result="fibers"/>
    <feDisplacementMap in="SourceGraphic" in2="fibers" scale="${h*.29}" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <mask id="rim" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="url(#sides)"/></mask>
  <mask id="cloud" maskUnits="userSpaceOnUse" ${area}>
    <g filter="url(#bristles)"><rect ${area} mask="url(#rim)" fill="url(#ends)"/></g>
  </mask>
  <mask id="soft" maskUnits="userSpaceOnUse" ${area}>
    <rect ${area} mask="url(#rim)" fill="url(#ends)"/>
  </mask>`
}

// Establish two opposing vanishing points on the irises in the 2172 x 724 scan.
function gaze(x, y, side, color, delay) {
  const rays = repeat(19, i => {
    const angle = rng(-54, 54)
    const start = rng(150, 360)
    const length = rng(155, 424)
    return `
    <path transform="rotate(${angle})" d="M${start} 0h${length}l-22 ${rng(1.6,6)}Z"
      class="ray" fill="${i%3 ? color : '#fff'}" style="--d:-${rng(0,4)}s;--t:${rng(1.9,4.5)}s"/>`
  })
  const embers = repeat(20, i => `
    <g transform="rotate(${rng(-64,64)}) translate(${rng(120,455)} 0)">
      <path d="M-9 0L0 -4L${rng(4,21)} 0L0 4Z" fill="${i%4 ? color : 'white'}" class="ash"
        style="--d:-${rng(0,4)}s;--t:${rng(2.7,4.6)}s"/>
    </g>`)
  return `
  <g transform="translate(${x} ${y}) scale(${side} 1)" style="--lag:${delay}s">
    <g>${rays}${embers}</g>
    <g class="pulse">
      <ellipse rx="165" ry="96" fill="url(#glow${side})"/>
      <path fill="${color}" d="M-325 22L0 -7L292 -20L0 7Z"/>
      <path fill="white" d="M-243 16L0 -3L232 -15L0 3Z"/>
      <path fill="white" d="M0 -67Q4 -4 73 0Q5 4 0 67Q-5 4 -73 0Q-5 -4 0 -67"/>
    </g>
  </g>`
}

const cover = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="2172" height="598" viewBox="0 0 2172 598" role="img" aria-labelledby="title">
<title id="title">JoyXiyangyang · 無下限 — 五条悟与宿傩对视</title>
<defs>${feather(2172,598,true)}
  <radialGradient id="glow1"><stop stop-color="white"/><stop offset=".29" stop-color="#00eeff" stop-opacity=".82"/><stop offset="1" stop-color="#00adff" stop-opacity="0"/></radialGradient>
  <radialGradient id="glow-1"><stop stop-color="white"/><stop offset=".26" stop-color="#ff382e" stop-opacity=".82"/><stop offset="1" stop-color="#ff0015" stop-opacity="0"/></radialGradient>
  <linearGradient id="sweep"> <stop stop-color="#00cfff" stop-opacity="0"/><stop offset=".37" stop-color="#4ceaff"/><stop offset=".55" stop-color="#fff"/><stop offset=".76" stop-color="#ff5858"/><stop offset="1" stop-color="#ff122a" stop-opacity="0"/></linearGradient>
  <text id="name" text-anchor="middle" textLength="890" lengthAdjust="spacingAndGlyphs"
    font-family="'Segoe UI',Arial,Helvetica,sans-serif" font-weight="800" font-size="142" letter-spacing="2">JoyXiyangyang</text>
  <clipPath id="letters"><use xlink:href="#name"/></clipPath>
</defs>
<style>
  @keyframes gleam{0%,14%,100%{opacity:.07;transform:scale(.25)}30%{opacity:1;transform:scale(1.1)}38%{opacity:.72;transform:scale(.78)}63%{opacity:.16;transform:scale(.53)}}
  @keyframes dart{0%,53%,100%{opacity:0}0%{translate:132px 0}12%{opacity:.85}53%,100%{translate:-118px 0}}
  @keyframes drift{0%,100%{opacity:0}0%{transform:translate(-36px,28px) scale(.25)}37%{opacity:.96}100%{transform:translate(128px,-62px) scale(1.16)}}
  @keyframes pass{0%,42%{transform:translateX(-850px)}76%,100%{transform:translateX(570px)}}
  .pulse{animation:gleam 4.8s ease-in-out var(--lag) infinite}
  .ray{animation:dart var(--t) ease-out var(--d) infinite;opacity:0;transform-box:fill-box}
  .ash{animation:drift var(--t) ease-in-out var(--d) infinite}
  .gloss{animation:pass 4.8s ease-in-out infinite}
  @media(prefers-reduced-motion:reduce){*{animation:none!important}.pulse{opacity:.45}.gloss,.ash{display:none}}
</style>
<g mask="url(#soft)"><g mask="url(#cloud)">
  <image xlink:href="${await webp('duel')}" y="-58" width="2172" height="724"/>
${gaze(345,263,1,'#06dfff',-.55)}
${gaze(1797,249,-1,'#ff2a36',-2.95)}
  <g transform="translate(1074 312) rotate(-3) skewX(-10)">
    <use xlink:href="#name" x="-4" y="6" fill="#00caff"/>
    <use xlink:href="#name" x="5" y="2" fill="#ff273f"/>
    <use xlink:href="#name" fill="white" stroke="black" stroke-width="3.5" paint-order="stroke"/>
    <g clip-path="url(#letters)"><rect class="gloss" width="365" height="234" y="-165" fill="url(#sweep)"/></g>
  </g>
  <g transform="translate(1080 416) rotate(-3)">
    <path d="M-416 -9l166 -14 -7 12 -91 5 45 -5Z" fill="#18dcff"/>
    <path d="M416 -22l-166 14 7 -12 91 -6 -45 6Z" fill="#ff2936"/>
    <text fill="#fff" text-anchor="middle" font-family="${font}" font-size="45" font-weight="800" letter-spacing="7" textLength="414" lengthAdjust="spacingAndGlyphs">LIMITLESS　無下限</text>
  </g>
</g></g>
</svg>`
await save('duel-header', cover)


// Extract the ink coverage from the channel absent in each painted sky.
// Fade to the untouched illustration on the portrait side to keep its whites.
function sky(art, blue, w, h, compact) {
  const x1 = blue ? 0 : 1, x2 = 1 - x1
  const paintWidth = compact ? (blue ? 834 : 753) : w
  const wash = blue ? '#00afff' : '#fa0c1c'
  const channel = blue ? '-1 0 0' : '0 -1 0'
  const mix = [[0,0],[.4,0],[.58,.33],[.73,1]]
  const silhouette = blue ? '' : 'translate(1200 0) scale(-1 1)'
  const paper = compact ? '<rect width="650" height="276" fill="url(#opaque)"/>' :
    `<g transform="${silhouette}" filter="url(#bristles)">
      <path d="M675 -28 Q525 157 451 198 Q510 264 574 322 L672 450 H1250 V-28Z"
        fill="white" filter="url(#mist)"/>
    </g>`
  const ink = compact ? [[0,.22],[.38,.46],[.64,.89],[1,1]] : [[0,.68],[.25,.83],[.49,1],[1,1]]
  const area = `width="${w}" height="${h}"`
  return `<defs>${feather(w, h)}
    <image id="art" x="${blue ? w-paintWidth : 0}" width="${paintWidth}" height="${h}" preserveAspectRatio="xMidYMid slice" xlink:href="${art}"/>
    <linearGradient id="opaque" x1="${x1}" x2="${x2}">${stops(mix)}</linearGradient>
    <linearGradient id="sky" x1="${x1}" x2="${x2}">${stops(ink).replaceAll('white',wash)}</linearGradient>
    <linearGradient id="bottom" x2="0" y2="1">${stops([[0,1],[compact ? (blue ? .54 : .51) : .88,1],[1,0]])}</linearGradient>
    <filter id="removePaper" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${channel} 0 1"/>
    </filter>
    <mask id="strokes"><use xlink:href="#art" filter="url(#removePaper)"/></mask>
    <filter id="mist" x="-20%" width="140%" y="-30%" height="160%"><feGaussianBlur stdDeviation="33 12"/></filter>
    <mask id="original">${paper}</mask>
    <mask id="foot"><rect ${area} fill="url(#bottom)"/></mask>
  </defs>
  <g mask="url(#foot)"><g mask="url(#soft)"><g mask="url(#cloud)">
    <rect ${area} fill="url(#sky)" mask="url(#strokes)"/>
    <use xlink:href="#art" mask="url(#original)"/>
  </g></g></g>`
}

const panels = [
  {
    name: 'gojo', title: 'Hi, I’m XYY', icon: 'glasses',
    lines: [
      '个人兴趣爱好<tspan class="key">开发者</tspan>。',
      '<tspan class="bold">2022 年 7 月</tspan> 加入 GitHub。',
      '欢迎来 <tspan class="link">艾萨克的石村一号</tspan> 串门。',
      '<tspan class="bold">2.5条悟</tspan>会赢的。真的假的'
    ],
    domain: '无量空处', english: 'UNLIMITED VOID'
  },
  {
    name: 'sukuna', title: '宿傩的回复', icon: 'shrine',
    lines: [
      '五条呢？怎么只来了 <tspan class="bold">2.5 条</tspan>？',
      '另一半在 <tspan class="key" font-family="Consolas,monospace">dev</tspan> 分支，马上合并。',
      '行，我等他。还要多久？',
      '合并失败，双方都改了<tspan class="bold">结局</tspan>。'
    ],
    speakers: ['宿傩','XYY','宿傩','GitHub'],
    domain: '伏魔御厨子', english: 'MALEVOLENT SHRINE'
  }
]

function panel(info, art, icon, compact) {
  const blue = info.name === 'gojo'
  const w = compact ? 650 : 1200, h = compact ? 490 : 410
  const edge = n => blue ? n : w - n
  const accent = blue ? '#00b2f2' : '#fa263e'
  const label = blue ? '#0068aa' : '#ae1230'
  const light = blue ? '#76e2ff' : '#ff9ca6'
  const mark = compact ? 31 : 45
  const size = compact ? 30 : 25
  const body = mark + (compact ? 26 : 25)
  const text = (x, y, s, cls='') => `<text x="${edge(x)}" y="${y}" class="${cls}">${s}</text>`
  const iconWidth = compact ? 51 : 43
  const headingX = mark - 11
  const headingIcon = icon.replace(/<svg .*?viewBox=/,
    `<svg x="${blue ? headingX : edge(headingX)-iconWidth}" y="${compact ? 33 : 34}" width="${iconWidth}" height="${compact ? 41 : 34}" viewBox=`)
  const rows = compact ? (blue ? [139,215,291,367] : [127,254,312,370]) : [132,191,250,309]
  const dialogue = info.lines.map((line,i) => {
    const y = rows[i]
    let row = `<path fill="${accent}" transform="translate(${edge(mark)} ${y-size*.35})" d="M0 -13Q1 -3 12 0Q2 2 0 13Q-2 2 -12 0Q-1 -3 0 -13Z"/>`
    if (blue) return row + text(body,y,line)
    const offset = body + (compact ? 111 : 100)
    row += text(body,y,info.speakers[i],'speaker')
    if (compact && i === 0) {
      const [part1,part2] = line.split('来了')
      return row + text(offset,y,part1) + text(offset,y+50,'来了'+part2)
    }
    return row + text(offset,y,line)
  }).join('\n    ')
  const base = compact ? 447 : 373
  const badge = compact ? 125 : 106
  const left = mark-11
  const next = left + badge + (compact ? 18 : 16)
  const tagX = next + info.domain.length * (compact ? 28 : 24) + 16
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title about" xml:lang="zh-CN">
  <title id="title">${info.title}</title>
  <desc id="about">${info.lines.map((line,i)=>(blue ? '' : info.speakers[i]+'　') + line.replace(/<[^>]+>/g,'')).join('　')}　领域展开 · ${info.domain}</desc>
  <style>
    text{font-family:${font};fill:#0b1829;font-size:${size}px;font-weight:500;stroke:white;stroke-opacity:.91;stroke-width:${compact ? 5 : 4}px;stroke-linejoin:round;paint-order:stroke fill}
    .head{font-weight:800;font-size:${compact ? 41 : 36}px}
    .bold,.domain{font-weight:750}
    .link,.speaker,.key,.tag{fill:${label};font-weight:700}
    .link{text-decoration:underline}
    .speaker{font-size:${compact ? 27 : 24}px}
    .tag{font-size:${compact ? 24 : 20}px}
    .domain{font-size:${compact ? 28 : 24}px}
    .en{font-size:${compact ? 20 : 17}px;letter-spacing:1px;font-weight:650}
    @media(prefers-color-scheme:dark){
      text{fill:#f6faff;stroke:#0d1117}
      .link,.speaker,.key,.tag{fill:${light}}
    }
  </style>
  ${sky(art,blue,w,compact ? (blue ? 276 : 250) : h,compact)}
  <g text-anchor="${blue ? 'start' : 'end'}">
    ${headingIcon}
    ${text(headingX + iconWidth + 14,compact ? 69 : 64,info.title,'head')}
    ${dialogue}
    <rect x="${blue ? left : edge(left)-badge}" y="${base-(compact ? 31 : 26)}" width="${badge}" height="${compact ? 43 : 36}" rx="9" stroke="${accent}" stroke-opacity=".7" fill="${accent}" fill-opacity=".075"/>
    ${text(left + (compact ? 14.5 : 13),base,'领域展开','tag')}
    ${text(next,base+1,info.domain,'domain')}
    ${text(tagX,base,info.english,'en')}
  </g>
</svg>`
}
for (const item of panels) {
  const art = await webp(item.name + '-ink')
  const icon = (await readFile(asset('ui/'+item.icon+'.svg'),'utf8')).trim().replaceAll('\r','')
  for (const compact of [false,true]) {
    await save(item.name + (compact ? '-compact' : '-profile'), panel(item,art,icon,compact))
  }
}

// Rebuild the self-contained GitHub footer with: node scripts/footer.mjs
// Keep the original manga drawing intact. All motion is in the light and water.
import { readFile, writeFile } from 'node:fs/promises'

const asset = name => new URL('../assets/' + name, import.meta.url)
const art = await readFile(asset('infinity.webp'), 'base64')
let seed = 20261228
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32)
const between = (lo, hi) => lo + (hi - lo) * random()
const fix = n => +n.toFixed(1)
const repeat = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('')

// Motion coordinates use the same 1268 x 423 frame as the profile illustration.
// Each accretion stream passes behind the central disk, with an inverted reflection.
const currents = [
  'M524 113 C249 154 18 204 455 252',
  'M737 267 C1027 178 1139 100 777 126',
  'M485 114 C-81 172 -94 247 415 256',
  'M765 263 C1337 171 1279 18 781 118',
  'M466 126 C184 164 72 222 417 245',
  'M811 250 C1157 186 1216 29 806 117'
]
const flow = currents.map((d, i) => `
    <g style="--t:${[5.7,5.7,8.6,8.6,7.1,7.1][i]}s; --d:-${i * 1.33}s">
      <path d="${d}" pathLength="1000" class="flow" stroke="#20d4ff" opacity=".6" stroke-width="7" stroke-dasharray="2 25 38 935"/>
      <path d="${d}" pathLength="1000" class="flow" stroke-width="${[3,3,1.5,1.5,2,2][i]}" stroke-dasharray="2 7 12 8 86 360 4 12 34 475"/>
    </g>`).join('')

// The beginning and end of each flight are occluded by the disk or faded out.
function comet(path, seconds, offset, scale) {
  return `<g class="comet">
      <animateMotion path="${path}" dur="${seconds}s" begin="-${offset}s" rotate="auto" repeatCount="indefinite"/>
      <g transform="scale(${scale})">
        <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.18;.8;1" dur="${seconds}s" begin="-${offset}s" repeatCount="indefinite"/>
        <ellipse cx="-11" rx="46" ry="11" fill="url(#shine)"/>
        <circle r="21" fill="url(#shine)"/>
        <path d="M-64 0L0 -1.9L18 0L0 1.9Z" fill="#edffff"/>
        <use xlink:href="#spark" transform="scale(1.1 1.66)"/>
      </g>
    </g>`
}

function stars(group) {
  const twinkles = repeat(14, () => {
    const x = between(58, 515)
    const y = between(18, 264)
    const size = between(.28, 1.04)
    return `<use xlink:href="#spark" transform="translate(${fix(random() > .5 ? x : 1268 - x)} ${fix(y)}) scale(${size.toFixed(2)})"/>`
  })
  const motes = repeat(46, () => {
    let x = between(15, 1253), y = between(11, 285)
    if (Math.hypot(x - 630, y - 199) < 170) x += x < 630 ? -211 : 211
    return `M${fix(x)} ${fix(y)}h.2`
  })
  return `<g class="sky" style="--d:-${group * 1.75}s;--t:${[6.2,8.2,7.8,9.6][group]}s">
      <path d="${motes}" stroke="${group % 2 ? '#87f9ff' : '#fff'}" stroke-linecap="round" stroke-width="${1.5 + group * .44}"/>
      ${twinkles}
    </g>`
}

function shimmer(group) {
  const lines = repeat(34, () => {
    const y = between(283, 407)
    let x = between(84, 1184)
    if (Math.abs(x - 633) < 45) x += 100
    const w = between(5, 30)
    return `M${fix(x)} ${fix(y)}l${fix(w)} -.8 -${fix(w*.75)} 1.8z`
  })
  return `<path class="glints" fill="${group % 2 ? '#b5ffff' : '#fff'}" style="--d:-${group * .84}s;--t:${(3.6 + group * .28).toFixed(1)}s" d="${lines}"/>`
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1268" height="423" viewBox="0 0 1268 423" role="img" aria-labelledby="title">
  <title id="title">无量空处 · 光流环绕，星屑飘散，水纹从脚下荡开</title>
  <style>
    .flow { animation: stream var(--t) linear var(--d) infinite }
    .sky { animation: rise var(--t) ease-in-out var(--d) infinite }
    .glints { animation: glitter var(--t) ease-in-out var(--d) infinite }
    .corona { animation: orbit 27s linear infinite; transform-origin: 630px 199px }
    .light { animation: breathe 4.8s ease-in-out infinite alternate }
    .wave { opacity: 0; animation: spread 6.6s cubic-bezier(.25,.52,.64,.97) var(--d) infinite }
    .flash { animation: sweep 8.3s ease-in-out infinite }
    @keyframes stream { to { stroke-dashoffset: -1000 } }
    @keyframes orbit { to { transform: rotate(360deg) } }
    @keyframes breathe { from { opacity: .16 } to { opacity: .92 } }
    @keyframes sweep {
      0% { opacity: 0; transform: translateX(-520px) }
      12%, 72% { opacity: .92 }
      90%, 100% { opacity: 0; transform: translateX(1510px) }
    }
    @keyframes rise {
      0% { opacity: 0; transform: translate(-6px,20px) }
      28% { opacity: .92 }
      50% { opacity: .35 }
      68% { opacity: .96 }
      100% { opacity: 0; transform: translate(12px,-46px) }
    }
    @keyframes glitter {
      0%,100% { opacity: .08; transform: translate(-7px,-1px) }
      48% { opacity: .88; transform: translate(6px,1.2px) }
    }
    @keyframes spread {
      0% { opacity: 0; transform: scale(.07) }
      12% { opacity: .96 }
      50% { opacity: .64 }
      100% { opacity: 0; transform: scale(1.22) }
    }
    @media (prefers-reduced-motion: reduce) {
      .comet { display: none }
      .flow,.sky,.glints,.corona,.wave,.light,.flash { animation: none }
      .flow,.sky,.glints,.corona,.light { opacity: .32 }
      .wave,.flash { opacity: 0 }
    }
  </style>
  <defs>
    <linearGradient id="sides">
      <stop stop-color="white" stop-opacity="0"/><stop offset=".025" stop-color="white" stop-opacity="0"/>
      <stop offset=".08" stop-color="white" stop-opacity=".44"/><stop offset=".17" stop-color="white"/>
      <stop offset=".83" stop-color="white"/><stop offset=".92" stop-color="white" stop-opacity=".44"/>
      <stop offset=".975" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="white" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="ends" x2="0" y2="1">
      <stop stop-color="white" stop-opacity="0"/><stop offset=".025" stop-color="white" stop-opacity="0"/>
      <stop offset=".11" stop-color="white" stop-opacity=".86"/><stop offset=".18" stop-color="white"/>
      <stop offset=".805" stop-color="white"/><stop offset=".91" stop-color="white" stop-opacity=".73"/>
      <stop offset=".975" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="white" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="corners" r=".63">
      <stop offset=".56" stop-color="white"/><stop offset=".79" stop-color="white" stop-opacity=".87"/>
      <stop offset=".98" stop-color="white" stop-opacity="0"/>
    </radialGradient>
    <filter id="mist" x="-5%" y="-10%" width="110%" height="120%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".014 .033" numOctaves="3" seed="8" result="grain"/>
      <feDisplacementMap in="SourceGraphic" in2="grain" scale="58" xChannelSelector="R" yChannelSelector="G"/>
      <feGaussianBlur stdDeviation="3.2"/>
    </filter>
    <mask id="horizontal"><rect width="1268" height="423" fill="url(#sides)"/></mask>
    <mask id="vertical"><rect width="1268" height="423" fill="url(#ends)"/></mask>
    <radialGradient id="center">
      <stop offset=".6" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="rolloff" x2="0" y2="1">
      <stop stop-color="white" stop-opacity="0"/><stop offset=".042" stop-color="white"/>
      <stop offset=".925" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/>
    </linearGradient>
    <mask id="frame"><rect width="1268" height="423" fill="url(#rolloff)"/></mask>
    <mask id="dissolve" maskUnits="userSpaceOnUse" x="0" y="0" width="1268" height="423">
      <g filter="url(#mist)">
        <g mask="url(#horizontal)">
          <rect width="1268" height="423" fill="url(#corners)" mask="url(#vertical)"/>
        </g>
      </g>
      <ellipse cx="632" cy="164" rx="227" ry="206" fill="url(#center)"/>
    </mask>
    <radialGradient id="shine">
      <stop stop-color="white"/><stop offset=".14" stop-color="#93ffff" stop-opacity=".88"/>
      <stop offset=".48" stop-color="#00caff" stop-opacity=".48"/><stop offset="1" stop-color="#00afff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="halo">
      <stop offset=".72" stop-color="#00bcff" stop-opacity="0"/><stop offset=".852" stop-color="#16bdff" stop-opacity=".08"/>
      <stop offset=".89" stop-color="#48e6ff" stop-opacity=".65"/><stop offset=".916" stop-color="white" stop-opacity=".75"/>
      <stop offset="1" stop-color="#20beff" stop-opacity="0"/>
    </radialGradient>
    <path id="spark" fill="#efffff" d="M0 -8Q.7 -1 6 0Q.6 1 0 8Q-.6 .9 -6 0Q-.7 -1 0 -8Z"/>
    <clipPath id="space">
      <path d="M0 0H1268V272H798A183 183 0 1 0 462 272H0Z"/>
    </clipPath>
    <clipPath id="sky"><rect width="1268" height="272"/></clipPath>
    <clipPath id="horizon"><path d="M0 230H615V303H0ZM650 230H1268V303H650Z"/></clipPath>
    <clipPath id="water"><path d="M0 276H620V420H0ZM646 276H1268V420H646Z"/></clipPath>
    <g id="streams" fill="none" stroke="#fff" stroke-linecap="round">${flow}
    </g>
    <radialGradient id="vapor">
      <stop stop-color="#85fbff" stop-opacity=".82"/><stop offset="1" stop-color="#00afff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g mask="url(#frame)"><g mask="url(#dissolve)">
    <image width="1268" height="423" preserveAspectRatio="none" xlink:href="data:image/webp;base64,${art}"/>
    <g clip-path="url(#space)">
      <use xlink:href="#streams" opacity=".87"/>
      <g class="light">
        <ellipse cx="285" cy="182" rx="199" ry="35" transform="rotate(-13 285 182)" fill="url(#vapor)"/>
        <ellipse cx="984" cy="175" rx="174" ry="37" transform="rotate(-15 984 175)" fill="url(#vapor)"/>
      </g>
      ${comet(currents[2], 5.6, .4, 1.05)}
      ${comet(currents[3], 5.6, 3.2, 1.05)}
      ${comet(currents[0], 4.8, 2.2, .68)}
      ${comet(currents[1], 4.8, .6, .68)}
    </g>
    <circle class="light" clip-path="url(#sky)" cx="630" cy="199" r="202" fill="url(#halo)"/>
    <g clip-path="url(#space)">
      <g class="corona" fill="none" stroke="#cdffff">
        <circle cx="630" cy="199" r="185.5" stroke-width="2" stroke-dasharray="20 49 4 13 71 150"/>
        <circle cx="630" cy="199" r="190" stroke-width="1" stroke-dasharray="1 11 1 21 8 17"/>
      </g>
    </g>
    ${repeat(4,stars)}
    <g clip-path="url(#water)">
      <use xlink:href="#streams" transform="translate(0 471) scale(1 -.7)" opacity=".53"/>
      ${repeat(4,shimmer)}
      <g transform="translate(632 319)" fill="none" stroke="#beffff">
        ${repeat(4, i => `<g class="wave" style="--d:${-1.65 * i}s">
          <ellipse rx="255" ry="25" stroke-width="1.75"/>
          <ellipse rx="243" ry="23" stroke-width="4" stroke="#1edaff" opacity=".36"/>
        </g>`)}
      </g>
    </g>
    <g clip-path="url(#horizon)">
      <g class="flash">
        <ellipse cy="272" rx="176" ry="9" fill="url(#shine)"/>
        <ellipse cy="272" rx="23" ry="24" fill="url(#shine)"/>
        <use xlink:href="#spark" transform="translate(0 272) scale(1.3 2.2)"/>
      </g>
    </g>
  </g></g>
</svg>
`
await writeFile(asset('unlimited-void.svg'), svg)

import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { setTimeout as pause } from 'node:timers/promises'

const labels = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const calendar = 'https://github.com/users/JoyXiyangyang/contributions'

// Only read the public calendar. No token or repository access is needed.
export function parseCalendar(html) {
  const days = new Map()
  const tooltips = new Map()
  for (const [, attrs, value] of html.matchAll(/<tool-tip\b([^>]*)>\s*(No|[\d,]+) contributions? on /gi)) {
    const id = attrs.match(/\bfor="([^"]+)"/)?.[1]
    if (id) tooltips.set(id, value === 'No' ? 0 : Number(value.replaceAll(',', '')))
  }
  for (const [cell] of html.matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
    const date = cell.match(/data-date="(\d{4}-\d{2}-\d{2})"/)?.[1]
    const count = tooltips.get(cell.match(/\bid="([^"]+)"/)?.[1])
    if (!date || !Number.isSafeInteger(count) || days.has(date)) throw Error('Unrecognized calendar cell')
    days.set(date, count)
  }
  const reported = html.match(/([\d,]+)\s+contributions?\s+in the last year/i)?.[1]
  const total = [...days.values()].reduce((a, b) => a + b, 0)
  if (days.size < 365 || days.size > 373 || total !== Number(reported?.replaceAll(',', ''))) {
    throw Error('Incomplete calendar or mismatched contribution count')
  }
  return [...days].sort(([a], [b]) => a.localeCompare(b))
}

export function summarize(days) {
  const counts = Array(7).fill(0)
  let total = 0, active = 0, streak = 0, longest = 0, peak = 0, record = '', previous
  for (const [date, count] of days) {
    const time = Date.parse(date)
    if (previous && time - previous !== 86400000) throw Error('Gap in calendar dates')
    previous = time
    counts[(new Date(time).getUTCDay() + 6) % 7] += count
    total += count
    if (count) active++
    streak = count ? streak + 1 : 0
    longest = Math.max(longest, streak)
    if (count >= peak) { peak = count; record = date }
  }
  return { total, counts, active, longest, peak, record, asOf: days.at(-1)[0] }
}

export function summaryText({ total, counts, active, longest, peak, record, asOf }) {
  return [
    `过去一年，累计 **${total} 次贡献**，活跃 **${active} 天**。`,
    '',
    `- 最长连续活跃　**${longest} 天**`,
    '',
    peak ? `- 单日最高　**${peak} 次**（${record}）` : '',
    '',
    '<details>',
    `<summary>展开每日分布　<sub>截至 ${asOf}</sub></summary>`,
    '',
    '<br clear="both">',
    '',
    '<img align="right" width="44%" src="./assets/weekday-activity.svg" alt="过去一年按星期汇总的贡献次数">',
    '',
    ...labels.map((name, i) => `- ${name}　**${counts[i]}** 次`),
    '',
    '<br clear="both">',
    '',
    '</details>'
  ].join('\n')
}

export function chart({ counts }) {
  const max = Math.max(1, ...counts)
  const bars = counts.map((n, i) => {
    const x = 54 + i * 72, h = Math.round(n * 165 / max), top = 247 - h
    return `    <g transform="translate(${x} 0)">
      <rect x="-19" y="${top}" width="38" height="${h}" rx="${Math.min(8,h/2)}" fill="url(#${n === max ? 'ice' : 'sea'})"/>
      <text class="value" y="${top - 12}" fill="${n === max ? '#62f1ff' : '#f2f9ff'}">${n}</text>
      <text class="day" y="286" fill="#c1dcf5"><tspan class="prefix">周</tspan>${labels[i].slice(1)}</text>
    </g>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -28 540 356" width="540" height="356" role="img" aria-labelledby="title">
  <title id="title">过去一年的贡献分布 · ${counts.map((c,i) => labels[i]+' '+c+' 次').join('，')}</title>
  <defs>
    <linearGradient id="sky" x2="1" y2=".6">
      <stop stop-color="#061c37"/><stop offset="1" stop-color="#020a18"/>
    </linearGradient>
    <linearGradient id="ice" x2="0" y2="1">
      <stop stop-color="#96ffff"/><stop offset=".45" stop-color="#00beff"/><stop offset="1" stop-color="#0363ef"/>
    </linearGradient>
    <linearGradient id="sea" x2="0" y2="1">
      <stop stop-color="#10baff"/><stop offset="1" stop-color="#1552c1"/>
    </linearGradient>
  </defs>
  <style>
    .value { font: bold 25px Arial, sans-serif }
    .day { font: 500 21px 'Microsoft YaHei', 'PingFang SC', sans-serif }
    @media (max-width: 225px) {
      .value { font-size: 40px }
      .day { font-size: 36px }
      .caption, .prefix { display: none }
    }
  </style>
  <rect width="540" height="312" rx="18" fill="url(#sky)"/>
  <g class="caption">
    <path d="M30 23H38L31 38H23ZM43 23H51L44 38H36Z" fill="#3adfff"/>
    <text x="65" y="38" fill="#cbeaff" font-family="Arial, sans-serif" font-size="19" font-weight="700" letter-spacing="3.2">WEEKDAY ACTIVITY</text>
    <path d="M459 30H516" stroke="#02bafa" stroke-width="2"/>
  </g>
  <path d="M19 82H521M19 137H521M19 192H521M19 247H521" stroke="#5a89bd" stroke-opacity=".32" stroke-dasharray="4 6"/>
  <g text-anchor="middle">
${bars.join('\n')}
  </g>
</svg>
`
}

async function fetchDays() {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(calendar, {
        headers: { 'Accept-Language': 'en-US', 'User-Agent': 'JoyXiyangyang-profile' },
        signal: AbortSignal.timeout(18000)
      })
      if (!res.ok) throw Error('Calendar HTTP ' + res.status)
      return parseCalendar(await res.text())
    } catch (error) {
      if (attempt === 3) throw error
      await pause(1500 * attempt)
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = summarize(await fetchDays())
  const file = new URL('../README.md', import.meta.url)
  const source = await readFile(file, 'utf8')
  const region = /(<!-- calendar:start -->)[\s\S]*?(<!-- calendar:end -->)/
  if (!region.test(source)) throw Error('README markers missing')
  const updated = source.replace(region, `$1\n${summaryText(data)}\n$2`)
  await writeFile(new URL('../assets/weekday-activity.svg', import.meta.url), chart(data))
  if (updated !== source) await writeFile(file, updated)
  console.log(data)
}

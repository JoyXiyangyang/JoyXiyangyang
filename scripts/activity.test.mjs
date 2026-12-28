import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCalendar, summarize, summaryText, chart } from './activity.mjs'

test('weekday totals, longest streak, latest tied maximum across New Year', () => {
  const sample = summarize([['2023-12-31', 2], ['2024-01-01', 4], ['2024-01-02', 0], ['2024-01-03', 4]])
  assert.deepEqual(sample, {
    total: 10, active: 3, peak: 4, record: '2024-01-03', asOf: '2024-01-03', longest: 2, counts: [4, 0, 4, 0, 0, 0, 2]
  })
  assert.match(summaryText(sample), /单日最高.*2024-01-03/)
  assert.match(summaryText(sample), /<details>[\s\S]*weekday-activity\.svg[\s\S]*<\/details>/)
  assert.match(chart(sample), /周一 4 次/)
  assert.throws(() => summarize([['2024-01-01', 1], ['2024-01-03', 1]]), /Gap/)
})

test('calendar cells are matched by ID, with no silent partial updates', () => {
  const cells = Array.from({ length: 366 }, (_, i) => {
    const date = new Date(Date.UTC(2024, 0, i+1)).toISOString().slice(0,10)
    return `<td data-date="${date}" id="d${i}"></td><tool-tip for="d${i}">${i ? 'No contributions' : '1 contribution'} on ...</tool-tip>`
  })
  const raw = '1 contribution in the last year' + cells.reverse().join('')
  const days = parseCalendar(raw)
  assert.deepEqual(days[0], ['2024-01-01', 1])
  assert.equal(summarize(days).total, 1)
  assert.throws(() => parseCalendar(raw.replace('for="d2"', 'for="none"')))
  assert.throws(() => parseCalendar(raw.replace('1 contribution in', '2 contributions in')))
  assert.throws(() => parseCalendar(''))
})

test('an inactive calendar renders zero bars without a false record', () => {
  const sample = summarize([['2026-05-04', 0]])
  assert.doesNotMatch(chart(sample), /NaN|Infinity/)
  assert.doesNotMatch(summaryText(sample), /单日最高/)
})

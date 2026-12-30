import { describe, expect, it } from 'vitest'
import { MONTH_THEMES } from '../../src/config/months'
import { MONTH_NAMES, weeksOfYear } from '../../src/lib/dates'
import { daySlug, nearestWeek } from '../../src/book/paths'
import { PAGES, pageIndex } from '../../src/pages/registry'

describe('the book', () => {
  it('has unique addresses and an even number of pages', () => {
    expect(new Set(PAGES.map((p) => p.slug)).size).toBe(PAGES.length)
    expect(PAGES.length % 2).toBe(0)
  })
  it('begins every section on a left page', () => {
    const months = MONTH_NAMES.map((n) => n.toLowerCase()).flatMap((n) => [n, `${n}-goals`, `${n}-habits`, `${n}-books`, `${n}-gratitude`, `${n}-scrapbook`])
    for (const slug of ['title', 'today', 'search', 'vision-board', ...months, ...weeksOfYear(2027).map((w) => `week-${w.number}`), 'memories', 'brain-dump']) {
      expect(pageIndex(slug), slug).toBeGreaterThanOrEqual(0)
      expect(pageIndex(slug) % 2, slug).toBe(0)
    }
  })
  it('holds twelve like months and 53 weeks, in order', () => {
    const shape = (name: string) => PAGES.filter((p) => p.group === 'month' && p.slug.startsWith(name.toLowerCase())).map((p) => p.short)
    for (const name of MONTH_NAMES) expect(shape(name), name).toEqual(shape('January'))
    expect(PAGES.filter((p) => p.group === 'week').map((p) => p.slug)).toEqual(weeksOfYear(2027).flatMap((w) => [`week-${w.number}`, `week-${w.number}-weekend`]))
    const order = PAGES.flatMap((p) => p.month ?? [])
    expect(order).toEqual([...order].sort((x, y) => x - y))
    expect(new Set(MONTH_NAMES.map((_, i) => MONTH_THEMES[i + 1]!.illustration)).size).toBe(12)
  })
  it('leaves out on narrow screens only pages whose neighbour holds both halves', () => {
    expect(PAGES.filter((p) => p.spreadOnly).map((p) => p.slug)).toEqual(['today-evening'])
    expect(pageIndex('today-evening') % 2).toBe(1)
  })
  it('finds the page for a day', () => {
    expect(daySlug('2026-12-30')).toBe('week-1')
    expect(daySlug('2027-01-01')).toBe('week-1-weekend')
    expect(daySlug('2027-01-31')).toBe('week-5-weekend')
    expect(daySlug('2027-02-01')).toBe('week-6')
    expect(daySlug('2027-12-31')).toBe('week-53-weekend')
    expect(daySlug('2028-02-01')).toBeUndefined()
    expect(nearestWeek('2026-12-01').number).toBe(1)
    expect(nearestWeek('2027-06-01').number).toBe(23)
    expect(nearestWeek('2028-06-01').number).toBe(53)
  })
})

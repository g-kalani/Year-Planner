import { describe, expect, it } from 'vitest'
import {
  addDays, calendarDay, clampToYear, daysInMonth, daysOfMonth, daysOfWeek, mondayOf, today, weekContaining,
  weekdayName, weekRange, weeksFiledUnderMonth, weeksOfYear, weeksTouchingMonth,
} from '../../src/lib/dates'

const months = Array.from({ length: 12 }, (_, i) => i + 1)

describe('2027', () => {
  const weeks = weeksOfYear(2027)

  it('has 365 days and starts and ends on a Friday', () => {
    const days = months.flatMap((m) => daysOfMonth(2027, m))
    expect(days).toHaveLength(365)
    expect(new Set(days).size).toBe(365)
    expect(weekdayName('2027-01-01')).toBe('Friday')
    expect(weekdayName('2027-12-31')).toBe('Friday')
    expect(daysInMonth(2027, 2)).toBe(28)
  })

  it('has 53 weeks that cover every date exactly once', () => {
    expect(weeks).toHaveLength(53)
    expect(weeks[0]).toEqual({ number: 1, start: '2026-12-28', end: '2027-01-03' })
    expect(weeks[52]).toEqual({ number: 53, start: '2027-12-27', end: '2028-01-02' })
    const covered = weeks.flatMap((w) => daysOfWeek(w.start))
    expect(new Set(covered).size).toBe(53 * 7)
    for (const day of months.flatMap((m) => daysOfMonth(2027, m))) expect(covered).toContain(day)
    for (const w of weeks) expect(weekdayName(w.start)).toBe('Monday')
  })

  it('gives January five weeks, with December but no February dates', () => {
    const january = weeksTouchingMonth(2027, 1)
    expect(january.map((w) => w.start)).toEqual(['2026-12-28', '2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25'])
    expect(january.at(-1)!.end).toBe('2027-01-31')
    expect(weeksFiledUnderMonth(2027, 1)).toEqual(january)
  })

  it('files every week under exactly one month', () => {
    expect(months.flatMap((m) => weeksFiledUnderMonth(2027, m)).map((w) => w.number)).toEqual(weeks.map((w) => w.number))
  })
})

describe('helpers', () => {
  it('crosses months, years and clock changes', () => {
    expect(addDays('2027-01-31', 1)).toBe('2027-02-01')
    expect(addDays('2027-12-31', 1)).toBe('2028-01-01')
    expect(addDays('2027-03-13', 2)).toBe('2027-03-15')
    expect(mondayOf('2027-01-03')).toBe('2026-12-28')
    expect(mondayOf('2027-01-04')).toBe('2027-01-04')
  })
  it("uses the reader's own clock for today, and lets a late evening belong to it", () => {
    expect(calendarDay(new Date(2027, 0, 1, 0, 5))).toBe('2027-01-01')
    expect(today(new Date(2027, 0, 1, 0, 5))).toBe('2026-12-31')
    expect(today(new Date(2027, 0, 1, 2, 59))).toBe('2026-12-31')
    expect(today(new Date(2027, 0, 1, 3, 0))).toBe('2027-01-01')
    expect(today(new Date(2027, 0, 1, 23, 55))).toBe('2027-01-01')
  })
  it('clamps and finds weeks', () => {
    expect(clampToYear('2026-12-30', 2027)).toBe('2027-01-01')
    expect(clampToYear('2028-02-01', 2027)).toBe('2027-12-31')
    expect(weekContaining(2027, '2027-01-10')!.number).toBe(2)
    expect(weekContaining(2027, '2026-12-27')).toBeUndefined()
  })
  it('writes ranges', () => {
    expect(weekRange({ start: '2027-01-04', end: '2027-01-10' })).toBe('4–10 January 2027')
    expect(weekRange({ start: '2026-12-28', end: '2027-01-03' })).toBe('28 December 2026 – 3 January 2027')
    expect(weekRange({ start: '2027-03-29', end: '2027-04-04' })).toBe('29 March – 4 April 2027')
  })
})

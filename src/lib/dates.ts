/**
 * All calendar logic. A day is always an ISO string ("2027-01-31") and arithmetic is
 * done in UTC, so neither time zones nor daylight saving can move an entry.
 */
export type ISODate = string

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const
export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const

const DAY_MS = 86_400_000
const pad = (n: number) => String(n).padStart(2, '0')

export function toISO(year: number, month: number, day: number): ISODate {
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10)
}

export function parts(date: ISODate): { year: number; month: number; day: number } {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number]
  return { year, month, day }
}

const utc = (date: ISODate) => Date.parse(`${date}T00:00:00Z`)

export function addDays(date: ISODate, days: number): ISODate {
  return new Date(utc(date) + days * DAY_MS).toISOString().slice(0, 10)
}

/** 0 = Monday … 6 = Sunday */
export function weekdayIndex(date: ISODate): number {
  return (new Date(utc(date)).getUTCDay() + 6) % 7
}

export const weekdayName = (date: ISODate) => DAY_NAMES[weekdayIndex(date)]!
export const mondayOf = (date: ISODate) => addDays(date, -weekdayIndex(date))
export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate()
export const monthStart = (year: number, month: number) => toISO(year, month, 1)
export const monthEnd = (year: number, month: number) => toISO(year, month, daysInMonth(year, month))
export const monthName = (month: number) => MONTH_NAMES[month - 1]!

export function daysOfMonth(year: number, month: number): ISODate[] {
  return Array.from({ length: daysInMonth(year, month) }, (_, i) => toISO(year, month, i + 1))
}

export const daysOfWeek = (monday: ISODate) => Array.from({ length: 7 }, (_, i) => addDays(monday, i))

export interface Week {
  /** 1-based position in the journal. */
  number: number
  start: ISODate
  end: ISODate
}

/** Every Monday-to-Sunday week that contains at least one day of the year. */
export function weeksOfYear(year: number): Week[] {
  const last = toISO(year, 12, 31)
  const weeks: Week[] = []
  for (let start = mondayOf(toISO(year, 1, 1)); start <= last; start = addDays(start, 7)) {
    weeks.push({ number: weeks.length + 1, start, end: addDays(start, 6) })
  }
  return weeks
}

/** Weeks that contain at least one day of the month (for the calendar). */
export function weeksTouchingMonth(year: number, month: number): Week[] {
  const first = monthStart(year, month)
  const last = monthEnd(year, month)
  return weeksOfYear(year).filter((w) => w.end >= first && w.start <= last)
}

/** Weeks bound into a month's section: a week belongs to the month of its Monday (decision D4). */
export function weeksFiledUnderMonth(year: number, month: number): Week[] {
  return weeksOfYear(year).filter((w) => {
    const monday = parts(w.start)
    return (monday.year < year ? 1 : monday.month) === month
  })
}

export function weekContaining(year: number, date: ISODate): Week | undefined {
  return weeksOfYear(year).find((w) => w.start <= date && date <= w.end)
}

/** The date on the reader's own calendar at that moment. */
export function calendarDay(at: Date): ISODate {
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`
}

/** A day of the journal lasts until this hour of the next morning, so a late evening is still today. */
export const DAY_BEGINS_AT = 3
let pinned: ISODate | null = null
/** Holds today at one day, for the demo journal. */
export const pinToday = (date: ISODate | null) => { pinned = date }
export function today(at?: Date): ISODate {
  if (!at && pinned) return pinned
  const now = at ?? new Date()
  return now.getHours() < DAY_BEGINS_AT ? addDays(calendarDay(now), -1) : calendarDay(now)
}

export function clampToYear(date: ISODate, year: number): ISODate {
  const first = toISO(year, 1, 1)
  const last = toISO(year, 12, 31)
  return date < first ? first : date > last ? last : date
}

export function longDate(date: ISODate): string {
  const p = parts(date)
  return `${p.day} ${monthName(p.month)} ${p.year}`
}

export function shortDate(date: ISODate): string {
  const p = parts(date)
  return `${p.day} ${monthName(p.month).slice(0, 3)}`
}

/** "4–10 January 2027", "28 December 2026 – 3 January 2027" */
export function weekRange(week: Pick<Week, 'start' | 'end'>): string {
  const a = parts(week.start)
  const b = parts(week.end)
  if (a.year !== b.year) return `${longDate(week.start)} – ${longDate(week.end)}`
  if (a.month !== b.month) return `${a.day} ${monthName(a.month)} – ${longDate(week.end)}`
  return `${a.day}–${longDate(week.end)}`
}

/** Every day from the first to the last, both included. */
export function daysBetween(first: ISODate, last: ISODate): ISODate[] {
  return Array.from({ length: Math.max(0, Math.round((utc(last) - utc(first)) / DAY_MS) + 1) }, (_, i) => addDays(first, i))
}

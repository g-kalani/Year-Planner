import { JOURNAL_YEAR } from '../config/journal'
import { MONTH_NAMES, parts, weekContaining, weeksOfYear, type ISODate } from '../lib/dates'

export type MonthPart = 'cover' | 'calendar' | 'goals' | 'outlook' | 'habits' | 'sleep' | 'books' | 'shows' | 'gratitude' | 'reflection' | 'scrapbook' | 'scrapbook-2'

export const monthSlug = (month: number, part: MonthPart = 'cover') => {
  const name = MONTH_NAMES[month - 1]!.toLowerCase()
  return part === 'cover' ? name : `${name}-${part}`
}
export const weekSlug = (week: number, weekend = false) => `week-${week}${weekend ? '-weekend' : ''}`
export const pagePath = (slug: string) => `/journal/${slug}`

export const WEEKS = weeksOfYear(JOURNAL_YEAR)
export const hasMonth = (month: number) => month >= 1 && month <= 12
export const hasWeek = (week: number) => week >= 1 && week <= WEEKS.length

/** The page of the week that shows this date. */
export function daySlug(date: ISODate): string | undefined {
  const week = weekContaining(JOURNAL_YEAR, date)
  if (!week) return undefined
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay()
  return weekSlug(week.number, weekday === 0 || weekday >= 5)
}

/** The week of a date, or the closest one the journal has. */
export const nearestWeek = (date: ISODate) => WEEKS.find((w) => date <= w.end) ?? WEEKS.at(-1)!
export const isInYear = (date: ISODate) => parts(date).year === JOURNAL_YEAR

import { monthSlug, weekSlug } from '../../book/paths'
import { JOURNAL_YEAR } from '../../config/journal'
import { monthName, weekRange, weeksFiledUnderMonth } from '../../lib/dates'
import type { PageDef } from '../registry'
import { MemoryCollage } from '../extras/MemoryCollage'
import { WeekdaysPage, WeekendPage } from '../week/WeeklySpread'
import { GratitudeJournal } from './GratitudeJournal'
import { HabitTracker } from './HabitTracker'
import { BookLog, ShowLog } from './Logs'
import { MonthCover } from './MonthCover'
import { MonthlyCalendar } from './MonthlyCalendar'
import { MonthlyGoals, MonthlyOutlook } from './MonthlyGoals'
import { ReflectionPage } from './ReflectionPage'
import { SleepTracker } from './SleepTracker'

/** Every page of one month, in order. Always an even number, so spreads line up. */
export function monthlySection(month: number): PageDef[] {
  const name = monthName(month)
  const page = (part: Parameters<typeof monthSlug>[1], short: string, render: PageDef['render'], extra: Partial<PageDef> = {}): PageDef =>
    ({ slug: monthSlug(month, part), title: part === 'cover' ? name : `${name}: ${short.toLowerCase()}`, short, group: 'month', month, render, ...extra })
  return [
    page('cover', 'Month cover', () => <MonthCover month={month} />),
    page('calendar', 'Calendar', () => <MonthlyCalendar month={month} />),
    page('goals', 'Goals and intentions', () => <MonthlyGoals month={month} />),
    page('outlook', 'Looking ahead', () => <MonthlyOutlook month={month} />),
    page('habits', 'Habit tracker', () => <HabitTracker month={month} />),
    page('sleep', 'Sleep tracker', () => <SleepTracker month={month} />),
    ...weeksFiledUnderMonth(JOURNAL_YEAR, month).flatMap((week): PageDef[] => [
      { slug: weekSlug(week.number), title: `Week ${week.number}`, short: weekRange(week), group: 'week', month, render: () => <WeekdaysPage week={week} /> },
      { slug: weekSlug(week.number, true), title: `Week ${week.number}, Friday to Sunday`, group: 'week', month, unlisted: true, render: () => <WeekendPage week={week} /> },
    ]),
    page('books', 'Books read', () => <BookLog month={month} />),
    page('shows', 'Shows and films', () => <ShowLog month={month} />),
    page('gratitude', 'Gratitude', () => <GratitudeJournal month={month} />),
    page('reflection', 'Reflection', () => <ReflectionPage month={month} />),
    page('scrapbook', 'Scrapbook', () => <MemoryCollage month={month} side={0} />),
    page('scrapbook-2', 'Scrapbook, continued', () => <MemoryCollage month={month} side={1} />, { unlisted: true }),
  ]
}

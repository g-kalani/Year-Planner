/**
 * Tasks that come back. A repeat is only a rule: the days it falls on are worked out here, and one
 * becomes a row of its own when it is first ticked, edited or taken away.
 */
import type { Task, TaskRepeat } from '../data/schema'
import { DAY_NAMES, daysInMonth, parts, weekdayIndex, type ISODate } from './dates'

const ending = (date: ISODate) => `0000${date.replaceAll('-', '')}`

/** The same on every device, so one day can never hold the same repeating task twice. */
export const occurrenceId = (repeat: string, date: ISODate) => repeat.slice(0, 24) + ending(date)
export const isOccurrence = (task: Pick<Task, 'id' | 'task_date'>) => task.id.endsWith(ending(task.task_date))

export function fallsOn(repeat: TaskRepeat, date: ISODate): boolean {
  if (date < repeat.starts_on || (repeat.ends_on && date > repeat.ends_on)) return false
  if (repeat.month_day === null) return repeat.weekdays.includes(weekdayIndex(date))
  const { year, month, day } = parts(date)
  return day === Math.min(repeat.month_day, daysInMonth(year, month))
}

/** The tasks to show on these days: those written down, and the repeating ones not touched yet. */
export function withRepeats(tasks: Task[], repeats: TaskRepeat[], dates: ISODate[]): Task[] {
  const known = new Set(tasks.map((t) => t.id))
  const due = dates.flatMap((date) => repeats.filter((r) => fallsOn(r, date)).map((r): Task =>
    ({ id: occurrenceId(r.id, date), task_date: date, title: r.title, done: false, position: 0, dropped: false, created_at: r.created_at })))
  return [...tasks.filter((t) => !t.dropped), ...due.filter((t) => !known.has(t.id))]
}

/** "Every Monday and Thursday", "On the 15th of every month" */
export function describeRepeat({ weekdays, month_day }: Pick<TaskRepeat, 'weekdays' | 'month_day'>): string {
  if (month_day === 31) return 'On the last day of every month'
  if (month_day !== null) {
    const suffix = month_day % 100 >= 11 && month_day % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[month_day % 10] ?? 'th'
    return `On the ${month_day}${suffix} of every month`
  }
  const days = [...weekdays].sort((a, b) => a - b)
  if (days.length === 7) return 'Every day'
  if (days.join() === '0,1,2,3,4') return 'Every weekday'
  const names = days.map((d) => DAY_NAMES[d]!)
  return `Every ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}`
}

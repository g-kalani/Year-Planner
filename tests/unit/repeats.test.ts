import { describe, expect, it } from 'vitest'
import type { Task, TaskRepeat } from '../../src/data/schema'
import { placesFor } from '../../src/data/tasks'
import { daysBetween } from '../../src/lib/dates'
import { describeRepeat, fallsOn, isOccurrence, occurrenceId, withRepeats } from '../../src/lib/repeats'

const id = 'abcdefab-1234-4abc-8def-abcdefabcdef'
const rule = (patch: Partial<TaskRepeat>): TaskRepeat => ({ id, title: 'x', weekdays: [], month_day: null, starts_on: '2027-01-01', ends_on: null, ...patch })
const on = (r: TaskRepeat, first: string, last: string) => daysBetween(first, last).filter((d) => fallsOn(r, d))

describe('repeating tasks', () => {
  it('fall on their weekdays, between their first and last day', () => {
    expect(on(rule({ weekdays: [0, 3], ends_on: '2027-01-14' }), '2026-12-28', '2027-01-31')).toEqual(['2027-01-04', '2027-01-07', '2027-01-11', '2027-01-14'])
  })
  it('fall on the last day of months that are too short', () => {
    expect(on(rule({ month_day: 31 }), '2027-01-01', '2027-04-30')).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'])
  })
  it('have one valid address a day, on every device', () => {
    const at = occurrenceId(id, '2027-01-04')
    expect(at).toBe('abcdefab-1234-4abc-8def-000020270104')
    expect(isOccurrence({ id: at, task_date: '2027-01-04' })).toBe(true)
    expect(isOccurrence({ id, task_date: '2027-01-04' })).toBe(false)
  })
  it('give way to the row once there is one, and stay away when dropped', () => {
    const row = (date: string, patch: Partial<Task>): Task => ({ id: occurrenceId(id, date), task_date: date, title: 'edited', done: true, position: 0, ...patch })
    const shown = withRepeats([row('2027-01-04', {}), row('2027-01-11', { dropped: true })], [rule({ weekdays: [0] })], daysBetween('2027-01-04', '2027-01-18'))
    expect(shown.map((t) => [t.task_date, t.title])).toEqual([['2027-01-04', 'edited'], ['2027-01-18', 'x']])
  })
  it('are described in words', () => {
    expect([[0, 1, 2, 3, 4], [6], [3, 0, 1], [0, 1, 2, 3, 4, 5, 6]].map((weekdays) => describeRepeat({ weekdays, month_day: null }))).toEqual(['Every weekday', 'Every Sunday', 'Every Monday, Tuesday and Thursday', 'Every day'])
    expect([1, 11, 22, 31].map((month_day) => describeRepeat({ weekdays: [], month_day }).split(' ').slice(1, 3).join(' '))).toEqual(['the 1st', 'the 11th', 'the 22nd', 'the last'])
  })
})

describe('moving a task', () => {
  const places = (task_date: string, now: string) => placesFor({ task_date }, now).map((p) => [p.date, p.label])
  it('offers today, tomorrow and next Monday', () => {
    expect(places('2027-01-05', '2027-01-07')).toEqual([['2027-01-07', 'Today'], ['2027-01-08', 'Tomorrow'], ['2027-01-11', 'Next week, Monday 11 January']])
    expect(places('2027-01-10', '2027-01-10')).toEqual([['2027-01-11', 'Tomorrow']])
  })
  it('counts from a later task, and stays inside the journal', () => {
    expect(places('2027-01-12', '2027-01-07').map(([d]) => d)).toEqual(['2027-01-07', '2027-01-13', '2027-01-18'])
    expect(places('2028-01-02', '2028-01-02')).toEqual([])
  })
})

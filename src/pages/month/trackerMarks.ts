/**
 * What an entry looks like, for every tracker. The monthly habit tracker and Year in Pixels both read
 * entries through here, so a day has the same colour and meaning on either page.
 */
import { byPosition, useRows, type Rows } from '../../data/hooks'
import type { Condition } from '../../data/store'
import type { CheckState, DayEntry, Habit, HabitEntry, Level, Settings, SleepRecord } from '../../data/schema'
import type { ISODate } from '../../lib/dates'
import { formatDuration, totalMinutes } from '../../lib/sleep'

/** Sleep has a page of its own, but joins the habits in Year in Pixels. */
export type Tracked = Pick<Habit, 'id' | 'label'> & { kind: Habit['kind'] | 'sleep' }
export const SLEEP: Tracked = { id: 'sleep', label: 'Sleep', kind: 'sleep' }

export interface Mark {
  /** Which entry of the legend this belongs to. */
  key: string
  label: string
  colour: string
  ink?: string
  /** Printed in the cell. */
  text?: string
  /** Part of the cell that is filled, from the bottom. */
  share?: number
  state?: CheckState
}

export interface TrackerData {
  settings?: Settings
  moods: Level[]
  health: Level[]
  day(date: ISODate): DayEntry | undefined
  check(date: ISODate, habit: string): CheckState | undefined
  sleep?(date: ISODate): SleepRecord | undefined
}

function mix(from: string, to: string, t: number) {
  const c = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  return `rgb(${[0, 1, 2].map((i) => Math.round(c(from, i) + (c(to, i) - c(from, i)) * t)).join(' ')})`
}
/** Light shades carry dark numerals and deep ones pale; the shades between, where neither is readable, are skipped. */
const scale = (light: [string, string], deep: [string, string]) => (t: number) =>
  t <= 0.5 ? { colour: mix(...light, t * 2), ink: 'var(--color-ink)' } : { colour: mix(...deep, (t - 0.5) * 2), ink: 'var(--color-paper)' }
const plum = scale(['#F0DFEA', '#D0B0CC'], ['#85607F', '#5A3A58'])
const dusk = scale(['#EAE6F5', '#BDB4DA'], ['#6E6396', '#463D6B'])

export const anxietyShade = (level: number, max: number) => plum(Math.min(1, (level - 1) / Math.max(1, max - 1)))

export const CHECK_NAMES: Record<CheckState, string> = { done: 'done', partial: 'partly', missed: 'not done' }
export const CHECK_COLOURS: Record<CheckState, string> = { done: '#9BB083', partial: '#CBD6BB', missed: '#F0DCC2' }
const checkMark = (state: CheckState): Mark => ({ key: state, state, label: CHECK_NAMES[state], colour: CHECK_COLOURS[state] })

export const glasses = (n: number) => `${n} ${n === 1 ? 'glass' : 'glasses'}`
const waterStep = (share: number): Mark =>
  share >= 1 ? { key: 'full', label: 'target reached', colour: '#86B9C8', share: 1 }
    : share >= 0.5 ? { key: 'half', label: 'half or more', colour: '#AACFD9', share } : { key: 'some', label: 'under half', colour: '#CFE4E9', share }

const [SHORT, LONG] = [4, 9]
const sleepStep = (hours: number): Mark => {
  const h = Math.min(LONG, Math.max(SHORT, hours))
  return { key: String(h), label: h === SHORT ? `${SHORT} h or less` : h === LONG ? `${LONG} h or more` : `${h} h`, ...dusk((h - SHORT) / (LONG - SHORT)) }
}

const levelMark = (levels: Level[], id: string | null | undefined): Mark | undefined => {
  const level = levels.find((l) => l.id === id)
  return level && { key: level.id, label: level.label, colour: level.colour }
}

export function markOf(tracker: Tracked, date: ISODate, data: TrackerData): Mark | undefined {
  const day = data.day(date)
  switch (tracker.kind) {
    case 'mood': return levelMark(data.moods, day?.mood_id)
    case 'health': return levelMark(data.health, day?.health_id)
    case 'anxiety': {
      if (!day?.anxiety) return undefined
      const max = Math.max(data.settings?.anxiety_max ?? 5, day.anxiety)
      return { key: String(day.anxiety), label: `${day.anxiety} of ${max}`, text: String(day.anxiety), ...anxietyShade(day.anxiety, max) }
    }
    case 'water': {
      const count = day?.water_glasses
      if (count === null || count === undefined) return undefined
      const target = day?.water_target ?? data.settings?.water_target ?? 8
      const share = Math.min(1, count / target)
      return { ...waterStep(share), share, label: `${count} of ${glasses(target)}`, text: String(count) }
    }
    case 'sleep': {
      const total = totalMinutes(data.sleep?.(date)?.minutes_by_hour ?? [])
      if (!total) return undefined
      const hours = Math.round(total / 60)
      return { ...sleepStep(hours), label: formatDuration(total), text: String(hours) }
    }
    default: {
      const state = data.check(date, tracker.id)
      return state && checkMark(state)
    }
  }
}

export function legendOf(tracker: Tracked, data: TrackerData): Mark[] {
  switch (tracker.kind) {
    case 'mood': return data.moods.map((m) => levelMark(data.moods, m.id)!)
    case 'health': return data.health.map((m) => levelMark(data.health, m.id)!)
    case 'anxiety': {
      const max = data.settings?.anxiety_max ?? 5
      return Array.from({ length: max }, (_, i) => ({ key: String(i + 1), text: String(i + 1), label: i === 0 ? 'calm' : i === max - 1 ? 'very anxious' : '', ...anxietyShade(i + 1, max) }))
    }
    case 'water': return [waterStep(0.25), waterStep(0.65), waterStep(1)]
    case 'sleep': return Array.from({ length: LONG - SHORT + 1 }, (_, i) => sleepStep(SHORT + i))
    default: return (['done', 'partial', 'missed'] as const).map(checkMark)
  }
}

/** Everything the habit trackers need between two dates. Year in Pixels adds sleep to it. */
export function useTrackerData(first: ISODate, last: ISODate): { data: TrackerData; habits: Habit[]; queries: Pick<Rows<unknown>, 'status' | 'reload'>[] } {
  const between = (column: string): Condition[] => [[column, 'gte', first], [column, 'lte', last]]
  const days = useRows('day_entries', between('entry_date'))
  const checks = useRows('habit_entries', between('entry_date'))
  const settings = useRows('settings')
  const moods = useRows('mood_levels')
  const health = useRows('health_levels')
  const habits = useRows('habits')
  const byDay = new Map(days.rows.map((r) => [r.entry_date, r]))
  const byCheck = new Map(checks.rows.map((r: HabitEntry) => [`${r.entry_date}|${r.habit_id}`, r.state]))
  return {
    data: {
      settings: settings.rows[0], moods: [...moods.rows].sort(byPosition), health: [...health.rows].sort(byPosition),
      day: (date) => byDay.get(date), check: (date, habit) => byCheck.get(`${date}|${habit}`),
    },
    habits: [...habits.rows].sort(byPosition),
    queries: [days, checks, settings, moods, health, habits],
  }
}

/** How a day's trackers are written. Shared by the monthly grid and the Today page. */
import { store } from '../../data/hooks'
import type { CheckState, DayEntry } from '../../data/schema'
import type { ISODate } from '../../lib/dates'

export const setDay = (date: ISODate, patch: Partial<DayEntry>) => store.save('day_entries', { entry_date: date }, patch)

export function setCheck(date: ISODate, habit: string, state: CheckState | undefined) {
  const key = { entry_date: date, habit_id: habit }
  if (state) store.save('habit_entries', key, { state })
  else store.remove('habit_entries', key)
}

export const MOST_GLASSES = 60
/** The target in force is kept with the day, so changing it later does not rewrite the past. */
export const setGlasses = (date: ISODate, count: number | null, target: number) =>
  setDay(date, count === null ? { water_glasses: null, water_target: null } : { water_glasses: Math.min(MOST_GLASSES, Math.max(0, count)), water_target: target })

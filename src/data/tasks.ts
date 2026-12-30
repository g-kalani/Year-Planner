/** Tasks as the pages see them, with repeating ones filled in. */
import { WEEKS } from '../book/paths'
import { addDays, daysBetween, longDate, today, weekdayIndex, weekdayName, type ISODate } from '../lib/dates'
import { isOccurrence, withRepeats } from '../lib/repeats'
import { nextPosition, store, useRows } from './hooks'
import type { Task } from './schema'

export function useTasks(first: ISODate, last: ISODate) {
  const tasks = useRows('tasks', [['task_date', 'gte', first], ['task_date', 'lte', last]])
  const repeats = useRows('task_repeats')
  return { rows: withRepeats(tasks.rows, repeats.rows, daysBetween(first, last)), queries: [tasks, repeats] }
}

/** Also writes down a repeating task that was only a rule until now. */
export const saveTask = (task: Task, patch: Partial<Task>, typing = false) => {
  const { id, task_date, title, done, position } = task
  store.save('tasks', { id }, patch, { typing, defaults: { task_date, title, done, position } })
}

export const addTask = (task_date: ISODate, title: string, others: Task[]) =>
  store.create('tasks', { id: crypto.randomUUID(), task_date, title, done: false, position: nextPosition(others) })

export const removeTask = (task: Task) => isOccurrence(task) ? saveTask(task, { dropped: true }) : store.remove('tasks', { id: task.id })
export function restoreTask(task: Task) {
  const { id, task_date, title, done, position, created_at } = task
  if (isOccurrence(task)) saveTask(task, { dropped: false, title })
  else store.create('tasks', { id, task_date, title, done, position, ...(created_at ? { created_at } : {}) })
}

/** Moves a task to another day and returns the way back. A repeating one moves on that day only. */
export function moveTask(task: Task, date: ISODate): () => void {
  const position = nextPosition(store.select('tasks', [['task_date', 'eq', date]]))
  if (!isOccurrence(task)) {
    saveTask(task, { task_date: date, position })
    return () => saveTask(task, { task_date: task.task_date, position: task.position })
  }
  const id = crypto.randomUUID()
  removeTask(task)
  store.create('tasks', { id, task_date: date, title: task.title, done: task.done, position })
  return () => { store.remove('tasks', { id }); restoreTask(task) }
}

/** The days the weekly pages cover. */
export const FIRST_DAY = WEEKS[0]!.start
export const LAST_DAY = WEEKS.at(-1)!.end

/** Where a task might go: today, tomorrow, or the start of next week. Counted from today, or from the task if that is later. */
export function placesFor(task: Pick<Task, 'task_date'>, now = today()): { date: ISODate; label: string }[] {
  const base = task.task_date > now ? task.task_date : now
  const monday = addDays(base, 7 - weekdayIndex(base))
  const choices = [
    { date: now, label: 'Today' },
    { date: addDays(base, 1), label: base === now ? 'Tomorrow' : `The day after, ${weekdayName(addDays(base, 1))}` },
    { date: monday, label: `Next week, ${weekdayName(monday)} ${longDate(monday).replace(/ \d+$/, '')}` },
  ]
  return choices.filter((c, i) => c.date !== task.task_date && c.date >= FIRST_DAY && c.date <= LAST_DAY && choices.findIndex((o) => o.date === c.date) === i)
}

/** Finding words anywhere in the journal. Works on the rows in memory, so it also finds what was just typed. */
import { daySlug, monthSlug, weekSlug, WEEKS, type MonthPart } from '../book/paths'
import type { TableName, Tables } from '../data/schema'
import { monthName, parts, shortDate, type ISODate } from './dates'

export interface Entry { id: string; slug: string; where: string; text: string; /** For the order of the results. */ date: ISODate; note?: { kind: string; id: string } }
type Reader<T extends TableName> = (row: Tables[T]) => Omit<Entry, 'id'>[]

const join = (...texts: (string | null | undefined)[]) => texts.filter(Boolean).join(' · ')
const inMonth = (date: ISODate, part: MonthPart, name: string, text: string): Omit<Entry, 'id'> =>
  ({ slug: monthSlug(parts(date).month, part), where: `${name}, ${monthName(parts(date).month)}`, text, date })
const inWeek = (start: ISODate, name: string, text: string, weekend = false): Omit<Entry, 'id'> => {
  const number = WEEKS.find((w) => w.start === start)?.number ?? 1
  return { slug: weekSlug(number, weekend), where: `${name}, week ${number}`, text, date: start }
}
const onDay = (date: ISODate, name: string, text: string): Omit<Entry, 'id'> => ({ slug: daySlug(date) ?? 'contents', where: `${name}, ${shortDate(date)}`, text, date })
const always = (slug: string, where: string, text: string): Omit<Entry, 'id'> => ({ slug, where, text, date: '' })

const READERS: { [T in TableName]?: Reader<T> } = {
  tasks: (r) => r.dropped ? [] : [onDay(r.task_date, 'Task', r.title)],
  task_repeats: (r) => [always('repeating-tasks', 'Repeating task', r.title)],
  day_notes: (r) => [onDay(r.note_date, 'Note', r.body)],
  week_pages: (r) => [inWeek(r.week_start, 'Focus', r.focus), inWeek(r.week_start, 'Weekly notes', r.notes, true), inWeek(r.week_start, 'Things to remember', r.remember, true), inWeek(r.week_start, 'Looking back', r.reflection, true)],
  week_items: (r) => [inWeek(r.week_start, r.kind === 'priority' ? 'Priority' : 'Reminder', r.text)],
  month_pages: (r) => [inMonth(r.month_start, 'cover', 'Quote', r.quote ?? ''), inMonth(r.month_start, 'outlook', 'Notes', r.notes)],
  month_items: (r) => [inMonth(r.month_start, r.kind === 'goal' || r.kind === 'priority' ? 'goals' : 'outlook', { goal: 'Goal', priority: 'Priority', look_forward: 'Looking forward', reminder: 'Reminder' }[r.kind], r.text)],
  month_reflections: (r) => [inMonth(r.month_start, 'reflection', 'Reflection', r.body)],
  gratitude_entries: (r) => [{ ...inMonth(r.entry_date, 'gratitude', 'Gratitude', r.body), where: `Gratitude, ${shortDate(r.entry_date)}` }],
  books: (r) => [inMonth(r.month_start, 'books', 'Book', join(r.title, r.author, r.review))],
  shows: (r) => [inMonth(r.month_start, 'shows', r.kind === 'tv' ? 'TV show' : 'Film', join(r.title, r.thoughts))],
  events: (r) => [{ ...inMonth(r.event_date, 'calendar', 'Important date', join(r.title, r.notes)), where: `Important date, ${shortDate(r.event_date)}` }],
  memories: (r) => [{ ...inMonth(r.memory_date, 'scrapbook', 'Memory', join(r.title, r.caption, r.description)), where: `Memory, ${shortDate(r.memory_date)}` }],
  yearly_goals: (r) => [always(['personal', 'career', 'health'].includes(r.category) ? 'yearly-goals' : 'yearly-goals-2', 'Yearly goal', r.text)],
  bucket_items: (r) => [always('bucket-list', 'Bucket list', r.text)],
  journal_texts: (r) => r.key === 'cover_subtitle' ? [] : [always(r.key, r.key === 'welcome' ? 'Welcome' : 'Letter to my future self', r.body)],
  vision_images: (r) => [always('vision-board', 'Vision board', r.caption)],
  notes: (r) => [{ ...always(r.kind === 'brain_dump' ? 'brain-dump-page' : 'notes-page', r.kind === 'brain_dump' ? 'Brain Dump' : 'Notes', join(r.title, r.body)), note: { kind: r.kind, id: r.id } }],
}
export const SEARCHED = Object.keys(READERS) as TableName[]

/** Capitals and accents make no difference. */
export const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Entries containing every word, newest first; pages without a date come last. */
export function search(rows: (table: TableName) => unknown[], query: string): Entry[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return SEARCHED.flatMap((table) => rows(table).flatMap((row, at) =>
    (READERS[table] as Reader<TableName>)(row as Tables[TableName]).map((entry, part) => ({ ...entry, id: `${table}/${at}/${part}` }))))
    .filter((e) => { const text = plain(e.text); return words.every((w) => text.includes(w)) })
    .sort((a, b) => b.date.localeCompare(a.date))
}

/** The words around the first match, so a long text shows why it was found. */
export function excerpt(text: string, query: string, around = 60): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  const word = plain(query).split(/\s+/).find(Boolean) ?? ''
  const at = plain(flat).indexOf(word)
  const from = at > around ? flat.lastIndexOf(' ', at - around / 2) + 1 : 0
  const to = Math.min(flat.length, from + around * 3)
  return `${from > 0 ? '… ' : ''}${flat.slice(from, to)}${to < flat.length ? ' …' : ''}`
}

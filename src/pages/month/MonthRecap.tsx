import { useNavigate } from 'react-router-dom'
import { monthSlug, pagePath } from '../../book/paths'
import { useToday } from '../../book/useToday'
import { StoredImage } from '../../components/StoredImage'
import { JOURNAL_YEAR } from '../../config/journal'
import { useRows } from '../../data/hooks'
import { useTasks } from '../../data/tasks'
import { monthEnd, monthStart, parts } from '../../lib/dates'
import { formatDuration, totalMinutes } from '../../lib/sleep'
import { useMemories } from '../extras/memoryData'
import { useTrackerData } from './trackerMarks'

const PHOTOS = 5
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** What the month held, read from its other pages, so the reflection need not start from memory. */
export function MonthRecap({ month, photos: withPhotos = true }: { month: number; photos?: boolean }) {
  const navigate = useNavigate()
  const today = useToday()
  const [first, last] = [monthStart(JOURNAL_YEAR, month), monthEnd(JOURNAL_YEAR, month)]
  const { data, habits, queries } = useTrackerData(first, last)
  const sleep = useRows('sleep_records', [['sleep_date', 'gte', first], ['sleep_date', 'lte', last]])
  const tasks = useTasks(first, last)
  const gratitude = useRows('gratitude_entries', [['entry_date', 'gte', first], ['entry_date', 'lte', last]])
  const books = useRows('books', [['month_start', 'eq', first]])
  const shows = useRows('shows', [['month_start', 'eq', first]])
  const memories = useMemories()
  if ([...queries, sleep, ...tasks.queries, gratitude, books, shows, ...memories.queries].some((q) => q.status !== 'ready')) return null

  const dates = Array.from({ length: parts(last).day }, (_, i) => `${first.slice(0, 8)}${String(i + 1).padStart(2, '0')}`)
  const moods = data.moods.map((m) => ({ ...m, days: dates.filter((d) => data.day(d)?.mood_id === m.id).length })).filter((m) => m.days)
  const nights = sleep.rows.map((r) => totalMinutes(r.minutes_by_hour)).filter(Boolean)
  const kept = habits.filter((h) => h.kind === 'check' && !h.hidden).map((h) => ({ label: h.label, days: dates.filter((d) => data.check(d, h.id) === 'done').length })).filter((h) => h.days)
  const due = tasks.rows.filter((t) => t.task_date <= today)
  const photos = !withPhotos ? [] : memories.list.filter((m) => parts(m.memory_date).month === month).flatMap((m) => m.photos)
  const lines = [
    nights.length > 0 && `${formatDuration(Math.round(nights.reduce((a, b) => a + b, 0) / nights.length))} of sleep on average`,
    due.length > 0 && `${due.filter((t) => t.done).length} of ${plural(due.length, 'task')} done`,
    gratitude.rows.length > 0 && `${plural(gratitude.rows.length, 'gratitude entry', 'gratitude entries')}`,
    books.rows.length > 0 && plural(books.rows.length, 'book'),
    shows.rows.length > 0 && plural(shows.rows.length, 'show or film', 'shows and films'),
    ...kept.map((h) => `${h.label} on ${plural(h.days, 'day')}`),
  ].filter(Boolean)
  if (!moods.length && !lines.length && !photos.length) return null

  return (
    <section aria-label="This month in short" className="mb-4 border-b border-rule pb-3 text-[15px]">
      {moods.length > 0 && (
        <>
          <div className="mb-1 flex h-3 overflow-hidden rounded-[2px]" aria-hidden="true">{moods.map((m) => <span key={m.id} style={{ flexGrow: m.days, background: m.colour }} />)}</div>
          <p className="mb-1 flex flex-wrap gap-x-3">{moods.map((m) => <span key={m.id} className="flex items-center gap-1.5"><span className="size-3 rounded-[2px]" style={{ background: m.colour }} />{m.label} {m.days}</span>)}</p>
        </>
      )}
      {lines.length > 0 && <p className="text-ink-soft">{lines.join(' · ')}</p>}
      {photos.length > 0 && (
        <button className="mt-2 flex w-full gap-1.5" aria-label={`Open the scrapbook, ${plural(photos.length, 'photograph')}`} onClick={() => navigate(pagePath(monthSlug(month, 'scrapbook')))}>
          {photos.slice(0, PHOTOS).map((p) => <StoredImage key={p.id} path={p.path} alt="" className="h-14 min-w-0 flex-1 object-cover" />)}
        </button>
      )}
    </section>
  )
}

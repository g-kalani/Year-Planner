/**
 * The journal as it reads on paper: what was written, without buttons or empty lines. The browser's
 * own print window turns it into pages, or into a PDF.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { isInYear, pagePath, WEEKS } from '../../book/paths'
import { ILLUSTRATIONS } from '../../components/MonthFlowers'
import { Loadable } from '../../components/Loadable'
import { Stars } from '../../components/RatingInput'
import { StoredImage } from '../../components/StoredImage'
import { DEFAULT_SUBTITLE, JOURNAL_YEAR } from '../../config/journal'
import { MONTH_THEMES } from '../../config/months'
import { REFLECTION_PROMPTS } from '../../config/sections'
import { byPosition, useRows } from '../../data/hooks'
import type { Task } from '../../data/schema'
import { FIRST_DAY, LAST_DAY, useTasks } from '../../data/tasks'
import { daysOfMonth, daysOfWeek, longDate, MONTH_NAMES, monthName, monthStart, parts, shortDate, toISO, weekdayName, weekRange, type ISODate, type Week } from '../../lib/dates'
import { isOccurrence } from '../../lib/repeats'
import { useMemories } from '../extras/memoryData'
import { EVENT_KINDS } from '../month/EventDialog'
import { MonthRecap } from '../month/MonthRecap'
import { CHECK_COLOURS, legendOf, markOf, SLEEP, useTrackerData, type Tracked, type TrackerData } from '../month/trackerMarks'
import { YearGrid } from '../opening/YearInPixels'

const PAPER = `
@page { size: A5; margin: 14mm 13mm; }
@media print {
  html, body, #root, .print-desk { height: auto !important; overflow: visible !important; background: none !important; }
  .print-sheet { width: auto !important; margin: 0 !important; padding: 0 !important; box-shadow: none !important; background: none !important; }
  * { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
}`

const Heading = ({ children }: { children: ReactNode }) => <h3 className="mb-1 mt-5 break-after-avoid font-serif text-[19px] font-semibold leading-tight">{children}</h3>
const Written = ({ children }: { children: ReactNode }) => <p className="whitespace-pre-wrap break-words">{children}</p>

/** A heading with what was written under it, or nothing at all. */
const Part = ({ title, text }: { title: string; text?: string | null }) => text?.trim() ? <section><Heading>{title}</Heading><Written>{text.trim()}</Written></section> : null

function Ticks({ items }: { items: { id: string; text: string; done: boolean }[] }) {
  return (
    <ul>
      {items.map((i) => (
        <li key={i.id} className="flex break-inside-avoid items-start gap-2">
          <svg viewBox="0 0 12 12" className="mt-[6px] size-[11px] shrink-0" fill="none" stroke="var(--color-brown)" aria-hidden="true">
            <rect x="0.8" y="0.8" width="10.4" height="10.4" rx="1.5" />{i.done && <path d="M2.8 6.300l2.300 2.400L9.500 3" stroke="var(--color-ink)" strokeWidth="1.6" />}
          </svg>
          <span className="min-w-0 break-words"><span className="sr-only">{i.done ? 'Done: ' : 'Not done: '}</span>{i.text}</span>
        </li>
      ))}
    </ul>
  )
}
const Checks = ({ title, items }: { title: string; items: { id: string; text: string; done: boolean }[] }) => items.length ? <section><Heading>{title}</Heading><Ticks items={items} /></section> : null

function Trackers({ month, habits, data }: { month: number; habits: Tracked[]; data: TrackerData }) {
  const dates = daysOfMonth(JOURNAL_YEAR, month)
  const used = habits.map((habit) => ({ habit, marks: dates.map((date) => markOf(habit, date, data)) })).filter((h) => h.marks.some(Boolean))
  if (!used.length) return null
  const levels = used.filter(({ habit }) => habit.kind === 'mood' || habit.kind === 'health')
  return (
    <section className="break-inside-avoid">
      <Heading>Day by day</Heading>
      {used.map(({ habit, marks }) => (
        <div key={habit.id} className="flex items-center gap-2 leading-tight">
          <span className="w-[92px] shrink-0 truncate text-[13px]">{habit.label}</span>
          <svg viewBox={`0 0 ${dates.length * 10} 10`} className="min-w-0 flex-1" aria-label={`${marks.filter(Boolean).length} days recorded`}>
            {marks.map((mark, i) => <rect key={i} x={i * 10 + 0.8} y={0.8} width={8.4} height={8.4} rx={1.2} fill={mark?.colour ?? 'none'} stroke="var(--color-rule)" strokeWidth={mark ? 0 : 0.6} />)}
          </svg>
        </div>
      ))}
      <p className="mt-1 flex flex-wrap gap-x-3 text-[12px] text-ink-soft">
        {levels.flatMap(({ habit }) => legendOf(habit, data).map((l) => <Key key={`${habit.id}-${l.key}`} colour={l.colour} label={l.label} />))}
        {used.some(({ habit }) => habit.kind === 'check') && <><Key colour={CHECK_COLOURS.done} label="done" /><Key colour={CHECK_COLOURS.partial} label="partly" /><Key colour={CHECK_COLOURS.missed} label="not done" /></>}
      </p>
    </section>
  )
}
const Key = ({ colour, label }: { colour: string; label: string }) => <span className="inline-flex items-center gap-1"><span className="size-2 rounded-[1px]" style={{ background: colour }} />{label}</span>

function useJournal() {
  const [first, last] = [toISO(JOURNAL_YEAR, 1, 1), toISO(JOURNAL_YEAR, 12, 31)]
  const trackers = useTrackerData(first, last)
  const tasks = useTasks(FIRST_DAY, LAST_DAY)
  const memories = useMemories()
  const rows = {
    sleep: useRows('sleep_records'), dayNotes: useRows('day_notes'), weekPages: useRows('week_pages'), weekItems: useRows('week_items'),
    monthPages: useRows('month_pages'), monthItems: useRows('month_items'), reflections: useRows('month_reflections'), gratitude: useRows('gratitude_entries'),
    books: useRows('books'), shows: useRows('shows'), events: useRows('events'), goals: useRows('yearly_goals'), bucket: useRows('bucket_items'),
    texts: useRows('journal_texts'), notes: useRows('notes'),
  }
  const nights = new Map(rows.sleep.rows.map((r) => [r.sleep_date, r]))
  return {
    ...rows, memories: memories.list,
    habits: [...trackers.habits.filter((h) => !h.hidden), SLEEP] as Tracked[],
    data: { ...trackers.data, sleep: (date: ISODate) => nights.get(date) } as TrackerData,
    // A repeating task that was never ticked is only a rule, and would fill every week to come.
    tasks: tasks.rows.filter((t) => t.done || !isOccurrence(t)),
    queries: [...trackers.queries, ...tasks.queries, ...memories.queries, ...Object.values(rows)],
  }
}
type Journal = ReturnType<typeof useJournal>

function PrintedWeek({ week, journal }: { week: Week; journal: Journal }) {
  const page = journal.weekPages.rows.find((w) => w.week_start === week.start)
  const items = journal.weekItems.rows.filter((i) => i.week_start === week.start).sort(byPosition)
  const days = daysOfWeek(week.start).map((date) => ({
    date,
    tasks: journal.tasks.filter((t: Task) => t.task_date === date).sort(byPosition).map((t) => ({ id: t.id, text: t.title, done: t.done })),
    events: journal.events.rows.filter((e) => e.event_date === date),
    note: journal.dayNotes.rows.find((n) => n.note_date === date)?.body.trim(),
  })).filter((d) => d.tasks.length || d.events.length || d.note)
  const texts = [page?.focus, page?.notes, page?.remember, page?.reflection].some((t) => t?.trim())
  if (!days.length && !items.length && !texts) return null
  return (
    <section className="mt-7" data-print-week={week.number}>
      <h2 className="break-after-avoid border-b border-rule pb-1 font-serif text-[23px] font-medium leading-tight">Week {week.number}<span className="ml-2 font-sans text-[14px] text-ink-soft">{weekRange(week)}</span></h2>
      {page?.focus?.trim() && <p className="mt-1 italic">{page.focus}</p>}
      {days.map((d) => (
        <section key={d.date} className="mt-3">
          <h3 className="break-after-avoid font-serif text-[18px] font-semibold leading-tight">{weekdayName(d.date)}<span className="ml-1.5 font-sans text-[13px] font-normal text-ink-soft">{shortDate(d.date)}</span></h3>
          {d.events.map((e) => <p key={e.id} className="font-medium">{e.title}</p>)}
          <Ticks items={d.tasks} />
          {d.note && <p className="whitespace-pre-wrap break-words italic">{d.note}</p>}
        </section>
      ))}
      <Checks title="Priorities" items={items.filter((i) => i.kind === 'priority')} />
      <Checks title="Reminders" items={items.filter((i) => i.kind === 'reminder')} />
      <Part title="Weekly notes" text={page?.notes} />
      <Part title="Things to remember" text={page?.remember} />
      <Part title="Looking back on the week" text={page?.reflection} />
    </section>
  )
}

function PrintedMonth({ month, journal }: { month: number; journal: Journal }) {
  const start = monthStart(JOURNAL_YEAR, month)
  const page = journal.monthPages.rows.find((p) => p.month_start === start)
  const items = journal.monthItems.rows.filter((i) => i.month_start === start).sort(byPosition)
  const events = journal.events.rows.filter((e) => parts(e.event_date).month === month).sort((a, b) => a.event_date.localeCompare(b.event_date))
  const books = journal.books.rows.filter((b) => b.month_start === start), shows = journal.shows.rows.filter((s) => s.month_start === start)
  const gratitude = journal.gratitude.rows.filter((g) => parts(g.entry_date).month === month).sort((a, b) => a.entry_date.localeCompare(b.entry_date))
  const answers = Object.entries(REFLECTION_PROMPTS).map(([prompt, title]) => ({ title, text: journal.reflections.rows.find((r) => r.month_start === start && r.prompt === prompt)?.body }))
  const memories = journal.memories.filter((m) => parts(m.memory_date).month === month)
  const Illustration = ILLUSTRATIONS[MONTH_THEMES[month]!.illustration]
  const of = (kind: string) => items.filter((i) => i.kind === kind)
  return (
    <article className="break-before-page pt-2" data-print-month={month}>
      <header className="mb-4 text-center">
        <Illustration className="mx-auto h-[150px] text-brown" />
        <h1 className="mt-2 font-serif text-[46px] font-medium leading-none">{monthName(month)}</h1>
        <p className="hand mt-2">{page?.quote ?? MONTH_THEMES[month]!.quote}</p>
      </header>
      <MonthRecap month={month} photos={false} />
      {events.length > 0 && <section><Heading>Important dates</Heading><ul>{events.map((e) => <li key={e.id}><span className="text-ink-soft">{shortDate(e.event_date)}</span> {e.title}{e.kind !== 'custom' && <span className="text-ink-soft"> ({EVENT_KINDS[e.kind].toLowerCase()})</span>}{e.notes && `. ${e.notes}`}</li>)}</ul></section>}
      <Checks title="Goals" items={of('goal')} />
      <Checks title="Priorities" items={of('priority')} />
      <Checks title="Looking forward to" items={of('look_forward')} />
      <Checks title="Reminders" items={of('reminder')} />
      <Part title="Notes" text={page?.notes} />
      <Trackers month={month} habits={journal.habits} data={journal.data} />
      {WEEKS.filter((w) => (isInYear(w.start) ? parts(w.start).month : 1) === month).map((w) => <PrintedWeek key={w.number} week={w} journal={journal} />)}
      {books.length > 0 && <section><Heading>Books read</Heading>{books.map((b) => <Entry key={b.id} picture={b.cover_path} title={b.title} line={b.author} rating={b.rating} text={b.review} />)}</section>}
      {shows.length > 0 && <section><Heading>Shows and films</Heading>{shows.map((s) => <Entry key={s.id} picture={s.poster_path} title={s.title} line={[s.season && `season ${s.season}`, s.episode && `episode ${s.episode}`].filter(Boolean).join(', ')} rating={s.rating} text={s.thoughts} />)}</section>}
      {gratitude.length > 0 && <section><Heading>Grateful for</Heading><ul>{gratitude.map((g) => <li key={g.id} className="flex break-inside-avoid gap-3"><span className="w-[46px] shrink-0 text-ink-soft">{shortDate(g.entry_date)}</span><span className="whitespace-pre-wrap break-words">{g.body}</span></li>)}</ul></section>}
      {answers.map((a) => <Part key={a.title} title={a.title} text={a.text} />)}
      {memories.length > 0 && (
        <section>
          <Heading>Memories</Heading>
          {memories.map((m) => (
            <div key={m.id} className="mb-5">
              <p className="break-after-avoid"><span className="font-medium">{m.title || m.caption || 'Memory'}</span> <span className="text-ink-soft">{longDate(m.memory_date)}</span></p>
              {m.title && m.caption && <p className="break-after-avoid italic">{m.caption}</p>}
              <div className={`my-1.5 grid items-start gap-2 ${m.photos.length > 1 ? 'grid-cols-2' : ''}`}>
                {m.photos.map((p) => <StoredImage key={p.id} path={p.path} alt={m.title || m.caption} className={`w-full break-inside-avoid object-contain object-left ${m.photos.length > 1 ? 'max-h-[90mm]' : 'max-h-[72mm] !bg-transparent'}`} />)}
              </div>
              {m.description && <Written>{m.description}</Written>}
            </div>
          ))}
        </section>
      )}
    </article>
  )
}

const Entry = ({ picture, title, line, rating, text }: { picture: string | null; title: string; line: string; rating: number | null; text: string }) => (
  <div className="mb-3 flex break-inside-avoid gap-3">
    {picture && <StoredImage path={picture} alt="" className="h-[78px] w-[54px] shrink-0 object-cover" />}
    <div className="min-w-0"><p className="font-medium">{title}</p>{line && <p className="text-ink-soft">{line}</p>}{rating !== null && <Stars rating={rating} />}{text && <Written>{text}</Written>}</div>
  </div>
)

function BeforeTheMonths({ journal }: { journal: Journal }) {
  const text = (key: string) => journal.texts.rows.find((t) => t.key === key)?.body
  return (
    <>
      <header className="flex min-h-[170mm] flex-col items-center justify-center text-center">
        <p className="font-serif text-[84px] font-medium leading-none">{JOURNAL_YEAR}</p>
        <p className="mt-4 font-serif text-[24px]">{text('cover_subtitle') || DEFAULT_SUBTITLE}</p>
      </header>
      <article className="break-before-page">
        <Part title="Welcome" text={text('welcome')} />
        <Checks title="Yearly goals" items={[...journal.goals.rows].sort(byPosition)} />
        <Checks title="Bucket list" items={[...journal.bucket.rows].sort(byPosition)} />
      </article>
    </>
  )
}

function AfterTheMonths({ journal, notes }: { journal: Journal; notes: boolean }) {
  const letter = journal.texts.rows.find((t) => t.key === 'letter')?.body.trim()
  const used = journal.habits.map((habit) => ({ habit, marks: YEAR.flatMap((date) => { const mark = markOf(habit, date, journal.data); return mark ? [{ date, colour: mark.colour }] : [] }) })).filter((h) => h.marks.length)
  const pages = [...journal.notes.rows].sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? ''))
  return (
    <>
      {used.length > 0 && (
        <article className="break-before-page">
          <h2 className="mb-3 font-serif text-[28px] font-medium">Year in Pixels</h2>
          <div className="grid grid-cols-2 gap-4">{used.map(({ habit, marks }) => <div key={habit.id} className="break-inside-avoid"><p className="mb-1 font-medium">{habit.label}</p><YearGrid marks={marks} /></div>)}</div>
        </article>
      )}
      {letter && <article className="break-before-page"><h2 className="mb-3 font-serif text-[28px] font-medium">A letter to my future self</h2><Written>{letter}</Written></article>}
      {notes && pages.length > 0 && (
        <article className="break-before-page">
          <h2 className="mb-1 font-serif text-[28px] font-medium">Brain Dump and Notes</h2>
          {pages.map((n) => <section key={n.id}><Heading>{n.title || 'Untitled'}</Heading><Written>{n.body}</Written></section>)}
        </article>
      )}
    </>
  )
}
const YEAR = MONTH_NAMES.flatMap((_, i) => daysOfMonth(JOURNAL_YEAR, i + 1))

/** Months with something in them. The rest would be a title on an empty page. */
function monthsWritten(j: Journal): number[] {
  const dates = [
    ...j.tasks.map((t) => t.task_date), ...j.dayNotes.rows.map((n) => n.note_date), ...j.events.rows.map((e) => e.event_date),
    ...j.gratitude.rows.map((g) => g.entry_date), ...j.memories.map((m) => m.memory_date), ...j.sleep.rows.map((s) => s.sleep_date),
    ...j.weekPages.rows.map((w) => w.week_start), ...j.weekItems.rows.map((w) => w.week_start),
    ...[...j.monthPages.rows, ...j.monthItems.rows, ...j.reflections.rows, ...j.books.rows, ...j.shows.rows].map((r) => r.month_start),
    ...YEAR.filter((date) => j.data.day(date) || j.habits.some((h) => j.data.check(date, h.id))),
  ]
  const months = new Set(dates.map((d) => (parts(d).year < JOURNAL_YEAR ? 1 : parts(d).year > JOURNAL_YEAR ? 12 : parts(d).month)))
  return [...months].sort((a, b) => a - b)
}

/** Printing waits for the photographs, or they would be missing from the paper. */
async function picturesLoaded() {
  const loaded = () => [...document.querySelectorAll<HTMLImageElement>('.print-sheet img')].every((i) => i.complete && i.naturalWidth > 0)
  for (let waited = 0; !loaded() && waited < 60_000; waited += 200) await new Promise((r) => { setTimeout(r, 200) })
  return loaded()
}

export function PrintedYear() {
  const navigate = useNavigate()
  const journal = useJournal()
  const ready = journal.queries.every((q) => q.status === 'ready')
  const written = useMemo(() => (ready ? monthsWritten(journal) : []), [ready])
  const [chosen, choose] = useState(0)
  const [notes, setNotes] = useState(false)
  const [state, setState] = useState<'idle' | 'waiting' | 'missing'>('idle')
  useEffect(() => { document.title = `Journal ${JOURNAL_YEAR}` }, [])
  useEffect(() => { setState('idle') }, [chosen, notes])

  const print = async (anyway = false) => {
    setState('waiting')
    if (!anyway && !(await picturesLoaded())) return setState('missing')
    setState('idle')
    window.print()
  }
  const whole = chosen === 0
  return (
    <main className="print-desk h-full overflow-y-auto bg-cream">
      <style>{PAPER}</style>
      <nav aria-label="Printing" className="sticky top-0 z-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 border-b border-rule bg-ivory px-4 py-2 print:hidden">
        <button className="btn-quiet" onClick={() => navigate(pagePath('backup'))}>Back to the journal</button>
        <label className="flex items-center gap-2">Print
          <select className="field !w-auto" value={chosen} onChange={(e) => choose(Number(e.target.value))}>
            <option value={0}>the whole year</option>
            {written.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
          </select>
        </label>
        {whole && <label className="flex items-center gap-2"><input type="checkbox" checked={notes} onChange={(e) => setNotes(e.target.checked)} />With Brain Dump and Notes</label>}
        <button className="btn" disabled={!ready || state === 'waiting'} onClick={() => void print()}>{state === 'waiting' ? 'Waiting for the photographs…' : 'Print, or save as PDF'}</button>
        {state === 'missing' && <p role="alert" className="text-alert">Some photographs did not arrive. <button className="btn-quiet" onClick={() => void print(true)}>Print without them</button></p>}
      </nav>
      <div className="print-sheet mx-auto my-6 w-[148mm] max-w-full bg-paper px-[13mm] py-[14mm] text-[15px] leading-[1.45] shadow-[0_18px_40px_-20px_rgb(74_59_51/.6)]">
        <Loadable of={journal.queries}>
          {whole && <BeforeTheMonths journal={journal} />}
          {(whole ? written : [chosen]).map((m) => <PrintedMonth key={m} month={m} journal={journal} />)}
          {whole && <AfterTheMonths journal={journal} notes={notes} />}
        </Loadable>
      </div>
    </main>
  )
}

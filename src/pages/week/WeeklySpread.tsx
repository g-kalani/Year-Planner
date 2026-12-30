import { useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { hasWeek, isInYear, pagePath, weekSlug } from '../../book/paths'
import { useShowToday } from '../../book/useShowToday'
import { useToday } from '../../book/useToday'
import { CheckList, listOf } from '../../components/CheckList'
import { DayTasks } from '../../components/DayTasks'
import { Doodle, weekDoodle } from '../../components/Doodles'
import { Icon } from '../../components/Icon'
import { Loadable } from '../../components/Loadable'
import { TextLine, WritingArea } from '../../components/Text'
import { store, useRow, useRows } from '../../data/hooks'
import type { DayNote, JournalEvent, Task, WeekItem, WeekPage } from '../../data/schema'
import { useTasks } from '../../data/tasks'
import { useSections } from '../../data/useSections'
import { daysOfWeek, longDate, monthName, parts, weekdayName, weekRange, type ISODate, type Week } from '../../lib/dates'
import { DayEvents } from '../month/DayEvents'

/** One day: its important dates, its tasks and a small note. */
export function DailyTaskList({ date, tasks, events, note, withNote }: { date: ISODate; tasks: Task[]; events: JournalEvent[]; note?: DayNote; withNote: boolean }) {
  const isToday = useToday() === date
  const name = weekdayName(date)
  const p = parts(date)
  return (
    <section aria-label={`${name}, ${longDate(date)}`} aria-current={isToday ? 'date' : undefined} data-day={date} className="border-t border-rule pb-2 pt-1.5">
      <h2 className="mb-0.5 flex items-baseline gap-2">
        <span className="font-serif text-[22px] font-semibold leading-tight">{name}</span>
        <span className={`label ${isToday ? 'rounded-full bg-rose px-2 !text-ink' : ''}`}>
          {isInYear(date) ? `${p.day} ${monthName(p.month)}` : longDate(date)}{isToday && ' · today'}
        </span>
      </h2>
      <DayEvents date={date} events={events} />
      <div className={withNote ? 'grid grid-cols-[1fr_34%] gap-x-5 max-[520px]:grid-cols-1' : ''}>
      <DayTasks date={date} tasks={tasks} />
      {withNote && <WritingArea label={`Notes for ${name}`} lines={2} className="h-full border-rule text-[15px] italic text-ink-soft min-[521px]:border-l min-[521px]:pl-3 max-[520px]:mt-1 max-[520px]:pl-7" placeholder="Notes" value={note?.body ?? ''}
        onChange={(body) => store.save('day_notes', { note_date: date }, { body }, { typing: true })} />}
      </div>
    </section>
  )
}

export function WeekList({ week, kind, title, add, rows }: { week: Week; kind: WeekItem['kind']; title: string; add: string; rows: WeekItem[] }) {
  return (
    <section>
      <h2 className="heading">{title}</h2>
      <CheckList {...listOf('week_items', rows.filter((r) => r.kind === kind), { week_start: week.start, kind })} noun={kind} addLabel={add} />
    </section>
  )
}

/** Everything the two pages of a week share, and how one of its days is drawn. */
function useWeek(week: Week) {
  const tasks = useTasks(week.start, week.end)
  const notes = useRows('day_notes', [['note_date', 'gte', week.start], ['note_date', 'lte', week.end]])
  const events = useRows('events', [['event_date', 'gte', week.start], ['event_date', 'lte', week.end]])
  const page = useRow('week_pages', { week_start: week.start })
  const { shows, query: sections } = useSections()
  const queries = [...tasks.queries, notes, events, page, sections]
  const days = useRef<HTMLDivElement>(null)
  useShowToday(days, '[aria-current="date"]', queries.every((q) => q.status === 'ready'))
  const day = (date: ISODate) => {
    const note = notes.rows.find((n) => n.note_date === date)
    return <DailyTaskList key={date} date={date} tasks={tasks.rows} events={events.rows} note={note} withNote={shows('day_notes', note?.body)} />
  }
  return { page: page.row, queries, shows, days, day }
}
const write = (week: Week, patch: Partial<WeekPage>) => store.save('week_pages', { week_start: week.start }, patch, { typing: true })

export function WeekdaysPage({ week }: { week: Week }) {
  const navigate = useNavigate()
  const { page, queries, shows, days, day } = useWeek(week)
  const items = useRows('week_items', [['week_start', 'eq', week.start]])
  const to = (n: number) => navigate(pagePath(weekSlug(n)))
  return (
    <>
      <header className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5"><h1 className="title">Week {week.number}</h1><Doodle name={weekDoodle(week.number, 0)} className="title-doodle" /></div>
          <p className="text-[15px] text-ink-soft">{weekRange(week)}</p>
        </div>
        <span className="flex shrink-0">
          <button className="btn-icon" aria-label="Previous week" disabled={!hasWeek(week.number - 1)} onClick={() => to(week.number - 1)}><Icon name="left" /></button>
          <button className="btn-icon" aria-label="Next week" disabled={!hasWeek(week.number + 1)} onClick={() => to(week.number + 1)}><Icon name="right" /></button>
        </span>
      </header>
      <Loadable of={[...queries, items]}>
        <label className="mt-2 flex items-baseline gap-3 border-y border-rule py-1.5">
          <span className="heading shrink-0">Focus</span>
          <TextLine label="Weekly focus" placeholder="One thing to hold on to" value={page?.focus ?? ''} onChange={(focus) => write(week, { focus })} />
        </label>
        <div className="grid grid-cols-2 gap-6 py-3 max-[420px]:grid-cols-1">
          <WeekList week={week} kind="priority" title="Priorities" add="Add a priority" rows={items.rows} />
          {shows('week_reminders', items.rows.some((r) => r.kind === 'reminder')) && <WeekList week={week} kind="reminder" title="Reminders" add="Add a reminder" rows={items.rows} />}
        </div>
        <div ref={days} className="flex flex-1 flex-col [&>section]:flex-1">
          {daysOfWeek(week.start).slice(0, 4).map(day)}
        </div>
      </Loadable>
    </>
  )
}

export function WeekendPage({ week }: { week: Week }) {
  const { page, queries, shows, days, day } = useWeek(week)
  return (
    <Loadable of={queries}>
      <div ref={days} className="flex flex-1 flex-col [&>section]:flex-1 [&>section:first-child]:border-t-0">
        {daysOfWeek(week.start).slice(4).map(day)}
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-rule pt-3 max-[420px]:grid-cols-1">
        {shows('week_notes', page?.notes) && <div>
          <h2 className="heading">Weekly notes</h2>
          <WritingArea ruled lines={4} label="Weekly notes" value={page?.notes ?? ''} onChange={(notes) => write(week, { notes })} />
        </div>}
        {shows('week_remember', page?.remember) && <div>
          <h2 className="heading">Things to remember</h2>
          <WritingArea ruled lines={4} label="Things to remember" value={page?.remember ?? ''} onChange={(remember) => write(week, { remember })} />
        </div>}
        {shows('week_reflection', page?.reflection) && <div className="col-span-full">
          <div className="flex items-end justify-between"><h2 className="heading">Looking back on the week</h2><Doodle name={weekDoodle(week.number, 1)} className="-mt-4 size-10" /></div>
          <WritingArea ruled lines={3} label="Weekly reflection" value={page?.reflection ?? ''} onChange={(reflection) => write(week, { reflection })} />
        </div>}
      </div>
    </Loadable>
  )
}

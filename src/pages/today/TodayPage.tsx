/** The everyday page: what an ordinary day needs, gathered from the pages where it is kept. */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { daySlug, isInYear, nearestWeek, pagePath, weekSlug } from '../../book/paths'
import { useBookSize } from '../../book/useBookSize'
import { useToday } from '../../book/useToday'
import { BackupReminder } from '../../components/BackupReminder'
import { AddLine, Checkbox } from '../../components/CheckList'
import { DayTasks, moveAndTell, TaskMove } from '../../components/DayTasks'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { WritingArea } from '../../components/Text'
import { JOURNAL_YEAR } from '../../config/journal'
import { byPosition, store, useRow, useRows } from '../../data/hooks'
import type { Habit } from '../../data/schema'
import { saveTask, useTasks } from '../../data/tasks'
import { useSections } from '../../data/useSections'
import { addDays, longDate, shortDate, weekdayName, type ISODate } from '../../lib/dates'
import { formatDuration, totalMinutes } from '../../lib/sleep'
import { DayEvents } from '../month/DayEvents'
import { SleepEditor } from '../month/SleepTracker'
import { anxietyShade, CHECK_COLOURS, CHECK_NAMES, glasses, useTrackerData, type TrackerData } from '../month/trackerMarks'
import { MOST_GLASSES, setCheck, setDay, setGlasses } from '../month/trackerWrites'

const LOOK_BACK = 7

function Night({ date }: { date: ISODate }) {
  const { row, status, reload } = useRow('sleep_records', { sleep_date: date })
  const [editing, setEditing] = useState(false)
  const total = totalMinutes(row?.minutes_by_hour ?? [])
  return (
    <section className="mb-4 flex items-baseline justify-between gap-4 border-b border-rule pb-2">
      <h2 className="heading">Last night</h2>
      <Loadable of={[{ status, reload }]}>
        <button className="btn-quiet" onClick={() => setEditing(true)}>{total ? `${formatDuration(total)} asleep` : 'Record your sleep'}</button>
      </Loadable>
      {editing && <SleepEditor date={date} record={row} onClose={() => setEditing(false)} />}
    </section>
  )
}

function Plan({ date }: { date: ISODate }) {
  const navigate = useNavigate()
  const { rows, queries } = useTasks(addDays(date, -LOOK_BACK), date)
  const note = useRow('day_notes', { note_date: date })
  const events = useRows('events', [['event_date', 'eq', date]])
  const { shows, query: sections } = useSections()
  const left = rows.filter((t) => !t.done && t.task_date < date).sort((a, b) => a.task_date.localeCompare(b.task_date) || byPosition(a, b))
  return (
    <>
      <PageHeader title={weekdayName(date)} note={longDate(date)} aside={<button className="btn-quiet" onClick={() => navigate(pagePath(daySlug(date)!))}>See the whole week</button>} />
      {isInYear(date) && <Night date={date} />}
      <Loadable of={[...queries, note, events, sections]}>
        <section aria-label="Today's tasks" className="mb-5">
          <DayEvents date={date} events={events.rows} className="mb-4" />
          <h2 className="heading mb-1">Tasks</h2>
          <DayTasks date={date} tasks={rows} />
        </section>
        {left.length > 0 && (
          <section aria-label="Left from earlier days" className="mb-5">
            <h2 className="heading mb-1">Left from earlier days</h2>
            <ul>
              {left.map((t) => (
                <li key={t.id} className="flex items-start gap-2.5 py-0.5">
                  <Checkbox checked={false} label={`${t.title}, done`} onChange={() => saveTask(t, { done: true })} />
                  <span className="min-w-0 flex-1 break-words">{t.title}<span className="label ml-2">{weekdayName(t.task_date)}</span></span>
                  <button className="btn-quiet !min-h-0" aria-label={`Do ${t.title} today`} onClick={() => moveAndTell(t, date)}>Today</button>
                  <TaskMove task={t} className="-my-1" />
                </li>
              ))}
            </ul>
          </section>
        )}
        {shows('day_notes', note.row?.body) && (
          <section className="flex flex-1 flex-col">
            <h2 className="heading mb-1">Notes</h2>
            <WritingArea ruled lines={3} label="Notes for today" className="flex-1" value={note.row?.body ?? ''}
              onChange={(body) => store.save('day_notes', { note_date: date }, { body }, { typing: true })} />
          </section>
        )}
      </Loadable>
    </>
  )
}

/** One choice among a few. Choosing it again clears it. */
function Choice({ name, on, colour, ink, onPick, children }: { name: string; on: boolean; colour: string; ink?: string; onPick(): void; children?: React.ReactNode }) {
  return (
    <button type="button" aria-label={name} title={name} aria-pressed={on} onClick={onPick}
      className={`flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-[3px] border px-2 text-[14px] transition-colors [@media(pointer:coarse)]:min-h-10 ${on ? 'border-ink font-medium' : 'border-rule hover:border-brown'}`}
      style={on ? { background: colour, color: ink ?? 'var(--color-ink)' } : undefined}>
      {!on && <span className="size-3 rounded-[2px]" style={{ background: colour }} />}{children ?? name}
    </button>
  )
}

function Track({ habit, date, data }: { habit: Habit; date: ISODate; data: TrackerData }) {
  const day = data.day(date)
  switch (habit.kind) {
    case 'mood':
    case 'health': {
      const column = habit.kind === 'mood' ? 'mood_id' : 'health_id'
      const levels = habit.kind === 'mood' ? data.moods : data.health
      return levels.map((l) => {
        const on = day?.[column] === l.id
        return <Choice key={l.id} name={l.label} on={on} colour={l.colour} ink={readableOn(l.colour)} onPick={() => setDay(date, { [column]: on ? null : l.id })} />
      })
    }
    case 'anxiety': {
      const max = Math.max(data.settings?.anxiety_max ?? 5, day?.anxiety ?? 0)
      return Array.from({ length: max }, (_, i) => i + 1).map((n) => {
        const on = day?.anxiety === n
        return <Choice key={n} name={`Level ${n} of ${max}`} on={on} {...anxietyShade(n, max)} onPick={() => setDay(date, { anxiety: on ? null : n })}>{n}</Choice>
      })
    }
    case 'water': {
      const count = day?.water_glasses ?? 0
      const target = day?.water_target ?? data.settings?.water_target ?? 8
      return (
        <>
          <button type="button" className="btn-icon border border-rule" aria-label="One glass less" disabled={!count} onClick={() => setGlasses(date, count - 1, target)}>−</button>
          <span role="status" className="min-w-[92px] text-center">{count} of {glasses(target)}</span>
          <button type="button" className="btn-icon border border-rule" aria-label="One glass more" disabled={count === MOST_GLASSES} onClick={() => setGlasses(date, count + 1, target)}>+</button>
        </>
      )
    }
    default: {
      const state = data.check(date, habit.id)
      return (['done', 'partial', 'missed'] as const).map((s) =>
        <Choice key={s} name={CHECK_NAMES[s]} on={state === s} colour={CHECK_COLOURS[s]} onPick={() => setCheck(date, habit.id, state === s ? undefined : s)} />)
    }
  }
}

/** Dark or pale writing, whichever can be read on a colour the owner chose. */
function readableOn(colour: string) {
  const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(colour.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? 'var(--color-ink)' : 'var(--color-paper)'
}

function Marks({ date }: { date: ISODate }) {
  const navigate = useNavigate()
  const { data, habits, queries } = useTrackerData(date, date)
  const gratitude = useRows('gratitude_entries', [['entry_date', 'eq', date]])
  const shown = habits.filter((h) => !h.hidden)
  return (
    <>
      <PageHeader title="How today is going" aside={<button className="btn-quiet" onClick={() => navigate(pagePath('tracker-settings'))}>Change what I track</button>} />
      <Loadable of={[...queries, gratitude]}>
        <div className="mb-5">
          {shown.map((h) => (
            <div key={h.id} role="group" aria-label={h.label} data-track={h.id} className="grid grid-cols-[112px_1fr] items-center gap-x-3 border-b border-rule py-1.5 max-[420px]:grid-cols-1">
              <span className="font-medium">{h.label}</span>
              <span className="flex flex-wrap items-center gap-1.5"><Track habit={h} date={date} data={data} /></span>
            </div>
          ))}
        </div>
        <section aria-label="Gratitude">
          <h2 className="heading mb-1">Today I am grateful for</h2>
          <ul>{[...gratitude.rows].sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? '')).map((g) => <li key={g.id} className="whitespace-pre-wrap break-words py-0.5 pl-[28px]">{g.body}</li>)}</ul>
          <AddLine label="Something small will do" onAdd={(body) => store.create('gratitude_entries', { id: crypto.randomUUID(), entry_date: date, body, marker: null })} />
        </section>
      </Loadable>
    </>
  )
}

const Evening = ({ date }: { date: ISODate }) => (
  <>
    {isInYear(date) ? <Marks date={date} /> : (
      <>
        <PageHeader title="How today is going" />
        <p className="text-ink-soft">Trackers, sleep and gratitude belong to the days of {JOURNAL_YEAR}, so this page wakes up on 1 January.</p>
      </>
    )}
    <BackupReminder className="mt-auto pt-4" />
  </>
)

/** On a wide screen the two halves face each other. On a narrow one this page holds both. */
export function TodayPage() {
  const date = useToday()
  const navigate = useNavigate()
  const single = useBookSize().mode === 'single'
  if (!daySlug(date)) {
    return (
      <>
        <PageHeader title={weekdayName(date)} note={longDate(date)} />
        <p className="mb-3 text-ink-soft">This journal covers {JOURNAL_YEAR}.</p>
        <button className="btn self-start" onClick={() => navigate(pagePath(weekSlug(nearestWeek(date).number)))}>Open the nearest week, from {shortDate(nearestWeek(date).start)}</button>
      </>
    )
  }
  return <>
    <Plan key={date} date={date} />
    {single && <div className="mt-8 flex flex-1 flex-col"><Evening key={date} date={date} /></div>}
  </>
}

export function TodayEvening() {
  const date = useToday()
  return daySlug(date) ? <Evening key={date} date={date} /> : null
}

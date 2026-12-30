import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { daySlug, hasMonth, hasWeek, monthSlug, pagePath, weekSlug } from '../../book/paths'
import { useToday } from '../../book/useToday'
import { Dialog } from '../../components/Dialog'
import { Doodle } from '../../components/Doodles'
import { Icon } from '../../components/Icon'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { JOURNAL_YEAR } from '../../config/journal'
import { MONTH_THEMES } from '../../config/months'
import { useRows } from '../../data/hooks'
import type { JournalEvent } from '../../data/schema'
import { DAY_NAMES, daysOfWeek, longDate, monthEnd, monthName, monthStart, parts, weekdayName, weeksTouchingMonth, type ISODate } from '../../lib/dates'
import { EVENT_KINDS, EventDialog } from './EventDialog'

function DayDialog({ date, events, onEdit, onAdd, onClose }: { date: ISODate; events: JournalEvent[]; onEdit(e: JournalEvent): void; onAdd(): void; onClose(): void }) {
  const navigate = useNavigate()
  const week = daySlug(date)
  return (
    <Dialog title={`${weekdayName(date)}, ${longDate(date)}`} onClose={onClose}>
      {events.length === 0 ? <p className="text-ink-soft">Nothing marked on this day yet.</p> : (
        <ul className="border-t border-rule">
          {events.map((e) => (
            <li key={e.id} className="border-b border-rule">
              <button className="flex w-full items-baseline justify-between gap-4 py-2 text-left hover:bg-cream/50" onClick={() => onEdit(e)}>
                <span className="min-w-0 break-words">{e.title}{e.notes && <span className="block text-[15px] text-ink-soft">{e.notes}</span>}</span>
                <span className="label shrink-0">{EVENT_KINDS[e.kind]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-6">
        <button className="btn" onClick={onAdd}>Add to this day</button>
        {week && <button className="btn-quiet" onClick={() => navigate(pagePath(week))}>Go to this week</button>}
      </div>
    </Dialog>
  )
}

export function MonthlyCalendar({ month }: { month: number }) {
  const navigate = useNavigate()
  const today = useToday()
  const events = useRows('events', [['event_date', 'gte', monthStart(JOURNAL_YEAR, month)], ['event_date', 'lte', monthEnd(JOURNAL_YEAR, month)]])
  const [day, setDay] = useState<ISODate | null>(null)
  const [editing, setEditing] = useState<JournalEvent | 'new' | null>(null)
  const weeks = weeksTouchingMonth(JOURNAL_YEAR, month)
  const on = (date: ISODate) => events.rows.filter((e) => e.event_date === date).sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? ''))

  return (
    <>
      <PageHeader title={`${monthName(month)} ${JOURNAL_YEAR}`} aside={
        <span className="flex">
          <button className="btn-icon" aria-label="Previous month" disabled={!hasMonth(month - 1)} onClick={() => navigate(pagePath(monthSlug(month - 1, 'calendar')))}><Icon name="left" /></button>
          <button className="btn-icon" aria-label="Next month" disabled={!hasMonth(month + 1)} onClick={() => navigate(pagePath(monthSlug(month + 1, 'calendar')))}><Icon name="right" /></button>
        </span>
      } />
      <Loadable of={[events]}>
        <table className="h-full w-full flex-1 table-fixed border-collapse">
          <thead>
            <tr className="h-8">
              <th className="w-[34px] max-[599px]:w-[26px]"><span className="sr-only">Week</span></th>
              {DAY_NAMES.map((d) => <th key={d} scope="col" className="label"><span aria-hidden="true">{d.slice(0, 3)}</span><span className="sr-only">{d}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week.start}>
                <th scope="row" className="align-top">
                  <button className="mt-1 size-7 rounded-full text-[14px] font-medium text-ink-soft underline decoration-taupe underline-offset-2 hover:bg-cream disabled:no-underline"
                    disabled={!hasWeek(week.number)} aria-label={`Go to week ${week.number}`} title={`Week ${week.number}`} onClick={() => navigate(pagePath(weekSlug(week.number)))}>{week.number}</button>
                </th>
                {daysOfWeek(week.start).map((date, column) => {
                  const inMonth = parts(date).month === month && parts(date).year === JOURNAL_YEAR
                  if (!inMonth) return <td key={date} className="border border-rule bg-cream/25 p-1 text-center">{column % 2 === 0 && <Doodle name={MONTH_THEMES[month]!.blanks[column / 2]!} className="mx-auto w-[min(44px,90%)] opacity-90" />}</td>
                  const marked = on(date)
                  return (
                    <td key={date} className="relative h-[66px] border border-rule p-0">
                      <button className="absolute inset-0 flex flex-col items-stretch gap-0.5 overflow-hidden p-1 text-left transition-colors hover:bg-cream/50" onClick={() => setDay(date)}
                        aria-label={`${longDate(date)}${date === today ? ', today' : ''}${marked.length ? `: ${marked.map((e) => e.title).join(', ')}` : ''}`}>
                        <span className={`inline-flex size-6 items-center justify-center rounded-full font-serif text-[18px] font-semibold leading-none ${date === today ? 'bg-rose' : ''}`}>{parts(date).day}</span>
                        {marked.slice(0, 2).map((e) => <span key={e.id} className="truncate border-l-2 border-sage pl-1 text-[13px] leading-tight max-[599px]:text-[11px]">{e.title}</span>)}
                        {marked.length > 2 && <span className="text-[12px] leading-tight text-ink-soft">+{marked.length - 2} more</span>}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Loadable>
      <p className="mt-2 shrink-0 text-[14px] text-ink-soft">The numbers on the left open that week.</p>
      {day && !editing && <DayDialog date={day} events={on(day)} onEdit={setEditing} onAdd={() => setEditing('new')} onClose={() => setDay(null)} />}
      {day && editing && <EventDialog event={editing === 'new' ? undefined : editing} date={day} onClose={() => setEditing(null)} />}
    </>
  )
}

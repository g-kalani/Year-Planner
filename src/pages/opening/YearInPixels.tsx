import { useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { monthSlug, pagePath } from '../../book/paths'
import { useToday } from '../../book/useToday'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { JOURNAL_YEAR } from '../../config/journal'
import { useRows, useShared } from '../../data/hooks'
import { addDays, clampToYear, daysInMonth, daysOfMonth, longDate, MONTH_NAMES, parts, toISO } from '../../lib/dates'
import { MarkFill } from '../month/trackerCells'
import { legendOf, markOf, SLEEP, useTrackerData, type Tracked, type TrackerData } from '../month/trackerMarks'

const [FIRST, LAST] = [toISO(JOURNAL_YEAR, 1, 1), toISO(JOURNAL_YEAR, 12, 31)]
const DATES = MONTH_NAMES.flatMap((_, i) => daysOfMonth(JOURNAL_YEAR, i + 1))
const at = (date: string) => { const { month, day } = parts(date); return `M${(day - 1) * 6 + 0.5} ${(month - 1) * 6 + 0.5}h5v5h-5z` }
const BLANKS = DATES.map(at).join('')

/** The squares of one tracker: a row for each month. */
export const YearGrid = ({ marks }: { marks: { date: string; colour: string }[] }) => (
  <svg viewBox="0 0 186 72" className="block w-full" aria-hidden="true">
    <path d={BLANKS} fill="none" stroke="var(--color-rule)" strokeWidth={0.5} />
    {marks.map(({ date, colour }) => <path key={date} d={at(date)} fill={colour} />)}
  </svg>
)

/** The whole year of one tracker, small. */
function MiniYear({ tracker, data, onOpen }: { tracker: Tracked; data: TrackerData; onOpen(): void }) {
  const marks = DATES.flatMap((date) => { const mark = markOf(tracker, date, data); return mark ? [{ date, colour: mark.colour }] : [] })
  const count = `${marks.length} ${marks.length === 1 ? 'day' : 'days'}`
  return (
    <button data-mini={tracker.id} data-count={marks.length} aria-label={`${tracker.label}, ${count} recorded. Look closer`} onClick={onOpen}
      className="rounded-[2px] p-1.5 text-left transition-colors hover:bg-cream/60">
      <span className="mb-1 flex items-baseline justify-between gap-2"><span className="heading truncate !text-[17px]">{tracker.label}</span><span className="label shrink-0 !text-[13px]">{marks.length ? count : ''}</span></span>
      <YearGrid marks={marks} />
    </button>
  )
}

/** Read-only. Every square is read from the monthly habit trackers and the sleep pages. */
export function YearInPixels() {
  const navigate = useNavigate()
  const today = useToday()
  const { data: habitData, habits, queries } = useTrackerData(FIRST, LAST)
  const sleep = useRows('sleep_records', [['sleep_date', 'gte', FIRST], ['sleep_date', 'lte', LAST]])
  const nights = new Map(sleep.rows.map((r) => [r.sleep_date, r]))
  const data: TrackerData = { ...habitData, sleep: (date) => nights.get(date) }
  const trackers: Tracked[] = [...habits.filter((h) => !h.hidden), SLEEP]
  const [chosen, choose] = useShared<string>('pixels/tracker', 'all')
  const tracker = trackers.find((t) => t.id === chosen)

  // The year is one stop for the Tab key; arrows move between its days.
  const [resting, setResting] = useState(clampToYear(today, JOURNAL_YEAR))
  const move = (e: KeyboardEvent) => {
    const { month, day } = parts(resting)
    const beside = (m: number) => m >= 1 && m <= 12 ? toISO(JOURNAL_YEAR, m, Math.min(day, daysInMonth(JOURNAL_YEAR, m))) : resting
    const to = { ArrowDown: addDays(resting, 1), ArrowUp: addDays(resting, -1), ArrowRight: beside(month + 1), ArrowLeft: beside(month - 1) }[e.key]
    if (!to) return
    e.preventDefault()
    e.currentTarget.querySelector<HTMLElement>(`[data-pixel="${to}"]`)?.focus()
  }

  const marks = new Map(tracker ? DATES.map((date) => [date, markOf(tracker, date, data)]) : [])
  const recorded = [...marks.values()].filter(Boolean)
  const count = (key: string) => recorded.filter((m) => m!.key === key).length

  return (
    <>
      <PageHeader title="Year in Pixels" note={!tracker ? 'Everything you track, side by side. Choose one to look closer.' : tracker.kind === 'sleep' ? 'One square for every night, with its hours of sleep.' : 'One square for every day.'} />
      <Loadable of={[...queries, sleep]}>
        <div role="group" aria-label="Tracker" className="mb-3 flex flex-wrap gap-x-1 gap-y-0.5">
          {[{ id: 'all', label: 'All' }, ...trackers].map((t) => {
            const on = t.id === (tracker?.id ?? 'all')
            return <button key={t.id} aria-pressed={on} onClick={() => choose(t.id)} className={`min-h-7 max-w-[160px] truncate rounded-[2px] px-2 text-[14px] transition-colors [@media(pointer:coarse)]:min-h-10 ${on ? 'bg-rose/70 font-medium' : 'text-ink-soft hover:bg-cream/70 hover:text-ink'}`}>{t.label}</button>
          })}
        </div>
        {!tracker ? (
          <div className="grid grid-cols-2 content-start gap-x-4 gap-y-2 min-[600px]:grid-cols-3">
            {trackers.map((t) => <MiniYear key={t.id} tracker={t} data={data} onOpen={() => choose(t.id)} />)}
          </div>
        ) : (
          <div className="flex flex-1 flex-wrap items-start justify-center gap-x-10 gap-y-5"
            style={{ '--s': 'clamp(15px, min(calc((100dvh - 330px) / 31), calc((100vw - 84px) / 12)), 22px)' } as React.CSSProperties}>
            <div className="flex" data-noturn onKeyDown={move}>
              <div className="mr-1.5 mt-[20px] text-right text-[11px] text-ink-soft" aria-hidden="true">
                {Array.from({ length: 31 }, (_, i) => <div key={i} className="flex items-center justify-end leading-none" style={{ height: 'var(--s)' }}>{i + 1}</div>)}
              </div>
              {MONTH_NAMES.map((name, i) => {
                return (
                  <div key={name} role="group" aria-label={name}>
                    <div className="h-[20px] text-center text-[13px] text-ink-soft" aria-hidden="true">{name[0]}</div>
                    {daysOfMonth(JOURNAL_YEAR, i + 1).map((date) => {
                      const mark = marks.get(date)
                      const label = `${longDate(date)}: ${mark?.label ?? 'not recorded'}`
                      return (
                        <button key={date} data-pixel={date} data-mark={mark?.key ?? ''} aria-label={label} title={label} tabIndex={date === resting ? 0 : -1} onFocus={() => setResting(date)}
                          className="cell !block" style={{ width: 'var(--s)', height: 'var(--s)' }}
                          onClick={() => navigate(pagePath(monthSlug(i + 1, tracker.kind === 'sleep' ? 'sleep' : 'habits')), { state: { date, tracker: tracker.id } })}>
                          {mark && <MarkFill mark={mark} small />}
                          {date === today && <span className="absolute inset-[1px] rounded-[3px] border-2 border-ink" />}
                        </button>
                      )
                    })}
                  </div>
                )
              })}
            </div>
            <div className="pt-5 max-[599px]:pt-0">
              <h2 className="heading mb-2 max-w-[160px]">{tracker.label}</h2>
              <ul className="flex flex-col gap-1.5 max-[599px]:grid max-[599px]:grid-cols-3 max-[599px]:gap-x-5">
                {legendOf(tracker, data).map((m) => (
                  <li key={m.key} className="flex items-center gap-2 text-[15px]"><span className="relative -m-0.5 size-5 shrink-0"><MarkFill mark={m} small /></span>{m.label}<span className="text-ink-soft">{count(m.key) || ''}</span></li>
                ))}
              </ul>
              <p className="mt-4 max-w-[150px] text-[14px] text-ink-soft max-[599px]:mt-2 max-[599px]:max-w-none">{recorded.length} of 365 days. Choose a square to open that month's tracker.</p>
            </div>
          </div>
        )}
      </Loadable>
    </>
  )
}

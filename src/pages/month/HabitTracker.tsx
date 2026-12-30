import { useEffect, useRef, type KeyboardEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { pagePath } from '../../book/paths'
import { useShowToday } from '../../book/useShowToday'
import { useToday } from '../../book/useToday'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { JOURNAL_YEAR } from '../../config/journal'
import { daysOfMonth, monthEnd, monthStart, parts, weekdayIndex, weekdayName } from '../../lib/dates'
import { HabitCell, MarkFill } from './trackerCells'
import { glasses, legendOf, useTrackerData } from './trackerMarks'

export function HabitTracker({ month }: { month: number }) {
  const navigate = useNavigate()
  const today = useToday()
  const { data, habits, queries } = useTrackerData(monthStart(JOURNAL_YEAR, month), monthEnd(JOURNAL_YEAR, month))
  const shown = habits.filter((h) => !h.hidden)
  const grid = useRef<HTMLDivElement>(null)

  // Arriving from a square in Year in Pixels: go straight to that day and habit.
  const wanted = useLocation().state as { date?: string; tracker?: string } | null
  const ready = queries.every((q) => q.status === 'ready')
  useEffect(() => {
    if (!ready || !wanted?.date || wanted.tracker === 'sleep') return
    const row = grid.current?.querySelector(`[data-date="${wanted.date}"]`)
    ;(row?.querySelector<HTMLElement>(`[data-habit="${wanted.tracker}"]`) ?? row?.querySelector<HTMLElement>('[data-cell]'))?.focus()
  }, [ready, wanted])

  useShowToday(grid, `[data-date="${today}"]`, ready && !wanted?.date)

  /** Arrow keys move between cells, like a finger across the page. */
  const move = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: shown.length, ArrowUp: -shown.length }[e.key]
    if (!step) return
    const cells = [...grid.current!.querySelectorAll<HTMLElement>('[data-cell]')]
    const at = cells.indexOf(e.target as HTMLElement)
    if (at < 0) return
    e.preventDefault()
    cells[at + step]?.focus()
  }

  const columns = { gridTemplateColumns: `52px repeat(${shown.length}, minmax(33px, 1fr))` }
  // Long names stand upright when the columns are too narrow for them.
  const upright = shown.length > 9 ? 'upright' : 'max-[599px]:upright'
  const has = (kind: string) => shown.find((h) => h.kind === kind)
  const lists = [has('mood'), has('health')].filter((h) => h !== undefined)
  const check = has('check')

  return (
    <>
      <PageHeader title="Habit tracker" aside={<button className="btn-quiet" onClick={() => navigate(pagePath('tracker-settings'))}>Change what I track</button>} />
      <Loadable of={queries}>
        {shown.length === 0 && <p className="text-ink-soft">Every habit is hidden. Choose some under “Change what I track”.</p>}
        <div ref={grid} data-noturn data-noswipe={shown.length > 9 || undefined} onKeyDown={move} className="flex flex-1 flex-col overflow-x-auto overflow-y-hidden">
          <div className="grid items-end pb-1 text-center" style={columns} aria-hidden="true">
            <span />{shown.map((h) => <span key={h.id} title={h.label} className={`label mx-auto line-clamp-2 leading-[1.1] !text-[13px] ${upright}`}>{h.label}</span>)}
          </div>
          {daysOfMonth(JOURNAL_YEAR, month).map((date) => (
            <div key={date} role="group" aria-label={`${weekdayName(date)} ${parts(date).day}`} data-date={date} style={columns}
              className={`tracker-row grid flex-1 ${weekdayIndex(date) === 6 ? 'mb-[5px]' : ''}`}>
              <span className="sticky left-0 z-[2] flex items-center gap-1.5 bg-ivory text-[13px] leading-none">
                <span className={`inline-flex h-[15px] w-[22px] items-center justify-center rounded-full font-medium ${date === today ? 'bg-rose' : ''}`}>{parts(date).day}</span>
                <span className="text-ink-soft">{weekdayName(date).slice(0, 2)}</span>
              </span>
              {shown.map((habit) => <HabitCell key={habit.id} date={date} habit={habit} data={data} />)}
            </div>
          ))}
        </div>
        <footer className="flex flex-col gap-y-0.5 pt-2 text-[13px] text-ink-soft">
          {lists.map((h) => (
            <p key={h.id} className="flex flex-wrap items-center gap-x-3">
              <span className="font-medium">{h.label}</span>
              {legendOf(h, data).map((m) => <span key={m.key} className="flex items-center gap-1.5"><span className="size-3 rounded-[2px]" style={{ background: m.colour }} />{m.label}</span>)}
            </p>
          ))}
          <p className="flex flex-wrap items-center gap-x-3">
            {check && <><span className="font-medium">Click again to change</span>
              {legendOf(check, data).map((m) => <span key={m.key} className="flex items-center gap-1"><span className="relative size-4"><MarkFill mark={m} /></span>{m.label}</span>)}</>}
            {has('water') && data.settings && <span>Water target {glasses(data.settings.water_target)}</span>}
          </p>
        </footer>
      </Loadable>
    </>
  )
}

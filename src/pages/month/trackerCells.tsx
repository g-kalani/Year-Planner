/** The cells of the habit tracker. HabitTracker lays them out and gives each its day. */
import { useState, type ReactNode } from 'react'
import { Popover } from '../../components/Popover'
import type { CheckState, Habit, Level } from '../../data/schema'
import { longDate, type ISODate } from '../../lib/dates'
import { anxietyShade, glasses, markOf, type Mark, type TrackerData } from './trackerMarks'
import { MOST_GLASSES, setCheck, setDay, setGlasses } from './trackerWrites'

export interface CellProps { date: ISODate; habit: Habit; data: TrackerData }

/** The colouring inside a cell or a pixel. */
export function MarkFill({ mark, small = false }: { mark: Mark; small?: boolean }) {
  if (mark.state === 'missed') {
    return (
      <span className="cell-fill flex items-center justify-center text-ink-soft">
        <svg viewBox="0 0 12 12" width={10} height={10} stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg>
      </span>
    )
  }
  if (mark.state === 'partial') return <span className="cell-fill" style={{ background: 'linear-gradient(to bottom right, var(--color-sage) 49.5%, transparent 50%)' }} />
  const text = mark.text && <span className={`relative font-medium leading-none ${small ? 'text-[11px]' : 'text-[12px]'}`}>{mark.text}</span>
  return (
    <span className="cell-fill flex items-center justify-center overflow-hidden" style={{ background: mark.share === undefined ? mark.colour : undefined, color: mark.ink }}>
      {mark.share !== undefined && <span className="absolute inset-x-0 bottom-0" style={{ height: `${mark.share * 100}%`, background: mark.colour }} />}
      {text}
    </span>
  )
}

const useCell = ({ date, habit, data }: CellProps) => {
  const mark = markOf(habit, date, data)
  return { mark, name: `${habit.label}, ${longDate(date)}: ${mark?.label ?? 'not recorded'}` }
}

function PaletteCell({ cell, children }: { cell: CellProps; children(close: () => void): ReactNode }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const { mark, name } = useCell(cell)
  const close = () => { anchor?.focus(); setAnchor(null) }
  return (
    <>
      <button className="cell" data-cell data-habit={cell.habit.id} aria-label={name} title={name} aria-haspopup="dialog" aria-expanded={anchor !== null}
        onClick={(e) => setAnchor(anchor ? null : e.currentTarget)}>{mark && <MarkFill mark={mark} />}</button>
      {anchor && <Popover anchor={anchor} label={name} onClose={() => setAnchor(null)}>{children(close)}</Popover>}
    </>
  )
}

/** Pick one from a list of named colours: mood and health. */
function LevelCell({ cell, levels, value, onPick }: { cell: CellProps; levels: Level[]; value?: string | null; onPick(id: string | null): void }) {
  return (
    <PaletteCell cell={cell}>
      {(close) => (
        <div className="flex flex-col">
          {levels.map((l) => (
            <button key={l.id} aria-pressed={l.id === value} data-first={l.id === value || undefined} onClick={() => { onPick(l.id); close() }}
              className={`flex items-center gap-3 rounded-[2px] px-2 py-1.5 text-left hover:bg-cream/70 ${l.id === value ? 'font-medium' : ''}`}>
              <span className="size-5 rounded-[3px]" style={{ background: l.colour }} />{l.label}
            </button>
          ))}
          <button className="btn-quiet px-2" disabled={!value} onClick={() => { onPick(null); close() }}>Clear</button>
        </div>
      )}
    </PaletteCell>
  )
}

export const MoodTracker = (cell: CellProps) => (
  <LevelCell cell={cell} levels={cell.data.moods} value={cell.data.day(cell.date)?.mood_id} onPick={(mood_id) => setDay(cell.date, { mood_id })} />
)
export const HealthCell = (cell: CellProps) => (
  <LevelCell cell={cell} levels={cell.data.health} value={cell.data.day(cell.date)?.health_id} onPick={(health_id) => setDay(cell.date, { health_id })} />
)

export function AnxietyCell(cell: CellProps) {
  const level = cell.data.day(cell.date)?.anxiety ?? null
  const max = Math.max(cell.data.settings?.anxiety_max ?? 5, level ?? 0)
  return (
    <PaletteCell cell={cell}>
      {(close) => (
        <div>
          <div className="flex gap-1.5">
            {Array.from({ length: max }, (_, i) => i + 1).map((n) => {
              const { colour, ink } = anxietyShade(n, max)
              return (
                <button key={n} aria-label={`Level ${n}`} aria-pressed={n === level} data-first={n === level || undefined} onClick={() => { setDay(cell.date, { anxiety: n }); close() }}
                  className={`size-8 rounded-[3px] text-[15px] font-medium ${n === level ? 'outline-2 outline-ink' : ''}`} style={{ background: colour, color: ink }}>{n}</button>
              )
            })}
          </div>
          <p className="mt-1 flex justify-between text-[13px] text-ink-soft"><span>Calm</span><span>Very anxious</span></p>
          <button className="btn-quiet" disabled={!level} onClick={() => { setDay(cell.date, { anxiety: null }); close() }}>Clear</button>
        </div>
      )}
    </PaletteCell>
  )
}

const CHECK_CYCLE: (CheckState | undefined)[] = [undefined, 'done', 'partial', 'missed']

/** Any yes-or-no habit. Each click moves on: done, partly, not done, blank. */
export function CheckCell(cell: CellProps) {
  const { date, habit, data } = cell
  const { mark, name } = useCell(cell)
  const next = () => setCheck(date, habit.id, CHECK_CYCLE[(CHECK_CYCLE.indexOf(data.check(date, habit.id)) + 1) % CHECK_CYCLE.length])
  return <button className="cell" data-cell data-habit={habit.id} aria-label={name} title={name} onClick={next}>{mark && <MarkFill mark={mark} />}</button>
}

const Glass = ({ full }: { full: boolean }) => (
  <svg viewBox="0 0 20 24" width={20} height={24} fill="none" stroke="var(--color-brown)" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {full && <path d="M4 8.200c3-1.200 5 1 12 0l-1.200 12.300H5.200z" fill="var(--color-water)" fillOpacity={0.9} stroke="none" />}
    <path d="M3.200 3l1.800 18h10l1.800-18" />
  </svg>
)

export function WaterCell(cell: CellProps) {
  const day = cell.data.day(cell.date)
  const count = day?.water_glasses ?? null
  const target = day?.water_target ?? cell.data.settings?.water_target ?? 8
  const write = (n: number | null) => setGlasses(cell.date, n, target)
  return (
    <PaletteCell cell={cell}>
      {(close) => (
        <div className="w-[228px]">
          <div className="flex flex-wrap" role="group" aria-label="Glasses">
            {Array.from({ length: Math.max(target, count ?? 0) }, (_, i) => i + 1).map((n) => (
              <button key={n} aria-label={glasses(n)} aria-pressed={n <= (count ?? 0)} className="flex h-9 w-[28px] items-center justify-center rounded-[2px] hover:bg-cream/70"
                onClick={() => write(n === count ? n - 1 : n)}><Glass full={n <= (count ?? 0)} /></button>
            ))}
          </div>
          <div className="my-2 flex items-center justify-between">
            <button className="btn-icon border border-rule" aria-label="One glass less" disabled={!count} onClick={() => write((count ?? 0) - 1)}>−</button>
            <span role="status"><span className="font-serif text-[22px] font-semibold">{count ?? 0}</span> of {glasses(target)}</span>
            <button className="btn-icon border border-rule" data-first aria-label="One glass more" disabled={count === MOST_GLASSES} onClick={() => write((count ?? 0) + 1)}>+</button>
          </div>
          <button className="btn-quiet min-h-0" disabled={count === null} onClick={() => { write(null); close() }}>Clear</button>
        </div>
      )}
    </PaletteCell>
  )
}

const CELLS: Record<Habit['kind'], (p: CellProps) => ReactNode> = { mood: MoodTracker, anxiety: AnxietyCell, health: HealthCell, water: WaterCell, check: CheckCell }
export function HabitCell(props: CellProps) {
  const Cell = CELLS[props.habit.kind]
  return <Cell {...props} />
}

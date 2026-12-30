import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useShowToday } from '../../book/useShowToday'
import { useToday } from '../../book/useToday'
import { Dialog, Field } from '../../components/Dialog'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { JOURNAL_YEAR } from '../../config/journal'
import { store, useRows } from '../../data/hooks'
import type { SleepRecord } from '../../data/schema'
import { addDays, daysOfMonth, longDate, monthEnd, monthStart, parts, weekdayIndex, weekdayName, type ISODate } from '../../lib/dates'
import { clockLabel, emptyHours, fillHours, fillSide, formatDuration, hourLabel, toggleHour, totalMinutes } from '../../lib/sleep'

const HOUR_LIST = Array.from({ length: 24 }, (_, i) => i)

/** The slept part of one hour. */
const Fill = ({ hours, hour }: { hours: number[]; hour: number }) => {
  const share = (hours[hour]! / 60) * 100
  if (!share) return null
  return <span className="absolute inset-y-px bg-dusk" style={{ width: `${share}%`, [fillSide(hours, hour) === 'end' ? 'right' : 'left']: 0 }} />
}

const saveHours = (date: ISODate, hours: number[]) =>
  store.save('sleep_records', { sleep_date: date }, { minutes_by_hour: hours, adjusted: true })

export function SleepEditor({ date, record, onClose }: { date: ISODate; record?: SleepRecord; onClose(): void }) {
  const [sleptAt, setSleptAt] = useState(record?.slept_at?.slice(0, 5) ?? '')
  const [wokeAt, setWokeAt] = useState(record?.woke_at?.slice(0, 5) ?? '')
  const hours = record?.minutes_by_hour ?? emptyHours()
  const total = totalMinutes(hours)
  const same = sleptAt !== '' && sleptAt === wokeAt

  // Both times are needed to fill the night. Until then nothing already recorded is touched.
  const change = (slept: string, woke: string) => {
    setSleptAt(slept)
    setWokeAt(woke)
    if (slept && woke && slept !== woke) {
      store.save('sleep_records', { sleep_date: date }, { slept_at: slept, woke_at: woke, minutes_by_hour: fillHours(slept, woke), adjusted: false })
    }
  }

  return (
    <Dialog title={`Woke on ${longDate(date)}`} onClose={onClose}>
      <div className="grid grid-cols-2 gap-6">
        <Field label="Fell asleep"><input className="field text-[18px]" type="time" autoFocus value={sleptAt} onChange={(e) => change(e.target.value, wokeAt)} /></Field>
        <Field label="Woke up"><input className="field text-[18px]" type="time" value={wokeAt} onChange={(e) => change(sleptAt, e.target.value)} /></Field>
      </div>
      <p className="my-4 font-serif text-[26px] font-medium" role="status">
        {same ? 'Those times are the same.' : total ? `${formatDuration(total)} asleep` : 'Not recorded'}
      </p>
      <p className="label">Tap an hour to correct it by hand</p>
      <div className="mt-1 grid grid-cols-8 gap-1 max-[420px]:grid-cols-6">
        {HOUR_LIST.map((h) => (
          <button key={h} aria-pressed={hours[h]! > 0} onClick={() => saveHours(date, toggleHour(hours, h))}
            aria-label={`${hourLabel(h)}: ${hours[h] ? `${hours[h]} minutes asleep` : 'awake'}`}
            className="relative h-10 overflow-hidden rounded-[2px] border border-rule text-[13px] font-medium hover:border-brown">
            <Fill hours={hours} hour={h} /><span className="relative">{hourLabel(h)}</span>
          </button>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-between">
        <button className="btn" onClick={onClose}>Done</button>
        <button className="btn-quiet" disabled={!record} onClick={() => { store.remove('sleep_records', { sleep_date: date }); setSleptAt(''); setWokeAt('') }}>Clear this night</button>
      </div>
    </Dialog>
  )
}

export function SleepTracker({ month }: { month: number }) {
  const today = useToday()
  const days = daysOfMonth(JOURNAL_YEAR, month)
  const records = useRows('sleep_records', [['sleep_date', 'gte', monthStart(JOURNAL_YEAR, month)], ['sleep_date', 'lte', monthEnd(JOURNAL_YEAR, month)]])
  const [editing, setEditing] = useState<ISODate | null>(null)
  const find = (date: ISODate) => records.rows.find((r) => r.sleep_date === date)
  const nights = records.rows.map((r) => totalMinutes(r.minutes_by_hour)).filter(Boolean)
  const average = nights.length ? Math.round(nights.reduce((a, b) => a + b, 0) / nights.length) : 0
  // Arriving from a square in Year in Pixels: go straight to that night.
  const grid = useRef<HTMLDivElement>(null)
  const from = useLocation().state as { date?: string; tracker?: string } | null
  // The habit tracker is on the facing page and answers for every other tracker.
  const wanted = from?.tracker === 'sleep' ? from.date : undefined
  useEffect(() => {
    if (records.status === 'ready' && wanted) grid.current?.querySelector<HTMLElement>(`[data-sleep="${wanted}"] button`)?.focus()
  }, [records.status, wanted])
  useShowToday(grid, `[data-sleep="${today}"]`, records.status === 'ready' && !wanted)
  const columns = 'grid-cols-[30px_repeat(24,1fr)_54px]'

  return (
    <>
      <PageHeader title="Sleep" note="Each row is the night you woke from. Hours on the far right are the evening before."
        aside={average > 0 && <span className="label">Average {formatDuration(average)}</span>} />
      <Loadable of={[records]}>
        <div ref={grid} className="flex flex-1 flex-col">
          <div className={`grid ${columns} pb-1 text-[12px] text-ink-soft`} aria-hidden="true">
            <span />
            {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => <span key={h} className="col-span-3 whitespace-nowrap max-[420px]:text-[11px]">{hourLabel(h).replace(' ', '\u2009')}</span>)}
            <span />
          </div>
          {days.map((date) => {
            const record = find(date)
            const hours = record?.minutes_by_hour ?? emptyHours()
            const total = totalMinutes(hours)
            const times = record?.slept_at && record.woke_at ? `, ${clockLabel(record.slept_at)} to ${clockLabel(record.woke_at)}` : ''
            const label = `${weekdayName(date)} ${longDate(date)}: ${total ? `${formatDuration(total)}${times}${record?.adjusted ? ', adjusted by hand' : ''}` : 'not recorded'}`
            return (
              <div key={date} data-sleep={date} className={`tracker-row relative grid flex-1 ${columns} ${weekdayIndex(date) === 6 ? 'mb-[5px]' : ''}`}>
                <button className={`flex items-center text-[13px] font-medium leading-none after:absolute after:inset-0 after:z-[1] min-[960px]:after:hidden`} aria-label={`${label}. Edit`} title={label} onClick={() => setEditing(date)}>
                  <span className={`inline-flex h-[15px] w-[22px] items-center justify-center rounded-full ${date === today ? 'bg-rose' : ''}`}>{parts(date).day}</span>
                </button>
                {HOUR_LIST.map((h) => (
                  // Pointer shortcut only. Keyboards and touch use the editor, which has the same hours.
                  <span key={h} data-hour={h} data-minutes={hours[h]} aria-hidden="true" title={`${hourLabel(h)}, ${h >= 18 ? longDate(addDays(date, -1)) : longDate(date)}`}
                    onClick={() => saveHours(date, toggleHour(hours, h))}
                    className={`relative cursor-pointer border-b border-l border-rule transition-colors hover:bg-cream ${h % 6 === 0 ? 'border-l-taupe' : ''} ${h === 23 ? 'border-r' : ''}`}><Fill hours={hours} hour={h} /></span>
                ))}
                <button tabIndex={-1} aria-hidden="true" className="flex items-center justify-end whitespace-nowrap text-[13px] font-medium leading-none" onClick={() => setEditing(date)}>
                  {total ? formatDuration(total) : <span className="text-ink-soft/60">–</span>}
                </button>
              </div>
            )
          })}
        </div>
        <p className="pt-2 text-[13px] text-ink-soft">Choose a date to enter times.<span className="max-[959px]:hidden"> Click an hour to change it.</span></p>
      </Loadable>
      {editing && <SleepEditor key={editing} date={editing} record={find(editing)} onClose={() => setEditing(null)} />}
    </>
  )
}

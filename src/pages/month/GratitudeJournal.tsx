import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/Icon'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { WritingArea } from '../../components/Text'
import { notify } from '../../components/Toast'
import { JOURNAL_YEAR } from '../../config/journal'
import { store, useRows } from '../../data/hooks'
import type { Gratitude, Marker } from '../../data/schema'
import { monthEnd, monthStart, today } from '../../lib/dates'

/** Optional stickers. The names say what each is for. */
const MARKERS: Record<Marker, string> = { sun: 'Joy', leaf: 'Calm', heart: 'Love', star: 'Proud' }

const MarkerPicker = ({ value, onChange, named = false }: { value: Marker | null; onChange(m: Marker | null): void; named?: boolean }) => (
  <span className="flex" role="group" aria-label="Sticker, optional">
    {(Object.keys(MARKERS) as Marker[]).map((m) => (
      <button key={m} type="button" aria-label={MARKERS[m]} title={MARKERS[m]} aria-pressed={value === m} onClick={() => onChange(value === m ? null : m)}
        className={`btn-icon ${named ? '!w-auto gap-1 px-1.5 text-[14px]' : 'size-7'} ${value === m ? 'bg-rose/70 text-ink' : ''}`}><Icon name={m} size={16} />{named && MARKERS[m]}</button>
    ))}
  </span>
)

export function GratitudeJournal({ month }: { month: number }) {
  const [first, last] = [monthStart(JOURNAL_YEAR, month), monthEnd(JOURNAL_YEAR, month)]
  const now = today()
  const entries = useRows('gratitude_entries', [['entry_date', 'gte', first], ['entry_date', 'lte', last]])
  const [draft, setDraft] = useState({ body: '', date: now < first ? first : now > last ? last : now, marker: null as Marker | null })
  const latest = useRef(draft)
  latest.current = draft

  const add = () => {
    const { body, date, marker } = latest.current
    if (!body.trim() || !date) return
    latest.current = { ...latest.current, body: '' }
    store.create('gratitude_entries', { id: crypto.randomUUID(), entry_date: date, body: body.trim(), marker })
    setDraft((d) => ({ ...d, body: '', marker: null }))
  }
  // A half-written entry is kept if the page turns or closes.
  useEffect(() => {
    const release = store.keepDraft(add)
    return () => { release(); add() }
  }, [])

  const rows = [...entries.rows].sort((a, b) => b.entry_date.localeCompare(a.entry_date) || (b.created_at ?? '').localeCompare(a.created_at ?? ''))
  const save = (e: Gratitude, patch: Partial<Gratitude>, typing = false) => store.save('gratitude_entries', { id: e.id }, patch, { typing })
  const remove = (e: Gratitude) => {
    store.remove('gratitude_entries', { id: e.id })
    if (e.body.trim()) notify('Removed an entry', () => store.create('gratitude_entries', e))
  }

  return (
    <>
      <PageHeader title="Gratitude" />
      <Loadable of={[entries]}>
        <form className="mb-5 border-b border-rule pb-3" onSubmit={(e) => { e.preventDefault(); add() }}>
          <WritingArea ruled lines={3} label="New gratitude entry" placeholder="Today I am grateful for…" value={draft.body} onChange={(body) => setDraft({ ...draft, body })} />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <input type="date" aria-label="Date of the entry" className="bg-transparent text-[15px]" required min={first} max={last} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
            <MarkerPicker named value={draft.marker} onChange={(marker) => setDraft({ ...draft, marker })} />
            <button className="btn" disabled={!draft.body.trim()}>Keep this</button>
          </div>
        </form>
        <ul className="flex flex-col gap-4">
          {rows.map((e) => (
            <li key={e.id} className="row">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-ink-soft">
                  <input type="date" aria-label="Date" className="label bg-transparent" min={first} max={last} value={e.entry_date}
                    onChange={(x) => { if (x.target.value >= first && x.target.value <= last) save(e, { entry_date: x.target.value }) }} />
                  {e.marker && <span className="flex items-center gap-1 text-[14px]"><Icon name={e.marker} size={16} />{MARKERS[e.marker]}</span>}
                </span>
                <span className="row-tools flex items-center">
                  <MarkerPicker value={e.marker} onChange={(marker) => save(e, { marker })} />
                  <button className="btn-icon" aria-label="Remove entry" onClick={() => remove(e)}><Icon name="close" size={14} /></button>
                </span>
              </div>
              <WritingArea label="Gratitude entry" value={e.body} onChange={(body) => save(e, { body }, true)} onBlur={() => { if (!e.body.trim()) remove(e) }} />
            </li>
          ))}
        </ul>
      </Loadable>
    </>
  )
}

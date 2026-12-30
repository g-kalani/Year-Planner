import { useEffect, useState } from 'react'
import { AddLine, Checkbox } from '../../components/CheckList'
import { Field } from '../../components/Dialog'
import { Icon } from '../../components/Icon'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { TextLine } from '../../components/Text'
import { SECTIONS } from '../../config/sections'
import { byPosition, nextPosition, store, useRows } from '../../data/hooks'
import { useSections } from '../../data/useSections'
import type { Level } from '../../data/schema'
import { anxietyShade } from '../month/trackerMarks'

type Ordered = 'habits' | 'mood_levels' | 'health_levels'
function MoveButtons({ table, rows, at, name }: { table: Ordered; rows: { id: string; position: number }[]; at: number; name: string }) {
  const swap = (other: number) => {
    const [x, y] = [rows[at]!, rows[other]!]
    store.save(table, { id: x.id }, { position: y.position })
    store.save(table, { id: y.id }, { position: x.position })
  }
  return (
    <>
      <button className="btn-icon" aria-label={`Move ${name} up`} disabled={at === 0} onClick={() => swap(at - 1)}><Icon name="up" size={15} /></button>
      <button className="btn-icon" aria-label={`Move ${name} down`} disabled={at === rows.length - 1} onClick={() => swap(at + 1)}><Icon name="down" size={15} /></button>
    </>
  )
}

const usedOn = (n: number) => `Used on ${n} ${n === 1 ? 'day' : 'days'}, so it cannot be removed`

/** Named colours for mood or health. */
function LevelList({ table, title, noun, levels, used }: { table: 'mood_levels' | 'health_levels'; title: string; noun: string; levels: Level[]; used(id: string): number }) {
  return (
    <section>
      <h2 className="heading mb-1">{title}</h2>
      <ul>
        {levels.map((l, i) => (
          <li key={l.id} className="flex items-center gap-2 border-b border-rule py-1">
            <input type="color" className="size-7 shrink-0 cursor-pointer border-0 bg-transparent p-0" aria-label={`Colour of ${l.label}`} value={l.colour.toLowerCase()}
              onChange={(e) => store.save(table, { id: l.id }, { colour: e.target.value }, { typing: true })} />
            <TextLine label={`${title} name`} value={l.label} maxLength={24} onChange={(label) => store.save(table, { id: l.id }, { label }, { typing: true })} />
            <span className="flex shrink-0">
              <MoveButtons table={table} rows={levels} at={i} name={l.label} />
              <button className="btn-icon" aria-label={`Remove ${l.label}`} disabled={used(l.id) > 0 || levels.length < 2} title={used(l.id) ? usedOn(used(l.id)) : undefined}
                onClick={() => store.remove(table, { id: l.id })}><Icon name="close" size={14} /></button>
            </span>
          </li>
        ))}
      </ul>
      <AddLine label={`Add a ${noun}`} className="py-1.5"
        onAdd={(label) => store.create(table, { id: crypto.randomUUID(), label: label.slice(0, 24), colour: '#EBB0A0', position: nextPosition(levels) })} />
    </section>
  )
}

/** Keeps what is typed, and saves it only while it is a sensible amount. */
function WaterTarget({ value, onSave }: { value: number; onSave(v: number): void }) {
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  const sensible = (t: string) => t !== '' && Number.isInteger(Number(t)) && Number(t) >= 1 && Number(t) <= 40
  return (
    <Field label="Daily target">
      <span className="flex items-baseline gap-2">
        <input className="field !w-16" type="number" min={1} max={40} value={text} aria-invalid={!sensible(text)}
          onChange={(e) => { setText(e.target.value); if (sensible(e.target.value)) onSave(Number(e.target.value)) }} />glasses
      </span>
      {!sensible(text) && <span className="text-[14px] text-alert">Between 1 and 40 glasses</span>}
    </Field>
  )
}

function PageSections() {
  const { isHidden, setHidden } = useSections()
  return (
    <section className="mb-7">
      <h2 className="heading">What the pages ask</h2>
      <p className="mb-2 text-[14px] text-ink-soft">Untick what you never fill in. Anything already written stays where it is.</p>
      <div className="grid gap-x-8 gap-y-4 min-[600px]:grid-cols-2">
        {SECTIONS.map(({ title, items }) => (
          <div key={title} role="group" aria-label={title}>
            <h3 className="label">{title}</h3>
            <ul>
              {Object.entries(items).map(([id, name]) => (
                <li key={id} className="flex items-center gap-2.5 py-1"><Checkbox checked={!isHidden(id)} label={`Show ${name}`} onChange={(on) => setHidden(id, !on)} />{name}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

export function TrackerSettings() {
  const settings = useRows('settings')
  const moods = useRows('mood_levels')
  const health = useRows('health_levels')
  const habits = useRows('habits')
  const days = useRows('day_entries')
  const checks = useRows('habit_entries')
  const s = settings.rows[0]
  const list = [...habits.rows].sort(byPosition)
  const set = (patch: object) => store.save('settings', { user_id: s!.user_id }, patch, { typing: true })
  return (
    <>
      <PageHeader title="Settings" />
      <Loadable of={[settings, moods, health, habits, days, checks]}>
        <section className="mb-7">
          <h2 className="heading">What I track</h2>
          <p className="text-[14px] text-ink-soft">Tick what should appear in the habit tracker and Year in Pixels. Hiding a habit keeps its entries.</p>
          <ul>
            {list.map((h, i) => {
              const used = checks.rows.filter((c) => c.habit_id === h.id).length
              return (
                <li key={h.id} className="flex items-center gap-2.5 border-b border-rule py-1">
                  <Checkbox checked={!h.hidden} label={`Show ${h.label}`} onChange={(on) => store.save('habits', { id: h.id }, { hidden: !on })} />
                  <TextLine label="Habit name" value={h.label} maxLength={30} className={h.hidden ? 'text-ink-soft' : ''}
                    onChange={(label) => store.save('habits', { id: h.id }, { label }, { typing: true })}
                    onBlur={() => { if (!h.label.trim()) store.save('habits', { id: h.id }, { label: 'Habit' }) }} />
                  <span className="flex shrink-0">
                    <MoveButtons table="habits" rows={list} at={i} name={h.label} />
                    {h.kind === 'check'
                      ? <button className="btn-icon" aria-label={`Remove ${h.label}`} disabled={used > 0} title={used ? `${usedOn(used)}. Untick it to hide it.` : undefined}
                          onClick={() => store.remove('habits', { id: h.id })}><Icon name="close" size={14} /></button>
                      : <span className="btn-icon invisible" aria-hidden="true" />}
                  </span>
                </li>
              )
            })}
          </ul>
          <AddLine label="Add a habit" className="py-1.5"
            onAdd={(label) => store.create('habits', { id: crypto.randomUUID(), label: label.slice(0, 30), kind: 'check', position: nextPosition(list), hidden: false })} />
        </section>
        <div className="mb-7 grid gap-x-8 gap-y-7 min-[600px]:grid-cols-2">
          <LevelList table="mood_levels" title="Mood" noun="mood" levels={[...moods.rows].sort(byPosition)} used={(id) => days.rows.filter((e) => e.mood_id === id).length} />
          <LevelList table="health_levels" title="Health" noun="health state" levels={[...health.rows].sort(byPosition)} used={(id) => days.rows.filter((e) => e.health_id === id).length} />
          {s && (
            <>
              <section>
                <h2 className="heading mb-1">Anxiety</h2>
                <label className="flex items-center gap-3">Levels
                  <select className="border-b border-taupe bg-transparent py-1" value={s.anxiety_max} onChange={(e) => set({ anxiety_max: Number(e.target.value) })}>
                    {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>1 to {n}</option>)}
                  </select>
                </label>
                <span className="mt-2 flex gap-0.5" aria-hidden="true">{Array.from({ length: s.anxiety_max }, (_, i) => <span key={i} className="size-5 rounded-[3px]" style={{ background: anxietyShade(i + 1, s.anxiety_max).colour }} />)}</span>
              </section>
              <section>
                <h2 className="heading mb-1">Water</h2>
                <WaterTarget value={s.water_target} onSave={(water_target) => set({ water_target })} />
                <p className="mt-2 text-[14px] text-ink-soft">A new target applies to days you have not filled in yet.</p>
              </section>
            </>
          )}
        </div>
        <PageSections />
        <p className="text-[14px] text-ink-soft">Sleep has its own page in each month, and joins Year in Pixels by itself.</p>
      </Loadable>
    </>
  )
}

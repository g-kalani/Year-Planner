import { useState } from 'react'
import { useToday } from '../../book/useToday'
import { ConfirmButton } from '../../components/Dialog'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { TextLine } from '../../components/Text'
import { store, useRows } from '../../data/hooks'
import type { TaskRepeat } from '../../data/schema'
import { FIRST_DAY, LAST_DAY } from '../../data/tasks'
import { DAY_NAMES, longDate } from '../../lib/dates'
import { describeRepeat } from '../../lib/repeats'

/** Saves a name only while there is one, because a task cannot be nameless. */
function RepeatName({ repeat }: { repeat: TaskRepeat }) {
  const [draft, setDraft] = useState<string | null>(null)
  return <TextLine label="Repeating task" value={draft ?? repeat.title} maxLength={200} onBlur={() => setDraft(null)}
    onChange={(title) => { setDraft(title); if (title.trim()) store.save('task_repeats', { id: repeat.id }, { title }, { typing: true }) }} />
}

function NewRepeat({ first }: { first: string }) {
  const empty = { title: '', monthly: false, weekdays: [] as number[], month_day: 1 }
  const [draft, setDraft] = useState(empty)
  const set = (patch: Partial<typeof draft>) => setDraft({ ...draft, ...patch })
  const ready = draft.title.trim() && (draft.monthly || draft.weekdays.length)
  const toggle = (day: number) => set({ weekdays: draft.weekdays.includes(day) ? draft.weekdays.filter((d) => d !== day) : [...draft.weekdays, day].sort((a, b) => a - b) })
  return (
    <form className="mb-6 border-b border-rule pb-4" onSubmit={(e) => {
      e.preventDefault()
      if (!ready) return
      store.create('task_repeats', { id: crypto.randomUUID(), title: draft.title.trim(), weekdays: draft.monthly ? [] : draft.weekdays, month_day: draft.monthly ? draft.month_day : null, starts_on: first, ends_on: null })
      setDraft(empty)
    }}>
      <input className="field" aria-label="New repeating task" placeholder="Water the plants" maxLength={200} value={draft.title} onChange={(e) => set({ title: e.target.value })} />
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <select aria-label="How often" className="border-b border-taupe bg-transparent py-1" value={draft.monthly ? 'month' : 'week'} onChange={(e) => set({ monthly: e.target.value === 'month' })}>
          <option value="week">Every week</option>
          <option value="month">Every month</option>
        </select>
        {draft.monthly ? (
          <label className="flex items-center gap-2">on day
            <select className="border-b border-taupe bg-transparent py-1" value={draft.month_day} onChange={(e) => set({ month_day: Number(e.target.value) })}>
              {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i === 30 ? 'last' : i + 1}</option>)}
            </select>
          </label>
        ) : (
          <span role="group" aria-label="Days" className="flex flex-wrap gap-1">
            {DAY_NAMES.map((name, day) => {
              const on = draft.weekdays.includes(day)
              return <button key={name} type="button" aria-label={name} aria-pressed={on} onClick={() => toggle(day)}
                className={`min-h-8 min-w-9 rounded-[3px] border px-1 text-[14px] [@media(pointer:coarse)]:min-h-10 ${on ? 'border-ink bg-rose/70 font-medium' : 'border-rule hover:border-brown'}`}>{name.slice(0, 2)}</button>
            })}
          </span>
        )}
        <button className="btn" disabled={!ready}>Add</button>
      </div>
    </form>
  )
}

export function RepeatingTasks() {
  const today = useToday()
  const first = today < FIRST_DAY ? FIRST_DAY : today > LAST_DAY ? LAST_DAY : today
  const repeats = useRows('task_repeats')
  const ended = (r: TaskRepeat) => r.ends_on !== null && r.ends_on < today
  const rows = [...repeats.rows].sort((a, b) => Number(ended(a)) - Number(ended(b)) || a.title.localeCompare(b.title))
  return (
    <>
      <PageHeader title="Repeating tasks" note="They appear by themselves on the days you choose, from today on." />
      <Loadable of={[repeats]}>
        <NewRepeat first={first} />
        {rows.length === 0 && <p className="text-ink-soft">Nothing repeats yet.</p>}
        <ul>
          {rows.map((r) => (
            <li key={r.id} className="border-b border-rule py-2">
              <RepeatName repeat={r} />
              <div className="flex flex-wrap items-center justify-between gap-x-4">
                <span className="label">{describeRepeat(r)}{r.ends_on && `, until ${longDate(r.ends_on)}`}</span>
                {r.ends_on === null
                  ? <button className="btn-quiet" aria-label={`Stop ${r.title}`} onClick={() => store.save('task_repeats', { id: r.id }, { ends_on: first })}>Stop after today</button>
                  : (
                    <span className="flex flex-wrap items-center gap-x-4">
                      {!ended(r) && <button className="btn-quiet" onClick={() => store.save('task_repeats', { id: r.id }, { ends_on: null })}>Keep going</button>}
                      <ConfirmButton label="Delete" question="Delete it? Days you ticked stay." onConfirm={() => store.remove('task_repeats', { id: r.id })} />
                    </span>
                  )}
              </div>
            </li>
          ))}
        </ul>
      </Loadable>
    </>
  )
}

import { useState } from 'react'
import { ConfirmButton, Dialog, Field } from '../../components/Dialog'
import { JOURNAL_YEAR } from '../../config/journal'
import { store } from '../../data/hooks'
import type { EventKind, JournalEvent } from '../../data/schema'
import type { ISODate } from '../../lib/dates'

export const EVENT_KINDS: Record<EventKind, string> = {
  birthday: 'Birthday', anniversary: 'Anniversary', holiday: 'Holiday', milestone: 'Milestone', custom: 'Other',
}

export function EventDialog({ event, date, onClose }: { event?: JournalEvent; date: ISODate; onClose(): void }) {
  const [start] = useState({ title: event?.title ?? '', event_date: event?.event_date ?? date, kind: event?.kind ?? ('custom' as EventKind), notes: event?.notes ?? '' })
  const [draft, setDraft] = useState(start)
  const set = (patch: Partial<typeof draft>) => setDraft({ ...draft, ...patch })
  return (
    <Dialog title={event ? 'Edit date' : 'Add a date'} onClose={onClose} dirty={JSON.stringify(draft) !== JSON.stringify(start)}>
      <form className="flex flex-col gap-4" onSubmit={(e) => {
        e.preventDefault()
        const row = { ...draft, title: draft.title.trim() }
        if (!row.title) return
        if (event) store.save('events', { id: event.id }, row)
        else store.create('events', { id: crypto.randomUUID(), ...row })
        onClose()
      }}>
        <Field label="What"><input className="field" required autoFocus maxLength={200} value={draft.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-6">
          <Field label="Date"><input className="field" type="date" required min={`${JOURNAL_YEAR}-01-01`} max={`${JOURNAL_YEAR}-12-31`} value={draft.event_date} onChange={(e) => set({ event_date: e.target.value })} /></Field>
          <Field label="Kind">
            <select className="field" value={draft.kind} onChange={(e) => set({ kind: e.target.value as EventKind })}>
              {Object.entries(EVENT_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Notes"><textarea className="field auto-grow" rows={2} value={draft.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button className="btn">{event ? 'Save changes' : 'Add date'}</button>
          {event && <ConfirmButton label="Delete" question="Delete this date?" onConfirm={() => { store.remove('events', { id: event.id }); onClose() }} />}
        </div>
      </form>
    </Dialog>
  )
}

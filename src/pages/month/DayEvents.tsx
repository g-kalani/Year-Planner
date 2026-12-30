import { useState } from 'react'
import type { JournalEvent } from '../../data/schema'
import type { ISODate } from '../../lib/dates'
import { EVENT_KINDS, EventDialog } from './EventDialog'

/** The important dates of one day, where the day is planned. */
export function DayEvents({ date, events, className = 'mb-1' }: { date: ISODate; events: JournalEvent[]; className?: string }) {
  const [open, setOpen] = useState<JournalEvent | null>(null)
  const own = events.filter((e) => e.event_date === date).sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? ''))
  if (!own.length) return null
  return (
    <>
      <ul className={`flex flex-wrap gap-x-5 ${className}`} aria-label="Important dates">
        {own.map((e) => (
          <li key={e.id} className="min-w-0">
            <button className="flex max-w-full items-baseline gap-2 border-l-2 border-sage pl-2 text-left hover:bg-cream/50" onClick={() => setOpen(e)}>
              <span className="min-w-0 break-words font-medium">{e.title}</span>{e.kind !== 'custom' && <span className="label shrink-0">{EVENT_KINDS[e.kind]}</span>}
            </button>
          </li>
        ))}
      </ul>
      {open && <EventDialog event={open} date={date} onClose={() => setOpen(null)} />}
    </>
  )
}

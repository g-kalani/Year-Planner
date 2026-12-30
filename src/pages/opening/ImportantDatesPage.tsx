import { useState } from 'react'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { JOURNAL_YEAR } from '../../config/journal'
import { useRows } from '../../data/hooks'
import type { JournalEvent } from '../../data/schema'
import { clampToYear, monthName, parts, today } from '../../lib/dates'
import { EVENT_KINDS, EventDialog } from '../month/EventDialog'

export function ImportantDatesPage() {
  const events = useRows('events')
  const [open, setOpen] = useState<JournalEvent | 'new' | null>(null)
  const sorted = [...events.rows].sort((a, b) => a.event_date.localeCompare(b.event_date) || a.title.localeCompare(b.title))
  const months = [...new Set(sorted.map((e) => parts(e.event_date).month))]
  return (
    <>
      <PageHeader title="Important dates" aside={<button className="btn-quiet" onClick={() => setOpen('new')}>Add a date</button>} />
      <Loadable of={[events]}>
        {months.length === 0 && <p className="text-ink-soft">Birthdays, anniversaries, holidays and milestones. They also appear in the monthly calendar.</p>}
        <div className="flex flex-col gap-4">
          {months.map((m) => (
            <section key={m}>
              <h2 className="heading border-b border-rule pb-1">{monthName(m)}</h2>
              <ul>
                {sorted.filter((e) => parts(e.event_date).month === m).map((e) => (
                  <li key={e.id}>
                    <button className="grid w-full grid-cols-[32px_1fr_auto] items-baseline gap-2 py-1.5 text-left hover:bg-cream/50" onClick={() => setOpen(e)}>
                      <span className="font-serif text-[20px] font-semibold leading-none">{parts(e.event_date).day}</span>
                      <span className="min-w-0 break-words">{e.title}{e.notes && <span className="block text-[15px] text-ink-soft">{e.notes}</span>}</span>
                      <span className="label">{EVENT_KINDS[e.kind]}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Loadable>
      {open && <EventDialog event={open === 'new' ? undefined : open} date={clampToYear(today(), JOURNAL_YEAR)} onClose={() => setOpen(null)} />}
    </>
  )
}

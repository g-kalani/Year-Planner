import type { ReactNode } from 'react'
import { TitleDoodle } from './Doodles'

export function PageHeader({ title, note, aside }: { title: ReactNode; note?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="mb-4 shrink-0 border-b border-rule pb-3">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div className="flex items-center gap-2.5"><h1 className="title">{title}</h1><TitleDoodle /></div>
        {aside}
      </div>
      {note && <p className="mt-1 text-[15px] text-ink-soft">{note}</p>}
    </header>
  )
}

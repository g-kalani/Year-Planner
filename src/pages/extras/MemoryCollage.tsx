import { useState } from 'react'
import { useBookSize } from '../../book/useBookSize'
import { CollagePage } from '../../components/Collage'
import { Icon } from '../../components/Icon'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { StoredImage } from '../../components/StoredImage'
import { JOURNAL_YEAR } from '../../config/journal'
import { store, useShared } from '../../data/hooks'
import { longDate, monthName, parts, shortDate } from '../../lib/dates'
import { AddMemoryDialog, MemoryDialog } from './MemoryDialogs'
import { useMemories } from './memoryData'

/** The scrapbook spread of one month. */
export function MemoryCollage({ month, side }: { month: number; side: 0 | 1 }) {
  const { list, queries } = useMemories()
  const [adding, setAdding] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const own = list.filter((m) => parts(m.memory_date).month === month)
  const items = own.flatMap((m) => m.photos.map((p) => ({ ...p, caption: m.caption || m.title, alt: m.title || m.caption || `photograph from ${longDate(m.memory_date)}` })))
  return (
    <Loadable of={queries}>
      <CollagePage name={`scrapbook-${month}`} side={side} title={`${monthName(month)} scrapbook`} items={items}
        empty="No photographs yet. The first one starts the page."
        add={<button className="btn-quiet" onClick={() => setAdding(true)}>Add a little memory</button>}
        onChange={(id, patch) => store.save('memory_photos', { id }, patch)} onOpen={setOpen} />
      {adding && <AddMemoryDialog month={month} onClose={() => setAdding(false)} />}
      {open && <MemoryDialog photoId={open} memories={own} onGo={setOpen} onClose={() => setOpen(null)} />}
    </Loadable>
  )
}

const PER_PAGE = 4

/** Every memory of the year in order of date, over two facing pages. */
export function MemoriesCollection({ side }: { side: 0 | 1 }) {
  const { list, queries } = useMemories()
  const [adding, setAdding] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const single = useBookSize().mode === 'single'
  const [wanted, setView] = useShared('memories/view', 0)
  const views = Math.max(1, Math.ceil(list.length / (PER_PAGE * 2)))
  const view = Math.min(wanted, views - 1)
  const first = (view * 2 + side) * PER_PAGE
  const shown = list.slice(first, first + PER_PAGE)
  const months = [...new Set(list.map((m) => parts(m.memory_date).month))]
  return (
    <>
      <PageHeader title={side === 0 ? `Memories of ${JOURNAL_YEAR}` : <span className="text-ink-soft">{list.length === 1 ? '1 memory' : `${list.length} memories`}</span>}
        aside={(side === 0 || single) && <button className="btn-quiet" onClick={() => setAdding(true)}>Add a little memory</button>} />
      <Loadable of={queries}>
        {side === 0 && months.length > 0 && (
          <nav aria-label="Months with memories" className="-mt-2 mb-3 flex flex-wrap gap-x-4">
            {months.map((m) => <button key={m} className="btn-quiet" onClick={() => setView(Math.floor(list.findIndex((x) => parts(x.memory_date).month === m) / (PER_PAGE * 2)))}>{monthName(m)}</button>)}
          </nav>
        )}
        {list.length === 0 && side === 0 && <p className="text-ink-soft">Photographs you add during the year gather here, in order of date.</p>}
        <ul className="grid flex-1 grid-cols-2 content-start gap-x-7 gap-y-6">
          {shown.map((m, i) => (
            <li key={m.id}>
              <button className="block w-full text-left" onClick={() => m.photos[0] && setOpen(m.photos[0].id)}>
                <span className="relative block bg-paper p-2 shadow-[1px_5px_14px_-6px_rgb(74_59_51/.6)]" style={{ rotate: `${[-1.4, 1, 0.8, -1.1][(i + side) % 4]}deg` }}>
                  {m.photos[0] && <StoredImage path={m.photos[0].path} alt="" className="aspect-[4/3] w-full object-cover" />}
                  {m.photos.length > 1 && <span className="absolute bottom-3 right-3 bg-paper px-1.5 text-[13px]">{m.photos.length} photographs</span>}
                </span>
                <span className="label mt-2 block">{shortDate(m.memory_date)}</span>
                <span className="heading block break-words">{m.title || m.caption}</span>
                {m.title && m.caption && <span className="line-clamp-2 text-[15px] text-ink-soft">{m.caption}</span>}
              </button>
            </li>
          ))}
        </ul>
        {views > 1 && (
          <footer className="mt-3 flex items-center justify-end">
            <button className="btn-icon" aria-label="Earlier memories" disabled={view === 0} onClick={() => setView(view - 1)}><Icon name="left" /></button>
            <span className="label">{view + 1} of {views}</span>
            <button className="btn-icon" aria-label="Later memories" disabled={view === views - 1} onClick={() => setView(view + 1)}><Icon name="right" /></button>
          </footer>
        )}
      </Loadable>
      {adding && <AddMemoryDialog onClose={() => setAdding(false)} />}
      {open && <MemoryDialog photoId={open} memories={list} onGo={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}

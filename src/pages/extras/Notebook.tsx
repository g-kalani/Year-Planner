import { useNavigate } from 'react-router-dom'
import { pagePath } from '../../book/paths'
import { useBookSize } from '../../book/useBookSize'
import { ConfirmButton } from '../../components/Dialog'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { TextLine, WritingArea } from '../../components/Text'
import { store, useRows, useShared } from '../../data/hooks'
import type { NoteKind } from '../../data/schema'
import { calendarDay, longDate } from '../../lib/dates'

/** Local calendar day of a timestamp. */
const dayOf = (stamp?: string) => longDate(calendarDay(stamp ? new Date(stamp) : new Date()))

/** A list of notes on the left, the open note on the right. Brain Dump and Notes are two of these. */
function useNotebook(kind: NoteKind) {
  const query = useRows('notes', [['kind', 'eq', kind]])
  const [openId, setOpen] = useShared<string | null>(`notebook/${kind}`, null)
  const notes = [...query.rows].sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
  const add = () => {
    const id = crypto.randomUUID()
    store.create('notes', { id, kind, title: '', body: '' })
    setOpen(id)
  }
  return { query, notes, open: notes.find((n) => n.id === openId) ?? notes[0], setOpen, add }
}

export function NotebookList({ kind, title, invitation, writingSlug }: { kind: NoteKind; title: string; invitation: string; writingSlug: string }) {
  const { query, notes, open, setOpen, add } = useNotebook(kind)
  const single = useBookSize().mode === 'single'
  const navigate = useNavigate()
  const show = () => { if (single) navigate(pagePath(writingSlug)) }
  return (
    <>
      <PageHeader title={title} aside={<button className="btn-quiet" onClick={() => { add(); show() }}>New note</button>} />
      <Loadable of={[query]}>
        {notes.length === 0 && <p className="text-ink-soft">{invitation}</p>}
        <ul>
          {notes.map((n) => (
            <li key={n.id} className="border-b border-rule">
              <button aria-current={!single && n.id === open?.id || undefined} onClick={() => { setOpen(n.id); show() }}
                className={`block w-full px-2 py-2.5 text-left transition-colors hover:bg-cream/50 ${!single && n.id === open?.id ? 'bg-cream/70' : ''}`}>
                <span className="flex items-baseline justify-between gap-4"><span className="heading truncate">{n.title || 'Untitled'}</span><span className="label shrink-0">{dayOf(n.created_at)}</span></span>
                <span className="block truncate text-[15px] text-ink-soft">{n.body || 'Nothing written yet'}</span>
              </button>
            </li>
          ))}
        </ul>
      </Loadable>
    </>
  )
}

export function NotebookPage({ kind }: { kind: NoteKind }) {
  const { query, open, setOpen, add } = useNotebook(kind)
  return (
    <Loadable of={[query]}>
      {open ? (
        <>
          <header className="mb-3 border-b border-rule pb-2">
            <TextLine label="Note title" className="title" placeholder="Untitled" value={open.title} onChange={(title) => store.save('notes', { id: open.id }, { title }, { typing: true })} />
            <p className="label">{dayOf(open.created_at)}</p>
          </header>
          <WritingArea key={open.id} ruled lines={16} label="Note" className="flex-1" placeholder="Write anything" value={open.body} onChange={(body) => store.save('notes', { id: open.id }, { body }, { typing: true })} />
          <div className="pt-2"><ConfirmButton key={open.id} label="Delete this note" question="Delete this note?" onConfirm={() => { store.remove('notes', { id: open.id }); setOpen(null) }} /></div>
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center"><button className="btn-quiet font-serif text-[22px]" onClick={add}>Begin a note</button></div>
      )}
    </Loadable>
  )
}

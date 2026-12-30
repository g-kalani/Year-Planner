import { useState } from 'react'
import { ConfirmButton, Dialog, Field } from '../../components/Dialog'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { PhotoUploader } from '../../components/PhotoUploader'
import { RatingInput, Stars } from '../../components/RatingInput'
import { StoredImage } from '../../components/StoredImage'
import { JOURNAL_YEAR } from '../../config/journal'
import { store, useRows } from '../../data/hooks'
import type { Book, Show } from '../../data/schema'
import { monthStart, shortDate } from '../../lib/dates'
import { removeFiles } from '../../lib/images'

/** Cover or poster inside an entry form. Files that end up unused are removed when the form closes. */
function usePicture(saved: string | null) {
  const [path, setPath] = useState(saved)
  const [uploaded, setUploaded] = useState<string[]>([])
  return {
    path, setPath,
    add: (p: string) => { setPath(p); setUploaded((u) => [...u, p]) },
    /** Call with the path that was kept. */
    tidy: (kept: string | null) => {
      const unused = [...uploaded, saved].filter((p) => p !== kept)
      // Only once the entry itself is saved, so it never points at a missing file.
      void store.flush().then(() => removeFiles(unused), () => undefined)
    },
  }
}
type Picture = ReturnType<typeof usePicture>

const PictureField = ({ picture, name, onBusy }: { picture: Picture; name: string; onBusy(b: boolean): void }) => (
  <div>
    {picture.path && (
      <div className="mb-2">
        <StoredImage path={picture.path} alt={name} className="aspect-[2/3] w-full object-cover" />
        <button type="button" className="btn-quiet" onClick={() => picture.setPath(null)}>Remove {name}</button>
      </div>
    )}
    <PhotoUploader area="covers" label={picture.path ? `Replace ${name}` : `Add a ${name}`} onUploaded={(p) => picture.add(p[0]!.path)} onBusy={onBusy} />
  </div>
)

/** A typeset stand-in when there is no picture. */
const Typeset = ({ title, by }: { title: string; by?: string }) => (
  <span className="flex aspect-[2/3] w-full flex-col items-center justify-center overflow-hidden bg-cream p-3 text-center">
    <span className="flex h-full w-full flex-col items-center justify-center gap-2 border border-taupe/70 p-2">
      <span className="line-clamp-5 font-serif text-[18px] font-semibold leading-tight">{title}</span>
      {by && <span className="line-clamp-2 text-[13px] text-ink-soft">{by}</span>}
    </span>
  </span>
)

function BookDialog({ month, book, onClose }: { month: number; book?: Book; onClose(): void }) {
  const [start] = useState({ title: book?.title ?? '', author: book?.author ?? '', started_on: book?.started_on ?? '', finished_on: book?.finished_on ?? '', rating: book?.rating ?? null, review: book?.review ?? '' })
  const [draft, setDraft] = useState(start)
  const [busy, setBusy] = useState(false)
  const picture = usePicture(book?.cover_path ?? null)
  const set = (p: Partial<typeof draft>) => setDraft({ ...draft, ...p })
  const backwards = Boolean(draft.started_on && draft.finished_on && draft.finished_on < draft.started_on)
  const close = () => { picture.tidy(book?.cover_path ?? null); onClose() }
  return (
    <Dialog title={book ? 'Edit book' : 'Add a book'} onClose={close} dirty={JSON.stringify(draft) !== JSON.stringify(start) || picture.path !== (book?.cover_path ?? null)}>
      <form className="grid grid-cols-[1fr_150px] gap-6 max-[480px]:grid-cols-1" onSubmit={(e) => {
        e.preventDefault()
        if (!draft.title.trim() || backwards) return
        const row = { ...draft, title: draft.title.trim(), started_on: draft.started_on || null, finished_on: draft.finished_on || null, cover_path: picture.path }
        if (book) store.save('books', { id: book.id }, row)
        else store.create('books', { id: crypto.randomUUID(), month_start: monthStart(JOURNAL_YEAR, month), ...row })
        picture.tidy(picture.path)
        onClose()
      }}>
        <div className="flex flex-col gap-4">
          <Field label="Title"><input className="field" required autoFocus value={draft.title} onChange={(e) => set({ title: e.target.value })} /></Field>
          <Field label="Author"><input className="field" value={draft.author} onChange={(e) => set({ author: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Started"><input className="field" type="date" value={draft.started_on} onChange={(e) => set({ started_on: e.target.value })} /></Field>
            <Field label="Finished"><input className="field" type="date" value={draft.finished_on} onChange={(e) => set({ finished_on: e.target.value })} /></Field>
          </div>
          {backwards && <p role="alert" className="text-[15px] text-alert">The finishing date is before the starting date.</p>}
          <RatingInput value={draft.rating} onChange={(rating) => set({ rating })} />
          <Field label="Thoughts"><textarea className="field auto-grow" rows={3} value={draft.review} onChange={(e) => set({ review: e.target.value })} /></Field>
        </div>
        <PictureField picture={picture} name="cover" onBusy={setBusy} />
        <div className="col-span-full flex flex-wrap items-center justify-between gap-3">
          <button className="btn" disabled={busy}>{book ? 'Save changes' : 'Add book'}</button>
          {book && <ConfirmButton label="Delete" question="Delete this book?" onConfirm={() => { store.remove('books', { id: book.id }); picture.tidy(null); onClose() }} />}
        </div>
      </form>
    </Dialog>
  )
}

export function BookLog({ month }: { month: number }) {
  const books = useRows('books', [['month_start', 'eq', monthStart(JOURNAL_YEAR, month)]])
  const [open, setOpen] = useState<Book | 'new' | null>(null)
  const rows = [...books.rows].sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? ''))
  return (
    <>
      <PageHeader title="Books read" aside={<button className="btn-quiet" onClick={() => setOpen('new')}>Add a book</button>} />
      <Loadable of={[books]}>
        {rows.length === 0 && <p className="text-ink-soft">The shelf is empty. Add the first book you open this month.</p>}
        <ul className="grid grid-cols-3 gap-x-6 gap-y-7 pt-1 max-[420px]:grid-cols-2">
          {rows.map((b) => (
            <li key={b.id}>
              <button className="group block w-full text-left" onClick={() => setOpen(b)}>
                <span className="mb-2 block w-full shadow-[2px_5px_12px_-5px_rgb(74_59_51/.6)] transition-transform duration-150 group-hover:-translate-y-0.5">
                  {b.cover_path ? <StoredImage path={b.cover_path} alt={`Cover of ${b.title}`} className="aspect-[2/3] w-full object-cover" /> : <Typeset title={b.title} by={b.author} />}
                </span>
                <span className="heading block break-words text-[18px]">{b.title}</span>
                {b.author && <span className="block text-[15px]">{b.author}</span>}
                <Stars rating={b.rating} />
                {(b.started_on || b.finished_on) && <span className="block text-[14px] text-ink-soft">{[b.started_on && shortDate(b.started_on), b.finished_on ? shortDate(b.finished_on) : 'reading'].filter(Boolean).join(' – ')}</span>}
                {b.review && <span className="line-clamp-3 text-[15px] italic text-ink-soft">{b.review}</span>}
              </button>
            </li>
          ))}
        </ul>
      </Loadable>
      {open && <BookDialog month={month} book={open === 'new' ? undefined : open} onClose={() => setOpen(null)} />}
    </>
  )
}

function ShowDialog({ month, show, onClose }: { month: number; show?: Show; onClose(): void }) {
  const [start] = useState({ title: show?.title ?? '', kind: show?.kind ?? ('movie' as Show['kind']), watched_on: show?.watched_on ?? '', rating: show?.rating ?? null, thoughts: show?.thoughts ?? '', season: show?.season ?? '', episode: show?.episode ?? '' })
  const [draft, setDraft] = useState(start)
  const [busy, setBusy] = useState(false)
  const picture = usePicture(show?.poster_path ?? null)
  const set = (p: Partial<typeof draft>) => setDraft({ ...draft, ...p })
  const close = () => { picture.tidy(show?.poster_path ?? null); onClose() }
  return (
    <Dialog title={show ? 'Edit entry' : 'Add a film or show'} onClose={close} dirty={JSON.stringify(draft) !== JSON.stringify(start) || picture.path !== (show?.poster_path ?? null)}>
      <form className="grid grid-cols-[1fr_150px] gap-6 max-[480px]:grid-cols-1" onSubmit={(e) => {
        e.preventDefault()
        if (!draft.title.trim()) return
        const row = { ...draft, title: draft.title.trim(), watched_on: draft.watched_on || null, poster_path: picture.path }
        if (show) store.save('shows', { id: show.id }, row)
        else store.create('shows', { id: crypto.randomUUID(), month_start: monthStart(JOURNAL_YEAR, month), ...row })
        picture.tidy(picture.path)
        onClose()
      }}>
        <div className="flex flex-col gap-4">
          <Field label="Title"><input className="field" required autoFocus value={draft.title} onChange={(e) => set({ title: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Type"><select className="field" value={draft.kind} onChange={(e) => set({ kind: e.target.value as Show['kind'] })}><option value="movie">Movie</option><option value="tv">TV show</option></select></Field>
            <Field label="Watched"><input className="field" type="date" value={draft.watched_on} onChange={(e) => set({ watched_on: e.target.value })} /></Field>
          </div>
          {draft.kind === 'tv' && (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Season"><input className="field" value={draft.season} onChange={(e) => set({ season: e.target.value })} /></Field>
              <Field label="Episode"><input className="field" value={draft.episode} onChange={(e) => set({ episode: e.target.value })} /></Field>
            </div>
          )}
          <RatingInput value={draft.rating} onChange={(rating) => set({ rating })} />
          <Field label="Thoughts"><textarea className="field auto-grow" rows={3} value={draft.thoughts} onChange={(e) => set({ thoughts: e.target.value })} /></Field>
        </div>
        <PictureField picture={picture} name="poster" onBusy={setBusy} />
        <div className="col-span-full flex flex-wrap items-center justify-between gap-3">
          <button className="btn" disabled={busy}>{show ? 'Save changes' : 'Add to the page'}</button>
          {show && <ConfirmButton label="Delete" question="Delete this entry?" onConfirm={() => { store.remove('shows', { id: show.id }); picture.tidy(null); onClose() }} />}
        </div>
      </form>
    </Dialog>
  )
}

const TILTS = [-2.2, 1.4, -0.8, 2, 0.9, -1.6]

export function ShowLog({ month }: { month: number }) {
  const shows = useRows('shows', [['month_start', 'eq', monthStart(JOURNAL_YEAR, month)]])
  const [open, setOpen] = useState<Show | 'new' | null>(null)
  const rows = [...shows.rows].sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? ''))
  return (
    <>
      <PageHeader title="Shows and films" aside={<button className="btn-quiet" onClick={() => setOpen('new')}>Add a film or show</button>} />
      <Loadable of={[shows]}>
        {rows.length === 0 && <p className="text-ink-soft">Nothing watched yet. Pin the first poster here.</p>}
        <ul className="grid grid-cols-3 gap-x-5 gap-y-7 pt-2 max-[420px]:grid-cols-2">
          {rows.map((s, i) => (
            <li key={s.id}>
              <button className="block w-full text-left transition-transform duration-150 hover:-translate-y-0.5" onClick={() => setOpen(s)}>
                <span className="relative mb-2 block bg-paper p-1.5 pb-2 shadow-[1px_4px_10px_-5px_rgb(74_59_51/.6)]" style={{ rotate: `${TILTS[i % TILTS.length]}deg` }}>
                  <span aria-hidden="true" className="absolute -top-2 left-1/2 h-4 w-12 -translate-x-1/2 bg-rose/70" />
                  {s.poster_path ? <StoredImage path={s.poster_path} alt={`Poster of ${s.title}`} className="aspect-[2/3] w-full object-cover" /> : <Typeset title={s.title} />}
                </span>
                <span className="heading block break-words text-[17px]">{s.title}</span>
                <span className="block text-[14px] text-ink-soft">
                  {[s.kind === 'movie' ? 'Movie' : 'TV show', s.kind === 'tv' && s.season && `season ${s.season}`, s.kind === 'tv' && s.episode && `episode ${s.episode}`, s.watched_on && shortDate(s.watched_on)].filter(Boolean).join(', ')}
                </span>
                <Stars rating={s.rating} />
                {s.thoughts && <span className="line-clamp-2 text-[14px] italic text-ink-soft">{s.thoughts}</span>}
              </button>
            </li>
          ))}
        </ul>
      </Loadable>
      {open && <ShowDialog month={month} show={open === 'new' ? undefined : open} onClose={() => setOpen(null)} />}
    </>
  )
}

import { useState } from 'react'
import { ConfirmButton, Dialog, Field } from '../../components/Dialog'
import { Icon } from '../../components/Icon'
import { PhotoUploader } from '../../components/PhotoUploader'
import { StoredImage } from '../../components/StoredImage'
import { JOURNAL_YEAR } from '../../config/journal'
import type { Memory } from '../../data/schema'
import { clampToYear, longDate, monthEnd, monthStart, today, type ISODate } from '../../lib/dates'
import { removeFiles, type StoredPicture } from '../../lib/images'
import { addPhotos, createMemory, deleteMemory, deletePhoto, updateMemory, type MemoryWithPhotos } from './memoryData'

type Fields = Pick<Memory, 'memory_date' | 'title' | 'caption' | 'description'>

function MemoryFields({ value, onChange }: { value: Fields; onChange(v: Fields): void }) {
  const set = (p: Partial<Fields>) => onChange({ ...value, ...p })
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[1fr_160px] gap-6 max-[420px]:grid-cols-1">
        <Field label="Title"><input className="field" value={value.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label="Date"><input className="field" type="date" required min={`${JOURNAL_YEAR}-01-01`} max={`${JOURNAL_YEAR}-12-31`} value={value.memory_date} onChange={(e) => set({ memory_date: e.target.value })} /></Field>
      </div>
      <Field label="Caption, written under the picture"><input className="field" value={value.caption} maxLength={120} onChange={(e) => set({ caption: e.target.value })} /></Field>
      <Field label="Description"><textarea className="field auto-grow" rows={3} value={value.description} onChange={(e) => set({ description: e.target.value })} /></Field>
    </div>
  )
}

/** Today, or the closest day of the month whose scrapbook is open, so the picture appears on that page. */
function firstDate(month?: number): ISODate {
  const now = clampToYear(today(), JOURNAL_YEAR)
  if (!month) return now
  const [first, last] = [monthStart(JOURNAL_YEAR, month), monthEnd(JOURNAL_YEAR, month)]
  return now < first ? first : now > last ? last : now
}

export function AddMemoryDialog({ month, onClose }: { month?: number; onClose(): void }) {
  const [pictures, setPictures] = useState<StoredPicture[]>([])
  const [fields, setFields] = useState<Fields>({ memory_date: firstDate(month), title: '', caption: '', description: '' })
  const [busy, setBusy] = useState(false)
  const written = Boolean(fields.title || fields.caption || fields.description)
  return (
    <Dialog title="Add a little memory" onClose={() => { void removeFiles(pictures.map((p) => p.path)); onClose() }} dirty={pictures.length > 0 || written || busy}>
      <form className="flex flex-col gap-5" onSubmit={(e) => {
        e.preventDefault()
        if (!pictures.length || busy || !fields.memory_date) return
        createMemory(fields, pictures)
        onClose()
      }}>
        {pictures.length > 0 && (
          <ul className="grid grid-cols-4 gap-2">
            {pictures.map((p, i) => (
              <li key={p.path} className="relative">
                <StoredImage path={p.path} alt={`Photograph ${i + 1}`} className="aspect-square w-full object-cover" />
                <button type="button" className="btn-icon absolute right-1 top-1 bg-paper/90" aria-label={`Leave out photograph ${i + 1}`}
                  onClick={() => { void removeFiles([p.path]); setPictures(pictures.filter((x) => x !== p)) }}><Icon name="close" size={14} /></button>
              </li>
            ))}
          </ul>
        )}
        <PhotoUploader area="memories" multiple label={pictures.length ? 'Add more photographs' : 'Choose photographs, or drop them here'} onBusy={setBusy} onUploaded={(p) => setPictures((all) => [...all, ...p])} />
        <MemoryFields value={fields} onChange={setFields} />
        <div><button className="btn" disabled={!pictures.length || busy}>Add to the scrapbook</button></div>
      </form>
    </Dialog>
  )
}

/** The large view of one photograph, with its story. Steps through all photographs by date. */
export function MemoryDialog({ photoId, memories, onGo, onClose }: { photoId: string; memories: MemoryWithPhotos[]; onGo(photoId: string): void; onClose(): void }) {
  const all = memories.flatMap((memory) => memory.photos.map((photo) => ({ memory, photo })))
  const at = all.findIndex((x) => x.photo.id === photoId)
  const [draft, setDraft] = useState<Fields | null>(null)
  const [busy, setBusy] = useState(false)
  const current = all[at]
  if (!current) return null
  const { memory, photo } = current
  const { memory_date, title, caption, description } = memory
  const original = { memory_date, title, caption, description }
  const leave = () => { const other = all[at + 1] ?? all[at - 1]; if (other) onGo(other.photo.id); else onClose() }

  return (
    <Dialog title={title || longDate(memory_date)} wide onClose={onClose} dirty={draft !== null && JSON.stringify(draft) !== JSON.stringify(original)}>
      <div className="grid grid-cols-[1.5fr_1fr] gap-8 max-[760px]:grid-cols-1">
        <div>
          <div className="bg-ivory p-3"><StoredImage path={photo.path} alt={caption || title || `Photograph from ${longDate(memory_date)}`} className="mx-auto max-h-[62dvh] w-auto max-w-full object-contain" /></div>
          {!draft && all.length > 1 && (
            <div className="mt-2 flex items-center justify-between">
              <button className="btn-icon" aria-label="Earlier photograph" disabled={at === 0} onClick={() => onGo(all[at - 1]!.photo.id)}><Icon name="left" /></button>
              <span className="label">{at + 1} of {all.length}</span>
              <button className="btn-icon" aria-label="Later photograph" disabled={at === all.length - 1} onClick={() => onGo(all[at + 1]!.photo.id)}><Icon name="right" /></button>
            </div>
          )}
        </div>
        {draft ? (
          <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); if (draft.memory_date) { updateMemory(memory, draft); setDraft(null) } }}>
            <MemoryFields value={draft} onChange={setDraft} />
            <PhotoUploader area="memories" multiple label="Add more photographs to this memory" onBusy={setBusy} onUploaded={(p) => addPhotos(memory.id, memory.memory_date, p)} />
            <div className="flex gap-6"><button className="btn" disabled={busy}>Save changes</button><button type="button" className="btn-quiet" disabled={busy} onClick={() => setDraft(null)}>Cancel</button></div>
          </form>
        ) : (
          <div>
            <p className="label">{longDate(memory_date)}</p>
            {caption && <p className="hand mt-2">{caption}</p>}
            {description && <p className="mt-3 whitespace-pre-wrap break-words">{description}</p>}
            <div className="mt-6 flex flex-col items-start border-t border-rule pt-3">
              <button className="btn-quiet" onClick={() => setDraft(original)}>Edit this memory</button>
              {memory.photos.length > 1 && <ConfirmButton key={photo.id} label="Remove this photograph" question="Remove it?" onConfirm={() => { leave(); deletePhoto(photo) }} />}
              <ConfirmButton key={memory.id} label="Delete this memory" question={memory.photos.length > 1 ? `Delete it and its ${memory.photos.length} photographs?` : 'Delete it and its photograph?'} onConfirm={() => { onClose(); deleteMemory(memory) }} />
            </div>
          </div>
        )}
      </div>
    </Dialog>
  )
}

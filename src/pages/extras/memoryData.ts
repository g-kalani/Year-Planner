import { store, useRows } from '../../data/hooks'
import type { Memory, MemoryPhoto } from '../../data/schema'
import { autoPlace, type Placed } from '../../lib/collage'
import { parts, type ISODate } from '../../lib/dates'
import { removeFiles, type StoredPicture } from '../../lib/images'

export interface MemoryWithPhotos extends Memory { photos: MemoryPhoto[] }

/** All memories in order of date, each with its photographs. */
export function useMemories() {
  const memories = useRows('memories')
  const photos = useRows('memory_photos')
  const list: MemoryWithPhotos[] = memories.rows
    .map((m) => ({ ...m, photos: photos.rows.filter((p) => p.memory_id === m.id).sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? '')) }))
    .sort((a, b) => a.memory_date.localeCompare(b.memory_date) || (a.created_at ?? '').localeCompare(b.created_at ?? ''))
  return { list, queries: [memories, photos] }
}

/** Photographs already lying in the scrapbook of the month that contains `date`. */
function placedInMonth(date: ISODate, except?: string): Placed[] {
  const month = parts(date).month
  const ids = new Set(store.select('memories', []).filter((m) => m.id !== except && parts(m.memory_date).month === month).map((m) => m.id))
  return store.select('memory_photos', []).filter((p) => ids.has(p.memory_id))
}

export function addPhotos(memoryId: string, date: ISODate, pictures: StoredPicture[]) {
  const existing = [...placedInMonth(date, memoryId), ...store.select('memory_photos', [['memory_id', 'eq', memoryId]])]
  const layouts = autoPlace(pictures, existing)
  pictures.forEach((p, i) => store.create('memory_photos', { id: crypto.randomUUID(), memory_id: memoryId, ...p, ...layouts[i]! }))
}

export function createMemory(fields: Pick<Memory, 'memory_date' | 'title' | 'caption' | 'description'>, pictures: StoredPicture[]) {
  const id = crypto.randomUUID()
  store.create('memories', { id, ...fields })
  addPhotos(id, fields.memory_date, pictures)
}

export function updateMemory(memory: MemoryWithPhotos, fields: Pick<Memory, 'memory_date' | 'title' | 'caption' | 'description'>) {
  store.save('memories', { id: memory.id }, fields)
  if (parts(fields.memory_date).month === parts(memory.memory_date).month) return
  // It now belongs to another month's scrapbook: find it a place there. Nothing else moves.
  const layouts = autoPlace(memory.photos, placedInMonth(fields.memory_date, memory.id))
  memory.photos.forEach((p, i) => store.save('memory_photos', { id: p.id }, layouts[i]!))
}

export function deletePhoto(photo: MemoryPhoto) {
  store.remove('memory_photos', { id: photo.id })
  void store.flush().then(() => removeFiles([photo.path]), () => undefined)
}

export function deleteMemory(memory: MemoryWithPhotos) {
  store.remove('memories', { id: memory.id })
  store.forget('memory_photos', (p) => p.memory_id === memory.id)
  void store.flush().then(() => removeFiles(memory.photos.map((p) => p.path)), () => undefined)
}

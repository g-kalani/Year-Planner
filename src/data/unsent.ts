/**
 * Keeps unsent edits on this device until the database has them, so writing survives a phone that
 * closes the tab, or a computer that is shut down while offline. Sent edits are never kept.
 *
 * Every tab has its own entry in local storage and holds a lock for as long as it lives. A new visit
 * takes up only what tabs that are gone have left behind.
 */
import { supabase } from '../lib/supabase'
import type { JournalStore, Kept } from './store'

const PREFIX = 'journal-unsent'
const tab = crypto.randomUUID()
const address = (user: string, of = tab) => `${PREFIX}/${user}/${of}`
let keeping: { user: string; ready: Promise<void> } | null = null
let holding: Promise<void> | undefined

/** Shows other tabs that this one is alive. */
const hold = () => (holding ??= new Promise<void>((held) => {
  if (!navigator.locks) return held()
  void navigator.locks.request(`${PREFIX}/${tab}`, () => { held(); return new Promise(() => undefined) }).catch(() => held())
}))

function write(user: string, entries: Kept[]) {
  try {
    if (entries.length) localStorage.setItem(address(user), JSON.stringify(entries))
    else localStorage.removeItem(address(user))
  } catch { /* Storage is full or forbidden. The edits are still in memory and still being sent. */ }
}

function read(name: string): Kept[] {
  try { return JSON.parse(localStorage.getItem(name) ?? '[]') as Kept[] } catch { return [] }
}

/** Which of these parting messages reached the database. */
async function arrived(batches: string[]): Promise<Set<string>> {
  if (!batches.length) return new Set()
  const { data, error } = await supabase.from('parting_receipts').select('id').in('id', batches)
  if (error) throw error
  return new Set(data.map((r) => r.id as string))
}

async function start(store: JournalStore, user: string, offline: boolean) {
  await hold()
  const alive = new Set((await navigator.locks?.query())?.held?.map((l) => l.name))
  const left = Object.keys(localStorage).filter((name) => {
    const [prefix, owner, of] = name.split('/')
    if (prefix !== PREFIX || owner !== user) return false
    // This tab left something itself if someone else used it since. Otherwise it still has it in memory.
    return of === tab ? !store.hasUnsaved() : !alive.has(`${PREFIX}/${of}`)
  })
  const entries = left.flatMap(read)
  // Sending an edit that did arrive could overwrite something newer from another device.
  // Without a connection that cannot be known yet, so the store asks before it sends them.
  if (offline) store.takeUp(entries, arrived)
  else {
    const seen = await arrived([...new Set(entries.flatMap((e) => e.batches))])
    store.takeUp(entries.filter((e) => !e.batches.some((b) => seen.has(b))))
  }
  store.keepOn((kept) => write(user, kept))
  left.filter((name) => name !== address(user)).forEach((name) => localStorage.removeItem(name))
}

/** Takes up what earlier visits left unsent, then keeps a copy of everything unsent from here on. */
export function keepUnsent(store: JournalStore, user: string, offline = false): Promise<void> {
  if (keeping?.user !== user) {
    const ready = start(store, user, offline)
    keeping = { user, ready }
    ready.catch(() => { if (keeping?.ready === ready) keeping = null })
    stop = () => store.keepOn(null)
  }
  return keeping.ready
}

let stop = () => {}
export function stopKeeping() {
  stop()
  keeping = null
}

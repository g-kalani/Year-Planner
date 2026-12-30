/**
 * A full backup every week, into a folder the owner chose once on this computer. Works in browsers
 * that let a page write to a folder (Chrome and Edge on a computer). A folder that a cloud service
 * keeps in step makes it a copy outside this computer too.
 */
import { JOURNAL_YEAR } from '../config/journal'
import { calendarDay, daysBetween } from '../lib/dates'
import { onDevice } from '../lib/deviceStore'
import { supabase } from '../lib/supabase'
import { database, store } from './hooks'

type Permission = { mode: 'readwrite' }
interface Folder extends FileSystemDirectoryHandle {
  queryPermission(p: Permission): Promise<PermissionState>
  requestPermission(p: Permission): Promise<PermissionState>
}
interface Kept { folder: Folder; last: string | null }
type Picker = { showDirectoryPicker?(options: { id: string; mode: 'readwrite' }): Promise<Folder> }

const WRITING: Permission = { mode: 'readwrite' }
const EVERY = 7
const KEEP = 4

export const canChooseFolder = () => 'showDirectoryPicker' in window

const read = (user: string) => onDevice<Kept | undefined>('folders', 'readonly', (s) => s.get(user))
const write = (user: string, kept: Kept) => onDevice('folders', 'readwrite', (s) => { s.put(kept, user) })

export async function backupFolder(user: string): Promise<{ name: string; last: string | null } | null> {
  const kept = await read(user)
  return kept ? { name: kept.folder.name, last: kept.last } : null
}
export async function chooseFolder(user: string) {
  const folder = await (window as Picker).showDirectoryPicker!({ id: 'journal-backup', mode: 'readwrite' })
  await write(user, { folder, last: null })
}
export const forgetFolder = (user: string) => onDevice('folders', 'readwrite', (s) => { s.delete(user) })

const isDue = (last: string | null) => !last || daysBetween(calendarDay(new Date(last)), calendarDay(new Date())).length > EVERY

/** Names carry the account, so two people can use one folder. */
const nameFor = (user: string, date: string) => `journal-${JOURNAL_YEAR}-auto-${user.slice(0, 8)}-${date}.zip`

/** Removes the oldest of its own files. Nothing else in the folder is looked at. */
async function tidy(folder: Folder, user: string) {
  const own = new RegExp(`^${nameFor(user, '\\d{4}-\\d{2}-\\d{2}').replace('.zip', '\\.zip')}$`)
  const names: string[] = []
  for await (const name of folder.keys()) if (own.test(name)) names.push(name)
  for (const name of names.sort().slice(0, -KEEP)) await folder.removeEntry(name)
}

/**
 * Writes the weekly backup if it is time. The browser may want to be asked again before it lets the
 * page write, and that takes a click: the answer is then `ask`, and `clicked` says it has happened.
 */
export async function weeklyBackup(user: string, { clicked = false, now = false } = {}): Promise<'none' | 'done' | 'ask'> {
  const kept = await read(user)
  if (!kept || (!now && !isDue(kept.last))) return 'none'
  const { folder } = kept
  let allowed = await folder.queryPermission(WRITING)
  if (allowed !== 'granted' && clicked) allowed = await folder.requestPermission(WRITING)
  if (allowed !== 'granted') return 'ask'

  const work = async () => {
    // Another tab may have written it while this one was waiting.
    const again = await read(user)
    if (!again || (!now && !isDue(again.last))) return 'none' as const
    await store.flush()
    const { collect, toZipFile } = await import('../lib/backup')
    const backup = await collect(database)
    const file = await toZipFile(backup, supabase, () => undefined)
    const target = await folder.getFileHandle(nameFor(user, calendarDay(new Date())), { create: true })
    const stream = await target.createWritable()
    // The file takes this content only when it is closed, so an interrupted backup never replaces a good one.
    await stream.write(file)
    await stream.close()
    await write(user, { folder, last: backup.exported_at })
    const settings = store.select('settings', [])[0] ?? { user_id: user }
    store.save('settings', { user_id: settings.user_id }, { last_backup_at: backup.exported_at })
    await tidy(folder, user)
    return 'done' as const
  }
  return navigator.locks ? navigator.locks.request('journal-weekly-backup', work) : work()
}

/**
 * A copy of the entries on this device, so the journal opens without a connection. It is kept only
 * where its owner asked for it, and goes when they log out or someone else signs in.
 *
 * Whatever is read from or written to the database is noted in the copy as well. When the database
 * cannot be reached, pages are read from the copy, and edits wait as they always do (see store.ts).
 */
import { onDevice } from '../lib/deviceStore'
import { KEYS, TABLE_NAMES, type TableName } from './schema'
import { BackendError, matches, type Backend, type Condition, type Row } from './store'

export interface CopyOwner { id: string; email?: string; /** Every table has been copied at least once. */ complete: boolean }

const NAME = 'journal-device-copy'
let owner = remembered()
let reader: string | undefined

function remembered(): CopyOwner | null {
  try { return JSON.parse(localStorage.getItem(NAME) ?? 'null') as CopyOwner | null } catch { return null }
}
function remember(next: CopyOwner | null) {
  owner = next
  if (next) localStorage.setItem(NAME, JSON.stringify(next))
  else localStorage.removeItem(NAME)
}

export const copyOwner = () => owner
/** Tells whose journal is open. The copy of anyone else is neither read nor written. */
export const readAs = (user: string) => { reader = user }
const keeps = () => owner !== null && owner.id === reader
export const canOpenOffline = (user: string) => owner?.id === user && owner.complete

const idOf = (table: TableName, row: Row) => KEYS[table].map((c) => row[c]).join('|')
/** Everything of one table: an empty list sorts after every text. */
const all = (user: string, table: TableName) => IDBKeyRange.bound([user, table], [user, table, []])

const edits = new Map<TableName, number>()
const edited = (table: TableName) => edits.set(table, (edits.get(table) ?? 0) + 1)

async function select(table: TableName, where: readonly Condition[]): Promise<Row[]> {
  const rows = await onDevice<Row[]>('rows', 'readonly', (s) => s.getAll(all(owner!.id, table)))
  return rows.filter((row) => matches(row, where))
}

/** The rows meeting these conditions are now exactly `rows`. */
async function absorb(user: string, table: TableName, where: readonly Condition[], rows: Row[]) {
  const fresh = new Set(rows.map((row) => idOf(table, row)))
  await onDevice('rows', 'readwrite', (s) => {
    s.openCursor(all(user, table)).onsuccess = (e) => {
      const cursor = (e.target as IDBRequest<IDBCursorWithValue | null>).result
      if (!cursor) return
      if (!fresh.has(idOf(table, cursor.value as Row)) && matches(cursor.value as Row, where)) cursor.delete()
      cursor.continue()
    }
    for (const row of rows) s.put(row, [user, table, idOf(table, row)])
  })
}

export function withDeviceCopy(database: Backend): Backend {
  return {
    async read(table, where) {
      if (!keeps()) return database.read(table, where)
      const user = owner!.id
      if (owner!.complete && !navigator.onLine) return select(table, where)
      const before = edits.get(table)
      let rows: Row[]
      try { rows = await database.read(table, where) } catch (error) {
        if (owner?.complete && !(error instanceof BackendError && error.permanent)) return select(table, where)
        throw error
      }
      // An edit made meanwhile is newer than this answer.
      if (keeps() && before === edits.get(table)) await absorb(user, table, where, rows).catch(() => undefined)
      return rows
    },
    async write(table, key, patch, full, isNew) {
      await database.write(table, key, patch, full, isNew)
      if (!keeps()) return
      edited(table)
      const row = { ...full, ...patch, ...key }
      await onDevice('rows', 'readwrite', (s) => { s.put(row, [owner!.id, table, idOf(table, row)]) }).catch(() => undefined)
    },
    async remove(table, key) {
      await database.remove(table, key)
      if (!keeps()) return
      edited(table)
      await onDevice('rows', 'readwrite', (s) => { s.delete([owner!.id, table, idOf(table, key)]) }).catch(() => undefined)
    },
  }
}

/** Copies the whole journal. Also starts keeping a copy, if there was none. */
export async function copyEverything(database: Backend, user: { id: string; email?: string }) {
  if (owner?.id !== user.id) { await forgetCopy(); remember({ id: user.id, email: user.email, complete: false }) }
  readAs(user.id)
  for (const table of TABLE_NAMES) {
    for (let attempt = 0; ; attempt++) {
      const before = edits.get(table)
      const rows = await database.read(table, [])
      if (owner?.id !== user.id) return
      if (before !== edits.get(table) && attempt < 3) continue
      await absorb(user.id, table, [], rows)
      break
    }
  }
  if (owner?.id === user.id && !owner.complete) remember({ ...owner, complete: true })
}

export async function forgetCopy() {
  if (!owner) return
  remember(null)
  await onDevice('rows', 'readwrite', (s) => s.clear()).catch(() => undefined)
}

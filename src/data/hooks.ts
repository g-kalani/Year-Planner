import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { isDemo } from '../demo/mode'
import { supabase } from '../lib/supabase'
import { withDeviceCopy } from './deviceCopy'
import type { TableName, Tables } from './schema'
import { JournalStore, type Backend, type Condition, type Key } from './store'
import { supabaseBackend } from './supabaseBackend'

export const database = supabaseBackend(supabase)
const journal = withDeviceCopy(database)
/** The demo journal never reaches the database. Its part of the program is fetched only when it is opened. */
const backend = async () => (isDemo() ? (await import('../demo/backend')).demoBackend : journal)
/** Says so at once when there is no connection. Renewing a lapsed login would otherwise be tried for half a minute. */
const sending = () => {
  if (!isDemo() && !navigator.onLine) throw new Error('There is no connection.')
  return backend()
}
const either: Backend = {
  read: async (...query) => (await backend()).read(...query),
  write: async (...edit) => (await sending()).write(...edit),
  remove: async (...row) => (await sending()).remove(...row),
}

export const store = new JournalStore(either)

export interface Rows<T> {
  rows: T[]
  status: 'loading' | 'ready' | 'error'
  reload(): void
}

/** Rows matching all conditions, kept up to date with every edit made anywhere in the journal. */
export function useRows<T extends TableName>(table: T, where: readonly Condition[] = []): Rows<Tables[T]> {
  const id = JournalStore.queryId(table, where)
  useEffect(() => {
    void store.load(table, where)
    return store.observe(id)
    // `id` stands for table and where.
  }, [id])
  const version = useSyncExternalStore(store.subscribe, () => store.version(table))
  const status = useSyncExternalStore(store.subscribe, () => store.queryStatus(id))
  const rows = useMemo(() => store.select(table, where), [id, version])
  return { rows, status, reload: () => void store.load(table, where, true) }
}

/** Whole tables at once, for pages that read across the journal. */
export function useTables(tables: readonly TableName[]) {
  const ids = tables.map((t) => JournalStore.queryId(t, []))
  const load = (force = false) => tables.forEach((t) => void store.load(t, [], force))
  useEffect(() => {
    load()
    const release = ids.map((id) => store.observe(id))
    return () => release.forEach((f) => f())
  }, [tables])
  const version = useSyncExternalStore(store.subscribe, () => tables.reduce((n, t) => n + store.version(t), 0))
  const status = useSyncExternalStore(store.subscribe, () => {
    const all = ids.map(store.queryStatus)
    return all.includes('error') ? 'error' as const : all.includes('loading') ? 'loading' as const : 'ready' as const
  })
  return { rows: (table: TableName): unknown[] => store.select(table, []), version, status, reload: () => load(true) }
}

export function useRow<T extends TableName>(table: T, key: Key) {
  const { rows, ...rest } = useRows(table, Object.entries(key).map(([c, v]) => [c, 'eq', v] as const))
  return { row: rows[0], ...rest }
}

export const useSaveState = () => useSyncExternalStore(store.subscribe, store.getSaveState)

export const byPosition = <T extends { position: number; created_at?: string }>(a: T, b: T) =>
  a.position - b.position || (a.created_at ?? '').localeCompare(b.created_at ?? '')

export const nextPosition = (rows: { position: number }[]) => rows.reduce((m, r) => Math.max(m, r.position), 0) + 1

// ── view state shared by facing pages (which note is open, which week is shown) ──

const shared = new Map<string, unknown>()
const sharedListeners = new Set<() => void>()
const subscribeShared = (l: () => void) => { sharedListeners.add(l); return () => { sharedListeners.delete(l) } }

export function useShared<T>(key: string, initial: T): [T, (value: T) => void] {
  const value = useSyncExternalStore(subscribeShared, () => (shared.has(key) ? (shared.get(key) as T) : initial))
  return [value, (v) => { shared.set(key, v); sharedListeners.forEach((l) => l()) }]
}
export function clearShared() { shared.clear(); sharedListeners.forEach((l) => l()) }

/**
 * The journal store: rows in memory plus one ordered queue of writes.
 *
 * - Edits change memory at once, so every page showing the row redraws together.
 * - The database write follows: immediately for clicks, after a pause for typing.
 * - Writes carry only changed columns and leave one at a time, in the order made.
 * - A row with unsent changes is never overwritten by data read from the server.
 * - Unsent changes can also be kept on the device (see unsent.ts), so a closed tab does not lose them.
 */
import { KEYS, type TableName, type Tables } from './schema'

export type Row = Record<string, unknown>
type Op = 'eq' | 'gte' | 'lte'
export type Condition = readonly [column: string, op: Op, value: string | number | boolean]
export type Key = Record<string, string | number>

/** Thrown by a backend. `permanent` means the database refused the data, so retrying cannot help. */
export class BackendError extends Error {
  permanent: boolean
  constructor(message: string, permanent: boolean) {
    super(message)
    this.permanent = permanent
  }
}

export interface Backend {
  read(table: TableName, where: readonly Condition[]): Promise<Row[]>
  /** Must be safe to repeat. `full` is the complete row, in case it no longer exists on the server. */
  write(table: TableName, key: Key, patch: Row, full: Row, isNew: boolean): Promise<void>
  remove(table: TableName, key: Key): Promise<void>
}

export type SaveState =
  | { kind: 'saved' }
  | { kind: 'saving' }
  | { kind: 'waiting' }
  | { kind: 'failed'; message: string; count: number }

interface Pending {
  table: TableName
  id: string
  key: Key
  remove: boolean
  patch: Row
  isNew: boolean
  readyAt: number
  failed?: string
  /** Parting messages that carried exactly this edit. See `parting`. */
  batches: string[]
  /** Taken up without a connection: ask first whether one of `batches` arrived. */
  doubt?: boolean
}

/** An unsent edit as it is kept on the device, with the whole row as it looked. */
export type Kept = Pick<Pending, 'table' | 'id' | 'key' | 'remove' | 'patch' | 'isNew' | 'batches'> & { full: Row | null }

export interface QueryState {
  status: 'loading' | 'ready' | 'error'
}

export const TYPING_PAUSE = 600
const RETRY_STEPS = [1000, 2000, 5000, 10_000, 30_000]

export const matches = (row: Row, where: readonly Condition[]) =>
  where.every(([column, op, value]) => {
    const v = row[column] as string | number | boolean
    if (v === null || v === undefined) return false
    return op === 'eq' ? v === value : op === 'gte' ? v >= value : v <= value
  })

export class JournalStore {
  private rows = new Map<TableName, Map<string, Row>>()
  private versions = new Map<TableName, number>()
  private queries = new Map<string, QueryState & { table: TableName; where: readonly Condition[]; ticket: number; stale?: boolean }>()
  private observers = new Map<string, number>()
  private listeners = new Set<() => void>()
  private queue: Pending[] = []
  private sending: Pending | null = null
  private timer: ReturnType<typeof setTimeout> | undefined
  private failures = 0
  /** After a network fault nothing is sent before this time, so new edits cannot overtake waiting ones. */
  private blockedUntil = 0
  private keeper: ((entries: Kept[]) => void) | null = null
  private kept = false
  private arrived: ((batches: string[]) => Promise<ReadonlySet<string>>) | null = null
  private epoch = 0
  private idle: (() => void)[] = []
  private saveState: SaveState = { kind: 'saved' }
  private backend: Backend

  constructor(backend: Backend) {
    this.backend = backend
  }

  // ── reading ──────────────────────────────────────────────────────

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  version = (table: TableName) => this.versions.get(table) ?? 0

  select<T extends TableName>(table: T, where: readonly Condition[]): Tables[T][] {
    return [...this.table(table).values()].filter((r) => matches(r, where)) as unknown as Tables[T][]
  }

  get<T extends TableName>(table: T, key: Key): Tables[T] | undefined {
    return this.table(table).get(this.idOf(table, key)) as Tables[T] | undefined
  }

  static queryId = (table: TableName, where: readonly Condition[]) => `${table}?${JSON.stringify(where)}`

  queryStatus = (id: string): QueryState['status'] => this.queries.get(id)?.status ?? 'loading'

  /** Reads once; later calls for the same conditions reuse the result unless forced. */
  async load(table: TableName, where: readonly Condition[], force = false): Promise<void> {
    const id = JournalStore.queryId(table, where)
    const known = this.queries.get(id)
    if (known && known.status !== 'error' && !force && !known.stale) return
    const query = { table, where, status: known?.status === 'ready' ? 'ready' as const : 'loading' as const, ticket: (known?.ticket ?? 0) + 1 }
    this.queries.set(id, query)
    if (known?.status === 'error') this.emit()

    const epoch = this.epoch
    // Anything written from here on is newer than what this read may return.
    // Edits still in the queue count too: they may be sent while the read is under way.
    const touched = new Set(this.queue.map((p) => `${p.table}/${p.id}`))
    this.reads.add(touched)
    try {
      const fresh = await this.backend.read(table, where)
      if (epoch !== this.epoch || this.queries.get(id) !== query) return
      const map = this.table(table)
      const seen = new Set<string>()
      const isLocal = (rowId: string) => touched.has(`${table}/${rowId}`) || this.hasPending(table, rowId)
      for (const row of fresh) {
        const rowId = this.idOf(table, row)
        seen.add(rowId)
        if (!isLocal(rowId)) map.set(rowId, row)
      }
      for (const [rowId, row] of map) {
        if (!seen.has(rowId) && matches(row, where) && !isLocal(rowId)) map.delete(rowId)
      }
      this.queries.set(id, { ...query, status: 'ready' })
      this.bump(table)
    } catch {
      if (epoch !== this.epoch || this.queries.get(id) !== query) return
      // Data already on screen stays usable if a background refresh fails.
      this.queries.set(id, { ...query, status: known?.status === 'ready' ? 'ready' : 'error' })
      this.emit()
    } finally {
      this.reads.delete(touched)
    }
  }
  private reads = new Set<Set<string>>()

  /** Registers a page that is showing these rows. */
  observe(id: string) {
    this.observers.set(id, (this.observers.get(id) ?? 0) + 1)
    return () => { this.observers.set(id, this.observers.get(id)! - 1) }
  }

  /** Re-reads what is on screen now, and marks the rest to be re-read when next shown. */
  refresh() {
    for (const [id, q] of [...this.queries]) {
      if (this.observers.get(id)) void this.load(q.table, q.where, true)
      else q.stale = true
    }
  }

  // ── writing ──────────────────────────────────────────────────────

  save<T extends TableName>(table: T, key: Key, patch: Partial<Tables[T]>, options: { typing?: boolean; defaults?: Partial<Tables[T]> } = {}) {
    const id = this.idOf(table, key)
    const map = this.table(table)
    const current = map.get(id)
    const next = { ...(current ?? { ...options.defaults, ...key }), ...patch } as Row
    map.set(id, next)
    this.enqueue({
      table, id, key: this.keyOf(table, next), remove: false,
      patch: current ? { ...patch } as Row : { ...options.defaults, ...patch } as Row,
      isNew: !current, batches: [], readyAt: options.typing ? Date.now() + TYPING_PAUSE : 0,
    })
    this.bump(table)
  }

  create<T extends TableName>(table: T, row: Tables[T]) {
    const stamped = { created_at: new Date().toISOString(), ...row }
    this.save(table, this.keyOf(table, row as unknown as Row), stamped as Partial<Tables[T]>)
  }

  remove(table: TableName, key: Key) {
    const id = this.idOf(table, key)
    this.table(table).delete(id)
    // Unsent edits to a removed row are pointless, unless one is already on its way.
    this.queue = this.queue.filter((p) => p === this.sending || p.table !== table || p.id !== id)
    this.enqueue({ table, id, key: this.keyOf(table, key as Row), remove: true, patch: {}, isNew: false, batches: [], readyAt: 0 })
    this.bump(table)
  }

  /** Drops rows from memory that the database removed by cascade. */
  forget(table: TableName, test: (row: Row) => boolean) {
    const map = this.table(table)
    for (const [id, row] of map) if (test(row)) map.delete(id)
    this.queue = this.queue.filter((p) => p === this.sending || p.table !== table || map.has(p.id))
    this.updateSaveState()
    this.bump(table)
  }

  private enqueue(entry: Pending) {
    for (const read of this.reads) read.add(`${entry.table}/${entry.id}`)
    const existing = this.queue.findLast((p) => p.table === entry.table && p.id === entry.id && p !== this.sending)
    if (existing && !existing.remove && !existing.doubt && !entry.remove) {
      Object.assign(existing.patch, entry.patch)
      // A row being created is never held back, because others may depend on it.
      existing.readyAt = existing.isNew ? Math.min(existing.readyAt, entry.readyAt) : entry.readyAt
      existing.failed = undefined
      existing.batches = []
    } else {
      this.queue.push(entry)
    }
    this.updateSaveState()
    this.pump()
  }

  /** Sends everything now. Resolves when nothing is left, rejects if something could not be saved. */
  async flush(timeout = 15_000): Promise<void> {
    for (const p of this.queue) p.readyAt = 0
    this.failures = 0
    this.blockedUntil = 0
    this.pump()
    if (this.queue.some((p) => !p.failed)) {
      await new Promise<void>((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('Some changes are still waiting to be saved.')), timeout)
        this.idle.push(() => { clearTimeout(t); resolve() })
      })
    }
    const failed = this.queue.find((p) => p.failed)
    if (failed) throw new Error(failed.failed)
  }

  retry() {
    for (const p of this.queue) { p.failed = undefined; p.readyAt = 0 }
    this.failures = 0
    this.blockedUntil = 0
    this.updateSaveState()
    this.pump()
  }

  /** Gives up on refused changes and shows what the database holds instead. */
  discardFailed() {
    this.queue = this.queue.filter((p) => !p.failed)
    this.updateSaveState()
    for (const q of this.queries.values()) q.stale = true
    this.refresh()
  }

  private drafts = new Set<() => void>()
  /** Registers a half-written line, to be turned into an entry before the page closes. */
  keepDraft(commit: () => void) {
    this.drafts.add(commit)
    return () => { this.drafts.delete(commit) }
  }
  commitDrafts() { this.drafts.forEach((commit) => commit()) }

  /**
   * Everything unsent, in order, as one message for `apply_writes`. The queue is left as it is:
   * if the page survives after all, sending the same edits again changes nothing. The number of the
   * message is noted on each edit, so the next visit can ask the database whether it arrived.
   */
  parting(): string | null {
    // While it is unclear what an earlier page delivered, everything waits on the device instead.
    if (this.queue.some((p) => p.doubt)) return null
    const going = this.queue.filter((p) => !p.failed)
    if (!going.length) return null
    const batch = crypto.randomUUID()
    for (const p of going) p.batches.push(batch)
    this.keep()
    return JSON.stringify({ ops: this.partingOps(), batch })
  }
  /** How long that message would be. */
  partingSize = () => this.queue.some((p) => p.doubt) ? 0 : JSON.stringify(this.partingOps()).length
  private partingOps = () => this.queue.filter((p) => !p.failed)
    .map((p) => ({ table: p.table, key: p.key, patch: p.patch, kind: p.remove ? 'remove' : p.isNew ? 'insert' : 'update' }))

  /** From now on, hands every change of the queue to `keeper`. */
  keepOn(keeper: ((entries: Kept[]) => void) | null) {
    this.keeper = keeper
    this.kept = true
    this.keep()
  }
  private keep() {
    if (!this.keeper || (!this.kept && !this.queue.length)) return
    this.kept = this.queue.length > 0
    this.keeper(this.queue.map(({ table, id, key, remove, patch, isNew, batches }) =>
      ({ table, id, key, remove, patch, isNew, batches, full: this.table(table).get(id) ?? null })))
  }

  /**
   * Continues with edits an earlier visit could not send. They come before anything written since.
   * With `arrived`, those that may have reached the database after all are looked up before they are sent.
   */
  takeUp(entries: Kept[], arrived?: (batches: string[]) => Promise<ReadonlySet<string>>) {
    this.arrived = arrived ?? null
    for (const { table, id, key, remove, patch, full } of entries) {
      if (remove) this.table(table).delete(id)
      else this.table(table).set(id, { ...full, ...key, ...patch })
    }
    this.queue.unshift(...entries.map(({ full: _full, ...e }) => ({ ...e, readyAt: 0, doubt: Boolean(arrived && e.batches.length) })))
    for (const table of new Set(entries.map((e) => e.table))) this.bump(table)
    this.updateSaveState()
    this.pump()
  }

  hasUnsaved = () => this.queue.length > 0
  getSaveState = () => this.saveState

  /** Forgets everything, on logout. */
  clear() {
    this.epoch++
    clearTimeout(this.timer)
    this.rows.clear(); this.queries.clear(); this.queue = []; this.sending = null; this.failures = 0; this.blockedUntil = 0
    for (const t of Object.keys(KEYS) as TableName[]) this.versions.set(t, this.version(t) + 1)
    this.updateSaveState()
    this.emit()
  }

  private pump() {
    clearTimeout(this.timer)
    if (this.sending) return
    // Strict order: a photograph must not overtake the memory it belongs to.
    const next = this.queue.find((p) => !p.failed)
    if (!next) {
      this.idle.splice(0).forEach((f) => f())
      return
    }
    if (this.blockedUntil > Date.now()) {
      this.timer = setTimeout(() => this.pump(), this.blockedUntil - Date.now())
      return
    }
    // While someone is typing in one row, finished edits elsewhere need not wait.
    const ready = this.queue.find((p) => !p.failed && p.readyAt <= Date.now())
    if (!ready) {
      this.timer = setTimeout(() => this.pump(), Math.max(10, next.readyAt - Date.now()))
      return
    }
    void this.send(ready)
  }

  private async send(entry: Pending) {
    const epoch = this.epoch
    this.sending = entry
    this.updateSaveState()
    const patch = entry.patch
    let known = false
    try {
      if (entry.doubt) {
        known = (await this.arrived!(entry.batches)).size > 0
        if (epoch !== this.epoch) return
        entry.doubt = false
      }
      if (known) { /* It is there already, and may have been changed since on another device. */ }
      else if (entry.remove) await this.backend.remove(entry.table, entry.key)
      else {
        const full = this.table(entry.table).get(entry.id) ?? { ...entry.key, ...patch }
        await this.backend.write(entry.table, entry.key, patch, full, entry.isNew)
      }
      if (epoch !== this.epoch) return
      this.queue = this.queue.filter((p) => p !== entry)
      this.failures = 0
      if (known) this.refresh()
    } catch (error) {
      if (epoch !== this.epoch) return
      if (error instanceof BackendError && error.permanent) {
        entry.failed = error.message
      } else {
        const wait = RETRY_STEPS[Math.min(this.failures, RETRY_STEPS.length - 1)]!
        this.failures++
        this.blockedUntil = Date.now() + wait
      }
    }
    this.sending = null
    this.mergeDuplicates()
    this.updateSaveState()
    this.pump()
  }

  /** After a failed send, folds a later edit of the same row into the earlier one. */
  private mergeDuplicates() {
    const seen = new Map<string, Pending>()
    this.queue = this.queue.filter((p) => {
      const k = `${p.table}/${p.id}`
      const first = seen.get(k)
      if (first && !first.remove && !first.doubt && !p.remove) {
        Object.assign(first.patch, p.patch)
        first.failed = undefined
        first.batches = []
        return false
      }
      seen.set(k, p)
      return true
    })
  }

  private updateSaveState() {
    this.keep()
    const failed = this.queue.filter((p) => p.failed)
    const next: SaveState = failed.length
      ? { kind: 'failed', message: failed[0]!.failed!, count: failed.length }
      : this.failures > 0 ? { kind: 'waiting' } : this.queue.length ? { kind: 'saving' } : { kind: 'saved' }
    if (JSON.stringify(next) !== JSON.stringify(this.saveState)) {
      this.saveState = next
      this.emit()
    }
  }

  // ── internals ──────────────────────────────────────────────────────

  private table(name: TableName) {
    let map = this.rows.get(name)
    if (!map) this.rows.set(name, (map = new Map()))
    return map
  }
  private keyOf = (table: TableName, row: Row): Key =>
    Object.fromEntries(KEYS[table].map((c) => [c, row[c] as string]))
  private idOf = (table: TableName, row: Row): string => KEYS[table].map((c) => row[c]).join('|')
  private hasPending = (table: TableName, id: string) => this.queue.some((p) => p.table === table && p.id === id)
  private bump(table: TableName) {
    this.versions.set(table, this.version(table) + 1)
    this.emit()
  }
  private emit() { this.listeners.forEach((l) => l()) }
}

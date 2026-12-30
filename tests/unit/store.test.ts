import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BackendError, JournalStore, TYPING_PAUSE, type Backend, type Condition, type Kept, type Row } from '../../src/data/store'

function fake() {
  const log: { op: string; table: string; key: Row; patch?: Row; isNew?: boolean }[] = []
  const state = { fail: null as Error | null, rows: [] as Row[], gate: null as Promise<void> | null }
  const backend: Backend = {
    async read() {
      const snapshot = structuredClone(state.rows)
      if (state.gate) await state.gate
      if (state.fail) throw state.fail
      return snapshot
    },
    async write(table, key, patch, _full, isNew) {
      if (state.fail) throw state.fail
      log.push({ op: 'write', table, key, patch: { ...patch }, isNew })
    },
    async remove(table, key) {
      if (state.fail) throw state.fail
      log.push({ op: 'remove', table, key })
    },
  }
  return { log, state, store: new JournalStore(backend) }
}
const task = (id: string, title = '', task_date = '2027-01-04') => ({ id, task_date, title, done: false, position: 1 })
const all: Condition[] = []

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })
const settle = () => vi.advanceTimersByTimeAsync(0)

describe('journal store', () => {
  it('shows an edit immediately and then saves it', async () => {
    const { store, log } = fake()
    store.create('tasks', task('a', 'Buy bread'))
    expect(store.select('tasks', [['task_date', 'eq', '2027-01-04']])).toHaveLength(1)
    expect(store.getSaveState().kind).toBe('saving')
    await settle()
    expect(log).toHaveLength(1)
    expect(store.getSaveState().kind).toBe('saved')
  })

  it('merges typing into one write', async () => {
    const { store, log } = fake()
    store.create('tasks', task('a'))
    await settle()
    for (const t of ['H', 'He', 'Hel', 'Hello']) {
      store.save('tasks', { id: 'a' }, { title: t }, { typing: true })
      await vi.advanceTimersByTimeAsync(100)
    }
    expect(log).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(TYPING_PAUSE)
    expect(log).toHaveLength(2)
    expect(log[1]!.patch).toEqual({ title: 'Hello' })
  })

  it('writes in the order made, even when the parent is then edited by typing', async () => {
    const { store, log } = fake()
    store.create('gratitude_entries', { id: 'busy', entry_date: '2027-01-01', body: '', marker: null })
    store.create('memories', { id: 'm', memory_date: '2027-01-02', title: '', caption: '', description: '' })
    store.save('memories', { id: 'm' }, { title: 'Sea' }, { typing: true })
    store.create('memory_photos', { id: 'p', memory_id: 'm', path: 'x', width: 1, height: 1, sheet: 0, x: 0, y: 0, w: 1, rotation: 0, z: 0, decoration: 'none' })
    await settle()
    expect(log.map((l) => l.table)).toEqual(['gratitude_entries', 'memories', 'memory_photos'])
    expect(log[1]!.patch).toMatchObject({ title: 'Sea' })
  })

  it('retries after a network fault without losing the edit', async () => {
    const { store, log, state } = fake()
    state.fail = new Error('offline')
    store.create('tasks', task('a', 'one'))
    await settle()
    expect(store.getSaveState().kind).toBe('waiting')
    store.save('tasks', { id: 'a' }, { title: 'two' })
    state.fail = null
    await vi.advanceTimersByTimeAsync(3000)
    expect(store.getSaveState().kind).toBe('saved')
    expect(log).toHaveLength(1)
    expect(log[0]).toMatchObject({ isNew: true, patch: { title: 'two' } })
  })

  it('reports refused data, keeps it on screen, and carries on with the rest', async () => {
    const { store, log, state } = fake()
    state.fail = new BackendError('Refused', true)
    store.create('tasks', task('a', 'bad'))
    await settle()
    expect(store.getSaveState()).toEqual({ kind: 'failed', message: 'Refused', count: 1 })
    state.fail = null
    store.create('tasks', task('b', 'good'))
    await settle()
    expect(log.map((l) => l.key.id)).toEqual(['b'])
    expect(store.select('tasks', all)).toHaveLength(2)
    await expect(store.flush()).rejects.toThrow('Refused')
    store.retry()
    await settle()
    expect(store.getSaveState().kind).toBe('saved')
  })

  it('never lets a slow read overwrite an edit saved while it was under way', async () => {
    const { store, state } = fake()
    state.rows = [task('a', 'old')]
    await store.load('tasks', all)
    let open!: () => void
    state.gate = new Promise<void>((r) => { open = r })
    store.save('tasks', { id: 'a' }, { title: 'queued before' }, { typing: true })
    const reading = store.load('tasks', all, true)
    await vi.advanceTimersByTimeAsync(TYPING_PAUSE + 10)
    expect(store.hasUnsaved()).toBe(false)
    open()
    await reading
    expect(store.get('tasks', { id: 'a' })!.title).toBe('queued before')
  })

  it('takes over changes and removals made on another device', async () => {
    const { store, state } = fake()
    state.rows = [task('a', 'one'), task('b', 'two')]
    await store.load('tasks', all)
    state.rows = [task('a', 'changed elsewhere')]
    await store.load('tasks', all, true)
    expect(store.select('tasks', all).map((t) => t.title)).toEqual(['changed elsewhere'])
  })

  it('marks a failed first read as an error and recovers', async () => {
    const { store, state } = fake()
    state.fail = new Error('down')
    await store.load('tasks', all)
    const id = JournalStore.queryId('tasks', all)
    expect(store.queryStatus(id)).toBe('error')
    state.fail = null
    await store.load('tasks', all)
    expect(store.queryStatus(id)).toBe('ready')
  })

  it('flushes unfinished typing at once and forgets everything on clear', async () => {
    const { store, log } = fake()
    store.save('journal_texts', { key: 'letter' }, { body: 'Dear me' }, { typing: true })
    const done = store.flush()
    await settle()
    await done
    expect(log[0]!.patch).toEqual({ body: 'Dear me' })
    store.clear()
    expect(store.select('journal_texts', all)).toHaveLength(0)
  })

  it('hands over everything unsent, in order, when the page closes', async () => {
    const { store } = fake()
    store.create('tasks', task('a'))
    await settle()
    expect(store.parting()).toBeNull()
    store.save('tasks', { id: 'a' }, { title: 'typed' }, { typing: true })
    store.create('gratitude_entries', { id: 'g', entry_date: '2027-01-01', body: 'x', marker: null })
    store.remove('tasks', { id: 'b' })
    expect(JSON.parse(store.parting()!).ops.map((o: Row) => [o.table, o.kind])).toEqual([['tasks', 'update'], ['gratitude_entries', 'insert'], ['tasks', 'remove']])
  })

  it('never lets a new edit overtake one that waits after a network fault', async () => {
    const { store, log, state } = fake()
    state.fail = new Error('offline')
    store.create('habits', { id: 'h', label: 'Read', kind: 'check', position: 1, hidden: false })
    await settle()
    state.fail = null
    store.save('habit_entries', { entry_date: '2027-01-01', habit_id: 'h' }, { state: 'done' })
    await settle()
    expect(log).toHaveLength(0)
    await vi.advanceTimersByTimeAsync(1100)
    expect(log.map((l) => l.table)).toEqual(['habits', 'habit_entries'])
    expect(store.getSaveState().kind).toBe('saved')
  })

  it('keeps unsent edits, and only those, for a later visit to continue with', async () => {
    const first = fake()
    let kept: Kept[] = []
    first.store.keepOn((entries) => { kept = structuredClone(entries) })
    first.state.fail = new Error('offline')
    first.store.create('tasks', task('a', 'Written on the train'))
    first.store.remove('tasks', { id: 'gone' })
    await settle()
    expect(kept.map((k) => [k.id, k.remove])).toEqual([['a', false], ['gone', true]])

    const later = fake()
    later.state.rows = [task('gone')]
    await later.store.load('tasks', all)
    later.store.takeUp(kept)
    expect(later.store.select('tasks', all).map((t) => t.title)).toEqual(['Written on the train'])
    let left: Kept[] = kept
    later.store.keepOn((entries) => { left = entries })
    await settle()
    expect(later.log.map((l) => l.op)).toEqual(['write', 'remove'])
    expect(left).toEqual([])
  })

  it('notes which parting message carried an edit, until the edit changes', async () => {
    const { store, state } = fake()
    let kept: Kept[] = []
    store.keepOn((entries) => { kept = structuredClone(entries) })
    state.fail = new Error('offline')
    store.create('tasks', task('a', 'one'))
    await settle()
    const { batch } = JSON.parse(store.parting()!)
    expect(kept[0]!.batches).toEqual([batch])
    store.save('tasks', { id: 'a' }, { title: 'two' })
    expect(kept[0]!.batches).toEqual([])
  })

  it('deleting drops unsent edits of the same row', async () => {
    const { store, log } = fake()
    store.create('tasks', task('a'))
    await settle()
    store.save('tasks', { id: 'a' }, { title: 'x' }, { typing: true })
    store.remove('tasks', { id: 'a' })
    await vi.advanceTimersByTimeAsync(1000)
    expect(log.map((l) => l.op)).toEqual(['write', 'remove'])
  })
})

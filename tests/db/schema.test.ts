import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { KEYS, TABLE_NAMES, type TableName } from '../../src/data/schema'
import { JournalStore } from '../../src/data/store'
import { supabaseBackend } from '../../src/data/supabaseBackend'
import { anonClient, createTestUser, type TestUser } from '../support'

let owner: TestUser
let stranger: TestUser
const M = '2027-01-01'
const W = '2027-01-04'
const layout = { width: 10, height: 10, sheet: 0, x: 0, y: 0, w: 0.3 }

/** One valid row for every table. */
const samples = (): Record<TableName, Record<string, unknown>> => ({
  settings: { anxiety_max: 5 },
  mood_levels: { id: 'sample', label: 'S', colour: '#112233' },
  health_levels: { id: 'sample', label: 'S', colour: '#112233' },
  habits: { id: 'sample', label: 'S' },
  day_entries: { entry_date: M, mood_id: 'joyful', health_id: 'tired' },
  habit_entries: { entry_date: M, habit_id: 'meditation', state: 'partial' },
  sleep_records: { sleep_date: M, minutes_by_hour: Array(24).fill(60) },
  task_repeats: { title: 'r', weekdays: [0, 3], starts_on: M },
  tasks: { task_date: '2026-12-28', title: 't' },
  day_notes: { note_date: '2026-12-31', body: 'n' },
  week_pages: { week_start: '2026-12-28', focus: 'f' },
  week_items: { week_start: W, kind: 'priority', text: 'p' },
  month_pages: { month_start: M, notes: 'n' },
  month_items: { month_start: M, kind: 'goal', text: 'g' },
  month_reflections: { month_start: M, prompt: 'learned', body: 'b' },
  gratitude_entries: { entry_date: M, body: 'g', marker: 'sun' },
  books: { month_start: M, title: 'b' },
  shows: { month_start: M, title: 's', kind: 'tv' },
  events: { event_date: M, title: 'e' },
  yearly_goals: { category: 'career', text: 'g' },
  bucket_items: { text: 'b' },
  journal_texts: { key: 'letter', body: 'l' },
  notes: { kind: 'general', title: 'n' },
  vision_images: { path: 'p', ...layout },
  memories: { id: '11111111-1111-4111-8111-111111111111', memory_date: M },
  memory_photos: { memory_id: '11111111-1111-4111-8111-111111111111', path: 'p', ...layout },
  reset_items: { id: 'sample', label: 'r' },
  reset_checks: { week_start: W, item_id: 'space', done: true },
})

beforeAll(async () => {
  ;[owner, stranger] = await Promise.all([createTestUser(), createTestUser()])
  await owner.client.rpc('ensure_journal_defaults')
  await stranger.client.rpc('ensure_journal_defaults')
  const rows = samples()
  for (const t of TABLE_NAMES) {
    const { error } = t === 'settings' ? await owner.client.from(t).update(rows[t]).eq('user_id', owner.id) : await owner.client.from(t).insert(rows[t])
    if (error) throw new Error(`${t}: ${error.message}`)
  }
})
afterAll(() => Promise.all([owner?.remove(), stranger?.remove()]))

describe('privacy', () => {
  it.each(TABLE_NAMES)('%s belongs to its owner alone', async (table) => {
    const mine = await owner.client.from(table).select('*')
    expect(mine.data!.length).toBeGreaterThan(0)

    const theirs = await stranger.client.from(table).select('*').eq('user_id', owner.id)
    expect(theirs.data).toEqual([])
    const anon = await anonClient().from(table).select('*')
    expect(anon.data ?? []).toEqual([])
    expect(anon.error).not.toBeNull()

    const forged = await stranger.client.from(table).insert({ ...samples()[table], user_id: owner.id })
    expect(forged.error).not.toBeNull()
    await stranger.client.from(table).update({ created_at: '2000-01-01' }).eq('user_id', owner.id)
    await stranger.client.from(table).delete().eq('user_id', owner.id)
    const after = await owner.client.from(table).select('*')
    expect(after.data).toEqual(mine.data)
  })

  it('refuses public registration', async () => {
    const { data, error } = await anonClient().auth.signUp({ email: `x${Date.now()}@journal.test`, password: 'a-long-password-here' })
    expect(error?.code).toBe('signup_disabled')
    expect(data.user).toBeNull()
  })

  it('keeps files private', async () => {
    const path = `${owner.id}/memories/a.png`
    const file = new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' })
    expect((await owner.client.storage.from('journal').upload(path, file)).error).toBeNull()
    expect((await stranger.client.storage.from('journal').createSignedUrl(path, 60)).error).not.toBeNull()
    expect((await stranger.client.storage.from('journal').upload(`${owner.id}/memories/b.png`, file)).error).not.toBeNull()
    await stranger.client.storage.from('journal').remove([path])
    expect((await anonClient().storage.from('journal').download(path)).error).not.toBeNull()
    expect((await fetch(owner.client.storage.from('journal').getPublicUrl(path).data.publicUrl)).ok).toBe(false)
    const signed = await owner.client.storage.from('journal').createSignedUrl(path, 60)
    expect((await fetch(signed.data!.signedUrl)).ok).toBe(true)
    expect((await owner.client.storage.from('journal').upload(`${owner.id}/memories/c.txt`, new Blob(['x'], { type: 'text/plain' }))).error).not.toBeNull()
  })
})

describe('integrity', () => {
  it('allows one row per day', async () => {
    const again = await owner.client.from('day_entries').insert({ entry_date: M })
    expect(again.error?.code).toBe('23505')
  })

  it.each<[TableName, Record<string, unknown>, string?]>([
    ['day_entries', { entry_date: '2026-12-31' }],
    ['day_entries', { entry_date: '2028-01-01' }],
    ['day_entries', { entry_date: '2027-01-09', anxiety: 11 }],
    ['day_entries', { entry_date: '2027-01-09', water_glasses: 61 }],
    ['day_entries', { entry_date: '2027-01-09', health_id: 'unknown' }, '23503'],
    ['habit_entries', { entry_date: '2027-01-09', habit_id: 'unknown', state: 'done' }, '23503'],
    ['habit_entries', { entry_date: '2027-01-09', habit_id: 'exercise', state: 'maybe' }],
    ['habit_entries', { entry_date: M, habit_id: 'meditation', state: 'done' }, '23505'],
    ['sleep_records', { sleep_date: '2027-01-09', minutes_by_hour: Array(23).fill(0) }],
    ['sleep_records', { sleep_date: '2027-01-09', minutes_by_hour: Array(24).fill(61) }],
    ['tasks', { task_date: '2026-12-27', title: 'x' }],
    ['week_pages', { week_start: '2027-01-05' }],
    ['month_pages', { month_start: '2027-01-02' }],
    ['books', { month_start: M, title: 'x', started_on: '2027-01-09', finished_on: '2027-01-08' }],
    ['books', { month_start: M, title: 'x', rating: 6 }],
  ])('%s refuses %o', async (table, row, code = '23514') => {
    expect((await owner.client.from(table).insert(row)).error?.code).toBe(code)
  })

  it('protects a mood level that is in use', async () => {
    expect((await owner.client.from('mood_levels').delete().eq('id', 'joyful')).error?.code).toBe('23503')
    expect((await owner.client.from('mood_levels').delete().eq('id', 'sample')).error).toBeNull()
    expect((await owner.client.from('health_levels').delete().eq('id', 'tired')).error?.code).toBe('23503')
    expect((await owner.client.from('habits').delete().eq('id', 'meditation')).error?.code).toBe('23503')
    expect((await owner.client.from('habits').delete().eq('id', 'sample')).error).toBeNull()
  })

  it('removes photographs with their memory', async () => {
    await owner.client.from('memories').delete().eq('id', samples().memories.id)
    expect((await owner.client.from('memory_photos').select('id')).data).toEqual([])
  })

  it('creates default content once and never brings it back', async () => {
    await owner.client.from('reset_items').delete().eq('id', 'personal')
    await owner.client.rpc('ensure_journal_defaults')
    expect((await owner.client.from('reset_items').select('id').eq('id', 'personal')).data).toEqual([])
  })
})

describe('closing the page', () => {
  const write = (user: TestUser, ops: unknown[]) => user.client.rpc('apply_writes', { ops })
  const memory = crypto.randomUUID()
  const photo = crypto.randomUUID()

  it('applies pending edits in order, more than once without harm, and skips only what is refused', async () => {
    const ops = [
      { table: 'memories', kind: 'insert', key: { id: memory }, patch: { memory_date: '2027-01-08', title: 'Sea' } },
      { table: 'memory_photos', kind: 'insert', key: { id: photo }, patch: { memory_id: memory, path: 'p', ...layout } },
      { table: 'tasks', kind: 'insert', key: { id: crypto.randomUUID() }, patch: { task_date: '2030-01-01', title: 'refused' } },
      { table: 'memories', kind: 'update', key: { id: memory }, patch: { title: 'The sea' } },
      { table: 'sleep_records', kind: 'insert', key: { sleep_date: '2027-01-15' }, patch: { minutes_by_hour: Array(24).fill(30) } },
      { table: 'day_entries', kind: 'insert', key: { entry_date: '2027-01-16' }, patch: { anxiety: 4 } },
      { table: 'day_entries', kind: 'insert', key: { entry_date: '2027-01-16' }, patch: { mood_id: 'low' } },
    ]
    for (let i = 0; i < 2; i++) expect((await write(owner, ops)).error).toBeNull()
    expect((await owner.client.from('memories').select('title').eq('id', memory)).data).toEqual([{ title: 'The sea' }])
    expect((await owner.client.from('memory_photos').select('id').eq('id', photo)).data).toHaveLength(1)
    expect((await owner.client.from('sleep_records').select('minutes_by_hour').eq('sleep_date', '2027-01-15').single()).data!.minutes_by_hour).toEqual(Array(24).fill(30))
    expect((await owner.client.from('day_entries').select('mood_id,anxiety').eq('entry_date', '2027-01-16').single()).data).toEqual({ mood_id: 'low', anxiety: 4 })
  })

  it('leaves a receipt that only its owner can see', async () => {
    const batch = crypto.randomUUID()
    for (let i = 0; i < 2; i++) expect((await owner.client.rpc('apply_writes', { ops: [], batch })).error).toBeNull()
    expect((await owner.client.from('parting_receipts').select('id')).data).toContainEqual({ id: batch })
    expect((await stranger.client.from('parting_receipts').select('id').eq('id', batch)).data).toEqual([])
    expect((await anonClient().from('parting_receipts').select('id')).error).not.toBeNull()
  })

  it("cannot reach another person's entries, or be used signed out", async () => {
    await write(stranger, [{ table: 'memories', kind: 'update', key: { id: memory }, patch: { title: 'mine now' } }])
    await write(stranger, [{ table: 'memories', kind: 'remove', key: { id: memory } }])
    await write(stranger, [{ table: 'tasks', kind: 'insert', key: { id: crypto.randomUUID() }, patch: { user_id: owner.id, task_date: W, title: 'forged' } }])
    expect((await owner.client.from('memories').select('title').eq('id', memory)).data).toEqual([{ title: 'The sea' }])
    expect((await owner.client.from('tasks').select('id').eq('title', 'forged')).data).toEqual([])
    expect((await anonClient().rpc('apply_writes', { ops: [] })).error).not.toBeNull()
    expect((await write(owner, [{ table: 'pg_class', kind: 'remove', key: { oid: 1 } }])).error).not.toBeNull()
    expect((await write(owner, [{ table: 'memories', kind: 'remove', key: { id: memory } }])).error).toBeNull()
    expect((await owner.client.from('memories').select('id').eq('id', memory)).data).toEqual([])
  })
})

describe('store against the real database', () => {
  it('creates, patches, removes and restores rows', async () => {
    const store = new JournalStore(supabaseBackend(owner.client))
    store.save('day_entries', { entry_date: '2027-01-20' }, { mood_id: 'good' })
    store.save('day_entries', { entry_date: '2027-01-20' }, { anxiety: 2 })
    await store.flush()
    // A second device that never loaded the day changes another tracker.
    const phone = new JournalStore(supabaseBackend(owner.client))
    phone.save('day_entries', { entry_date: '2027-01-20' }, { water_glasses: 3 })
    await phone.flush()
    const { data } = await owner.client.from('day_entries').select('*').eq('entry_date', '2027-01-20').single()
    expect(data).toMatchObject({ mood_id: 'good', anxiety: 2, water_glasses: 3 })

    const id = crypto.randomUUID()
    store.create('tasks', { id, task_date: W, title: 'one', done: false, position: 1 })
    await store.flush()
    await owner.client.from('tasks').delete().eq('id', id)
    store.save('tasks', { id }, { title: 'still here' })
    await store.flush()
    expect((await owner.client.from('tasks').select('title').eq('id', id)).data).toEqual([{ title: 'still here' }])
    store.remove('tasks', { id })
    await store.flush()
    expect((await owner.client.from('tasks').select('id').eq('id', id)).data).toEqual([])
  })

  it('reads beyond the 1000 row limit', async () => {
    const rows = Array.from({ length: 1205 }, (_, i) => ({ text: `b${i}` }))
    expect((await stranger.client.from('bucket_items').insert(rows)).error).toBeNull()
    const read = await supabaseBackend(stranger.client).read('bucket_items', [])
    expect(new Set(read.map((r) => r[KEYS.bucket_items[0]!])).size).toBe(1205)
  })
})

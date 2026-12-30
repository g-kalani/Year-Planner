// Fills a separate LOCAL demo account with a lived-in January, for reviewing the design.
// Usage: node scripts/demo-account.mjs            Never touches any other account.
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { execSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'

const { API_URL, ANON_KEY, SERVICE_ROLE_KEY } = JSON.parse(execSync('npx supabase status -o json', { stdio: ['ignore', 'pipe', 'ignore'] }).toString())
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(API_URL)) throw new Error('Local only.')
const email = 'demo@journal.local', password = 'demo-journal-2027'
const admin = createClient(API_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })
const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 })
const old = list.users.find((u) => u.email === email)
if (old) await admin.auth.admin.deleteUser(old.id)
const { data: made, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
if (error) throw error
const uid = made.user.id
const db = createClient(API_URL, ANON_KEY, { auth: { persistSession: false } })
await db.auth.signInWithPassword({ email, password })
await db.rpc('ensure_journal_defaults')
const put = async (t, rows) => { const { error } = await db.from(t).insert(rows, { defaultToNull: false }); if (error) throw new Error(`${t}: ${error.message}`) }
const d = (n) => `2027-01-${String(n).padStart(2, '0')}`

// Pictures: small painted landscapes, drawn in a browser canvas.
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
const paint = async (area, w, h, sky, land, seed) => {
  const b64 = await page.evaluate(([w, h, sky, land, seed]) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d')
    const g = x.createLinearGradient(0, 0, 0, h); sky.forEach((s, i) => g.addColorStop(i / (sky.length - 1), s)); x.fillStyle = g; x.fillRect(0, 0, w, h)
    x.fillStyle = 'rgba(255,248,235,.85)'; x.beginPath(); x.arc(w * (0.25 + (seed % 5) / 9), h * 0.28, Math.min(w, h) * 0.08, 0, 7); x.fill()
    land.forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, h); const base = h * (0.52 + i * 0.13)
      for (let k = 0; k <= 40; k++) x.lineTo((w * k) / 40, base + Math.sin(k / (3 + i) + seed * (i + 1)) * h * 0.05 + Math.sin(k / 1.7 + seed) * h * 0.012); x.lineTo(w, h); x.fill() })
    return c.toDataURL('image/jpeg', 0.85).split(',')[1]
  }, [w, h, sky, land, seed])
  const path = `${uid}/${area}/${randomUUID()}.jpg`
  const { error } = await db.storage.from('journal').upload(path, Buffer.from(b64, 'base64'), { contentType: 'image/jpeg' })
  if (error) throw error
  return { path, width: w, height: h }
}
const P = [[['#c9d3d6', '#f0e2d2'], ['#9aa59a', '#6f7d6c', '#4b5a4e']], [['#e9c7a8', '#f3e3cf'], ['#b08f78', '#80665a']], [['#8b9bb0', '#d9c9c9'], ['#e9ebee', '#cfd6dd', '#aab6c2']], [['#d8b4ae', '#f2ddcb'], ['#8c8f73', '#666b52']], [['#b7c4c0', '#e8e4d6'], ['#7c8f8f', '#56696b']]]

const mood = 'okay good joyful good low okay good good joyful difficult low okay good joyful joyful good okay good'.split(' ')
await put('day_entries', mood.map((m, i) => ({ entry_date: d(i + 1), mood_id: m, anxiety: { joyful: 1, good: 2, okay: 3, low: 4, difficult: 5 }[m], health_id: 'well well tired energetic tired well sick sick tired in_pain well well energetic well tired well well energetic'.split(' ')[i],
  water_glasses: [6, 8, 4, 9, 3, 7][i % 6], water_target: 8 })))
const habitDays = { self_care: ['done', null, 'done', 'partial'], exercise: ['done', null, 'partial', null, 'done', 'missed'], meditation: ['done', 'done', null, 'done', 'partial'], outdoors: ['partial', 'done', 'done', null, 'missed', 'done', null] }
await put('habit_entries', Object.entries(habitDays).flatMap(([habit_id, states]) => mood.flatMap((_, i) => states[i % states.length] ? [{ entry_date: d(i + 1), habit_id, state: states[i % states.length] }] : [])))
const night = (from, to) => { const h = Array(24).fill(0); for (let t = from; t !== to; t = (t + 15) % 1440) h[Math.floor(t / 60)] += 15; return h }
const hm = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
await put('sleep_records', Array.from({ length: 18 }, (_, i) => { const a = (1335 + ((i * 45) % 150)) % 1440, b = 390 + ((i * 30) % 105); return { sleep_date: d(i + 1), slept_at: hm(a), woke_at: hm(b), minutes_by_hour: night(a, b) } }))
const tasks = { '2026-12-28': [['Clear the desk', 1]], '2026-12-30': [['Post thank-you letters', 1], ['Order film', 0]], '2027-01-01': [['Long walk by the river', 1], ['Write the welcome page', 1]], '2027-01-02': [['Call Grandma', 1], ['Take down the tree', 0]], '2027-01-03': [['Sunday Reset', 1]],
  '2027-01-11': [['Dentist at 10:30', 1], ['Finish chapter three and send it to Mira for comments', 0], ['Groceries', 1]], '2027-01-12': [['Yoga', 1], ['Pay the electricity bill', 0]], '2027-01-13': [['Lunch with Sam', 0]], '2027-01-14': [['Buy flowers', 1], ['Birthday tea at 4', 0]], '2027-01-15': [['Cinema', 0]], '2027-01-16': [['Bake bread', 0], ['Library', 0]] }
await put('tasks', Object.entries(tasks).flatMap(([task_date, l]) => l.map(([title, done], position) => ({ task_date, title, done: !!done, position }))))
await put('day_notes', [{ note_date: '2027-01-11', body: 'Frost on every window this morning.' }, { note_date: '2027-01-14', body: 'She loved the scarf.' }])
await put('week_pages', [{ week_start: '2027-01-11', focus: 'Do fewer things, slowly', notes: 'The new café on the corner has very good light for writing.', remember: 'Return the library books on Saturday.', reflection: 'A steadier week than the last one.' }])
await put('week_items', [['priority', 'Chapter three', 1], ['priority', 'Early nights', 0], ['reminder', 'Rent on the 15th', 0]].map(([kind, text, done], position) => ({ week_start: '2027-01-11', kind, text, done: !!done, position })))
await put('month_items', [['goal', 'Write three mornings a week', 1], ['goal', 'Swim twice', 0], ['priority', 'Rest before the new term', 0], ['look_forward', 'The concert on the 22nd', 0], ['look_forward', 'First snowdrops', 1], ['reminder', 'Renew passport', 0]].map(([kind, text, done], position) => ({ month_start: d(1), kind, text, done: !!done, position })))
await put('month_pages', [{ month_start: d(1), notes: 'Shorter days, warmer lamps.' }])
await put('events', [[14, "Mum's birthday", 'birthday'], [22, 'Concert', 'custom'], [6, 'Epiphany', 'holiday'], [14, 'Bakery pick-up', 'custom'], [14, 'Cake', 'custom']].map(([n, title, kind]) => ({ event_date: d(n), title, kind })))
await put('events', [{ event_date: '2027-06-12', title: 'Wedding of Ana and Leo', kind: 'milestone', notes: 'Book the train early' }])
await put('month_reflections', [{ month_start: d(1), prompt: 'favourite_memory', body: 'Walking home through the first snow, with nobody else about.' }, { month_start: d(1), prompt: 'learned', body: 'How to darn a sock.' }])
await put('gratitude_entries', [[18, 'A long phone call that went nowhere in particular.', 'heart'], [18, 'Soup.', null], [15, 'Sun on the kitchen table at breakfast.', 'sun'], [11, 'Mira read the draft the same evening.', 'star']].map(([n, body, marker]) => ({ entry_date: d(n), body, marker })))
await put('journal_texts', [{ key: 'welcome', body: 'This is the year of paying attention.\n\nWrite small things down. Keep the photographs. Be kind in the margins.' }])
await put('yearly_goals', [['personal', 'Read twenty-four books'], ['career', 'Finish the manuscript'], ['health', 'Swim every week'], ['financial', 'Three months of savings'], ['hobbies', 'Learn to draw birds'], ['experiences', 'See the northern lights']].map(([category, text], position) => ({ category, text, position })))
await put('bucket_items', [{ text: 'Sleep in a lighthouse', position: 1 }, { text: 'Bake a proper sourdough', done: true, done_on: d(16), position: 2 }, { text: 'Take the night train', position: 3 }])
await put('notes', [{ kind: 'brain_dump', title: 'Things on my mind', body: 'The boiler noise. Is it louder?\nAsk Sam about the summer.\nMaybe the second chapter should come first.' }, { kind: 'brain_dump', title: 'Names for the cat', body: 'Biscuit, Olive, Professor' }, { kind: 'general', title: 'Packing list', body: 'Boots\nCamera\nThe good scarf' }])

const c1 = await paint('covers', 400, 600, ...P[0], 2), c2 = await paint('covers', 400, 600, ...P[1], 4), s1 = await paint('covers', 400, 600, ...P[2], 1), s2 = await paint('covers', 400, 600, ...P[3], 3)
await put('books', [{ month_start: d(1), title: 'The Winter Book', author: 'Tove Jansson', cover_path: c1.path, started_on: d(2), finished_on: d(9), rating: 5, review: 'Quiet and exact. I want to read it every January.' }, { month_start: d(1), title: 'A Field Guide to Getting Lost', author: 'Rebecca Solnit', cover_path: c2.path, started_on: d(10), rating: 4 }, { month_start: d(1), title: 'Piranesi', author: 'Susanna Clarke', started_on: d(16) }])
await put('shows', [{ month_start: d(1), title: 'Detectorists', kind: 'tv', season: '1', episode: '4', poster_path: s1.path, watched_on: d(7), rating: 5, thoughts: 'Gentle and very funny.' }, { month_start: d(1), title: 'Paterson', kind: 'movie', poster_path: s2.path, watched_on: d(15), rating: 4 }, { month_start: d(1), title: 'Local Hero', kind: 'movie', watched_on: d(17) }])
await browser.close()

const { autoPlace } = await import('../src/lib/collage.ts')
let n = 7; const random = () => (n = (n * 16807) % 2147483647) / 2147483647
const browser2 = await chromium.launch({ channel: 'chrome' })
const page2 = await browser2.newPage(); page.evaluate = page2.evaluate.bind(page2)
const shots = []
for (const [i, [w, h]] of [[1200, 800], [800, 1100], [900, 900], [1200, 800], [800, 1050], [1100, 760], [900, 900]].entries()) shots.push(await paint('memories', w, h, ...P[i % 5], i + 1))
const lay = autoPlace(shots, [], random)
const memories = [[2, 'By the river', 'New Year walk', 'We went as far as the old bridge and turned back when the light did.'], [8, 'First snow', 'Snow at last', ''], [14, "Mum's birthday", 'Tea for six', ''], [17, 'Morning light', '', '']].map(([day, title, caption, description]) => ({ id: randomUUID(), memory_date: d(day), title, caption, description }))
await put('memories', memories)
await put('memory_photos', shots.map((s, i) => ({ ...s, ...lay[i], memory_id: memories[[0, 0, 1, 1, 1, 2, 3][i]].id })))
const board = []
for (const [i, [w, h]] of [[1000, 700], [700, 1000], [900, 900], [1000, 700]].entries()) board.push(await paint('vision', w, h, ...P[(i + 2) % 5], i + 9))
const lay2 = autoPlace(board, [], random)
await put('vision_images', board.map((s, i) => ({ ...s, ...lay2[i], caption: ['A house near water', 'More walking', '', 'Slow mornings'][i] })))
await browser2.close()
console.log(`Demo account ready: ${email} / ${password}`)

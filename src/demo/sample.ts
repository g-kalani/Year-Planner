/** An invented January, for the demo journal. The people, events and pictures in it are not real. */
import type { CheckState, TableName, Tables } from '../data/schema'
import type { Row } from '../data/store'
import { autoPlace } from '../lib/collage'
import { fillHours } from '../lib/sleep'
import { painting } from './paintings'

const d = (day: number) => `2027-01-${String(day).padStart(2, '0')}`
const JANUARY = d(1), WEEK = d(11), LAST = 14
const days = Array.from({ length: LAST }, (_, i) => i + 1)
const time = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

/** Rows are listed in order, so each is a little younger than the one before. */
let made = 0
const row = (day = 1) => ({ id: `demo-${++made}`, created_at: `${d(day)}T08:00:${String(made % 60).padStart(2, '0')}.${String(made).padStart(3, '0')}Z` })
const level = ([id, label, colour]: string[], i: number) => ({ id: id!, label: label!, colour: colour!, position: i + 1 })

const MOODS = 'okay good joyful good low okay good good joyful difficult low okay good joyful'.split(' ')
const HEALTH = 'well well tired energetic tired well sick sick tired in_pain well well energetic well'.split(' ')
const ANXIETY: Record<string, number> = { joyful: 1, good: 2, okay: 3, low: 4, difficult: 5 }
/** Patterns that repeat through the days. */
const HABITS: Record<string, (CheckState | null)[]> = {
  self_care: ['done', null, 'done', 'partial'],
  exercise: ['done', null, 'partial', null, 'done', 'missed'],
  meditation: ['done', 'done', null, 'done', 'partial'],
  outdoors: ['partial', 'done', 'done', null, 'missed', 'done', null],
}

export function sampleTables(): Record<TableName, Row[]> {
  made = 0
  let seed = 7
  const random = () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647
  const pictures = (sizes: [number, number][], first: number) => {
    const painted = sizes.map(([width, height], i) => ({ path: painting(width, height, first + i), width, height }))
    const places = autoPlace(painted, [], random)
    return painted.map((p, i) => ({ ...row(), ...p, ...places[i]! }))
  }
  const cover = (n: number) => painting(400, 600, n)

  const memories: Tables['memories'][] = [
    { ...row(2), memory_date: d(2), title: 'By the river', caption: 'New Year walk', description: 'We went as far as the old bridge and turned back when the light did.' },
    { ...row(8), memory_date: d(8), title: 'First snow', caption: 'Snow at last', description: '' },
    { ...row(13), memory_date: d(13), title: 'Morning light', caption: '', description: '' },
    { ...row(14), memory_date: d(14), title: "Mum's birthday", caption: 'Tea for six', description: '' },
  ]
  const shots = pictures([[1200, 800], [800, 1100], [900, 900], [1200, 800], [800, 1050], [1100, 760], [900, 900]], 1)
  const task = (task_date: string, ...list: [title: string, done?: boolean][]): Tables['tasks'][] =>
    list.map(([title, done = false], position) => ({ ...row(), task_date, title, done, position, dropped: false }))

  const tables: { [T in TableName]: Tables[T][] } = {
    settings: [{ user_id: 'demo', anxiety_max: 5, water_target: 8, hidden_sections: [], last_backup_at: null }],
    mood_levels: [['joyful', 'Joyful', '#F0C05F'], ['good', 'Good', '#9DB685'], ['okay', 'Okay', '#F1DDB0'], ['low', 'Low', '#9FBFCB'], ['difficult', 'Difficult', '#8C6A8A']].map(level),
    health_levels: [['well', 'Well', '#A9C191'], ['tired', 'Tired', '#BDB4DA'], ['sick', 'Sick', '#E3A876'], ['in_pain', 'In pain', '#C0604F'], ['energetic', 'Energetic', '#F3C95F']].map(level),
    habits: ([['mood', 'Mood', 'mood'], ['anxiety', 'Anxiety', 'anxiety'], ['health', 'Health', 'health'], ['self_care', 'Self-care', 'check'], ['exercise', 'Exercise', 'check'], ['meditation', 'Meditation', 'check'], ['outdoors', 'Walk / outdoors', 'check'], ['water', 'Water', 'water']] as const)
      .map(([id, label, kind], i) => ({ id, label, kind, position: i + 1, hidden: false })),
    day_entries: days.map((n, i) => ({
      entry_date: d(n), mood_id: MOODS[i]!, anxiety: ANXIETY[MOODS[i]!]!, health_id: HEALTH[i]!,
      water_glasses: n === LAST ? 5 : [6, 8, 4, 9, 3, 7][i % 6]!, water_target: 8,
    })),
    habit_entries: Object.entries(HABITS).flatMap(([habit_id, pattern]) => days.flatMap((n, i) => {
      const state = pattern[i % pattern.length]
      return state ? [{ entry_date: d(n), habit_id, state }] : []
    })),
    sleep_records: days.map((n, i) => {
      const slept_at = time(1335 + ((i * 45) % 150)), woke_at = time(390 + ((i * 30) % 105))
      return { sleep_date: d(n), slept_at, woke_at, minutes_by_hour: fillHours(slept_at, woke_at), adjusted: false }
    }),
    task_repeats: [{ ...row(), title: 'Water the plants', weekdays: [0, 3], month_day: null, starts_on: d(LAST), ends_on: null }],
    tasks: [
      ...task('2026-12-28', ['Clear the desk', true]),
      ...task('2026-12-30', ['Post thank-you letters', true], ['Order film', true]),
      ...task(d(1), ['Long walk by the river', true], ['Write the welcome page', true]),
      ...task(d(2), ['Call Grandma', true], ['Take down the tree']),
      ...task(d(3), ['Sunday Reset', true]),
      ...task(d(6), ['Buy new running shoes', true]),
      ...task(d(11), ['Dentist at 10:30', true], ['Finish chapter three and send it to Mira for comments'], ['Groceries', true]),
      ...task(d(12), ['Yoga', true], ['Pay the electricity bill']),
      ...task(d(13), ['Lunch with Sam', true]),
      ...task(d(14), ['Buy flowers', true], ['Birthday tea at 4']),
      ...task(d(15), ['Cinema']),
      ...task(d(16), ['Bake bread'], ['Library']),
    ],
    day_notes: [{ note_date: d(11), body: 'Frost on every window this morning.' }, { note_date: d(14), body: 'She loved the scarf.' }],
    week_pages: [
      { week_start: d(4), focus: 'Settle back in', notes: '', remember: '', reflection: 'Slow to start, and that was fine.' },
      { week_start: WEEK, focus: 'Do fewer things, slowly', notes: 'The new café on the corner has very good light for writing.', remember: 'Return the library books on Saturday.', reflection: '' },
    ],
    week_items: ([['priority', 'Chapter three', true], ['priority', 'Early nights', false], ['reminder', 'Rent on the 15th', false]] as const)
      .map(([kind, text, done], position) => ({ ...row(), week_start: WEEK, kind, text, done, position })),
    month_pages: [{ month_start: JANUARY, quote: null, notes: 'Shorter days, warmer lamps.' }],
    month_items: ([['goal', 'Write three mornings a week', true], ['goal', 'Swim twice', false], ['priority', 'Rest before the new term', false], ['look_forward', 'The concert on the 22nd', false], ['look_forward', 'First snowdrops', true], ['reminder', 'Renew passport', false]] as const)
      .map(([kind, text, done], position) => ({ ...row(), month_start: JANUARY, kind, text, done, position })),
    month_reflections: [
      { month_start: JANUARY, prompt: 'favourite_memory', body: 'Walking home through the first snow, with nobody else about.' },
      { month_start: JANUARY, prompt: 'learned', body: 'How to darn a sock.' },
    ],
    gratitude_entries: ([[5, 'Soup.', null], [8, 'Snow, and nowhere to be.', 'leaf'], [11, 'Mira read the draft the same evening.', 'star'], [13, 'Sun on the kitchen table at breakfast.', 'sun'], [14, 'A long phone call that went nowhere in particular.', 'heart']] as const)
      .map(([day, body, marker]) => ({ ...row(day), entry_date: d(day), body, marker })),
    books: [
      { ...row(), month_start: JANUARY, title: 'The Winter Book', author: 'Tove Jansson', cover_path: cover(2), started_on: d(2), finished_on: d(9), rating: 5, review: 'Quiet and exact. I want to read it every January.' },
      { ...row(), month_start: JANUARY, title: 'Piranesi', author: 'Susanna Clarke', cover_path: cover(4), started_on: d(10), finished_on: null, rating: null, review: '' },
    ],
    shows: [
      { ...row(), month_start: JANUARY, title: 'Detectorists', kind: 'tv', poster_path: cover(6), watched_on: d(7), rating: 5, thoughts: 'Gentle and very funny.', season: '1', episode: '4' },
      { ...row(), month_start: JANUARY, title: 'Paterson', kind: 'movie', poster_path: cover(8), watched_on: d(9), rating: 4, thoughts: '', season: '', episode: '' },
    ],
    events: ([[d(6), 'Epiphany', 'holiday', ''], [d(14), "Mum's birthday", 'birthday', ''], [d(22), 'Concert', 'custom', ''], ['2027-06-12', 'Wedding of Ana and Leo', 'milestone', 'Book the train early']] as const)
      .map(([event_date, title, kind, notes]) => ({ ...row(), event_date, title, kind, notes })),
    yearly_goals: ([['personal', 'Read twenty-four books'], ['career', 'Finish the manuscript'], ['health', 'Swim every week'], ['financial', 'Three months of savings'], ['hobbies', 'Learn to draw birds'], ['experiences', 'See the northern lights']] as const)
      .map(([category, text], position) => ({ ...row(), category, text, done: false, position })),
    bucket_items: [
      { ...row(), text: 'Sleep in a lighthouse', done: false, done_on: null, position: 1 },
      { ...row(), text: 'Bake a proper sourdough', done: true, done_on: d(10), position: 2 },
      { ...row(), text: 'Take the night train', done: false, done_on: null, position: 3 },
    ],
    journal_texts: [{ key: 'welcome', body: 'This is the year of paying attention.\n\nWrite small things down. Keep the photographs. Be kind in the margins.' }],
    notes: [
      { ...row(4), kind: 'brain_dump', title: 'Names for the cat', body: 'Biscuit, Olive, Professor' },
      { ...row(12), kind: 'brain_dump', title: 'Things on my mind', body: 'The boiler noise. Is it louder?\nAsk Sam about the summer.\nMaybe the second chapter should come first.' },
      { ...row(9), kind: 'general', title: 'Packing list', body: 'Boots\nCamera\nThe good scarf' },
    ],
    vision_images: pictures([[1000, 700], [700, 1000], [900, 900], [1000, 700]], 9).map((p, i) => ({ ...p, caption: ['A house near water', 'More walking', '', 'Slow mornings'][i]! })),
    memories,
    memory_photos: shots.map((p, i) => ({ ...p, memory_id: memories[[0, 0, 1, 1, 1, 2, 3][i]!]!.id })),
    reset_items: ([['space', 'Organise my space'], ['prepare', 'Prepare for the upcoming week'], ['review', 'Review unfinished tasks'], ['priorities', 'Plan my priorities'], ['personal', 'Personal reset']] as const)
      .map(([id, label], i) => ({ id, label, position: i + 1, archived: false })),
    reset_checks: [{ week_start: d(4), item_id: 'space', done: true }, { week_start: d(4), item_id: 'review', done: true }],
  }
  return tables as unknown as Record<TableName, Row[]>
}

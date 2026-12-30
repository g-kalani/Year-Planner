/** Row types and primary keys. Mirrors supabase/migrations and docs/02. */
import type { Decoration } from '../lib/collage'
import type { ISODate } from '../lib/dates'

interface Stamps { user_id?: string; created_at?: string; updated_at?: string }

export interface Settings extends Stamps { user_id: string; anxiety_max: number; /** Glasses a day. */ water_target: number; /** Ids from config/sections.ts. */ hidden_sections?: string[]; last_backup_at?: string | null }
/** One choice on a palette: a mood, or a state of health. */
export interface Level extends Stamps { id: string; label: string; colour: string; position: number }
export type HabitKind = 'mood' | 'anxiety' | 'health' | 'water' | 'check'
/** One column of the habit tracker. Entries of kind `check` are in habit_entries, the rest in day_entries. */
export interface Habit extends Stamps { id: string; label: string; kind: HabitKind; position: number; hidden: boolean }
export type CheckState = 'done' | 'partial' | 'missed'
export interface HabitEntry extends Stamps { entry_date: ISODate; habit_id: string; state: CheckState }
export interface DayEntry extends Stamps {
  entry_date: ISODate
  mood_id: string | null
  anxiety: number | null
  health_id: string | null
  water_glasses: number | null
  water_target: number | null
}
export interface SleepRecord extends Stamps {
  sleep_date: ISODate
  slept_at: string | null
  woke_at: string | null
  minutes_by_hour: number[]
  adjusted: boolean
}
export interface Task extends Stamps { id: string; task_date: ISODate; title: string; done: boolean; position: number; /** Taken away from this day. Only repeating tasks need to remember it. */ dropped?: boolean }
/** A rule for a task that comes back. The days it falls on are worked out in lib/repeats.ts. */
export interface TaskRepeat extends Stamps { id: string; title: string; /** 0 is Monday. */ weekdays: number[]; month_day: number | null; starts_on: ISODate; ends_on: ISODate | null }
export interface DayNote extends Stamps { note_date: ISODate; body: string }
export interface WeekPage extends Stamps { week_start: ISODate; focus: string; notes: string; remember: string; reflection: string }
export interface WeekItem extends Stamps { id: string; week_start: ISODate; kind: 'priority' | 'reminder'; text: string; done: boolean; position: number }
export interface MonthPage extends Stamps { month_start: ISODate; quote: string | null; notes: string }
export type MonthItemKind = 'goal' | 'priority' | 'look_forward' | 'reminder'
export interface MonthItem extends Stamps { id: string; month_start: ISODate; kind: MonthItemKind; text: string; done: boolean; position: number }
export interface MonthReflection extends Stamps { month_start: ISODate; prompt: string; body: string }
export type Marker = 'sun' | 'leaf' | 'heart' | 'star'
export interface Gratitude extends Stamps { id: string; entry_date: ISODate; body: string; marker: Marker | null }
export interface Book extends Stamps {
  id: string; month_start: ISODate; title: string; author: string; cover_path: string | null
  started_on: ISODate | null; finished_on: ISODate | null; rating: number | null; review: string
}
export interface Show extends Stamps {
  id: string; month_start: ISODate; title: string; kind: 'movie' | 'tv'; poster_path: string | null
  watched_on: ISODate | null; rating: number | null; thoughts: string; season: string; episode: string
}
export type EventKind = 'birthday' | 'anniversary' | 'holiday' | 'milestone' | 'custom'
export interface JournalEvent extends Stamps { id: string; event_date: ISODate; title: string; kind: EventKind; notes: string }
export type GoalCategory = 'personal' | 'career' | 'health' | 'financial' | 'hobbies' | 'experiences'
export interface YearlyGoal extends Stamps { id: string; category: GoalCategory; text: string; done: boolean; position: number }
export interface BucketItem extends Stamps { id: string; text: string; done: boolean; done_on: ISODate | null; position: number }
export interface JournalText extends Stamps { key: 'cover_subtitle' | 'welcome' | 'letter'; body: string }
export type NoteKind = 'brain_dump' | 'general'
export interface Note extends Stamps { id: string; kind: NoteKind; title: string; body: string }
export interface PictureRow extends Stamps {
  id: string; path: string; width: number; height: number
  sheet: number; x: number; y: number; w: number; rotation: number; z: number; decoration: Decoration
}
export interface VisionImage extends PictureRow { caption: string }
export interface Memory extends Stamps { id: string; memory_date: ISODate; title: string; caption: string; description: string }
export interface MemoryPhoto extends PictureRow { memory_id: string }
export interface ResetItem extends Stamps { id: string; label: string; position: number; archived: boolean }
export interface ResetCheck extends Stamps { week_start: ISODate; item_id: string; done: boolean }

export interface Tables {
  settings: Settings
  mood_levels: Level
  health_levels: Level
  habits: Habit
  day_entries: DayEntry
  habit_entries: HabitEntry
  sleep_records: SleepRecord
  task_repeats: TaskRepeat
  tasks: Task
  day_notes: DayNote
  week_pages: WeekPage
  week_items: WeekItem
  month_pages: MonthPage
  month_items: MonthItem
  month_reflections: MonthReflection
  gratitude_entries: Gratitude
  books: Book
  shows: Show
  events: JournalEvent
  yearly_goals: YearlyGoal
  bucket_items: BucketItem
  journal_texts: JournalText
  notes: Note
  vision_images: VisionImage
  memories: Memory
  memory_photos: MemoryPhoto
  reset_items: ResetItem
  reset_checks: ResetCheck
}
export type TableName = keyof Tables

/**
 * Primary key columns, without user_id (row level security scopes every query to the owner).
 * Listed parents first, which is also the order used by restore.
 */
export const KEYS: { [T in TableName]: readonly (keyof Tables[T] & string)[] } = {
  settings: ['user_id'],
  mood_levels: ['id'],
  health_levels: ['id'],
  habits: ['id'],
  day_entries: ['entry_date'],
  habit_entries: ['entry_date', 'habit_id'],
  sleep_records: ['sleep_date'],
  task_repeats: ['id'],
  tasks: ['id'],
  day_notes: ['note_date'],
  week_pages: ['week_start'],
  week_items: ['id'],
  month_pages: ['month_start'],
  month_items: ['id'],
  month_reflections: ['month_start', 'prompt'],
  gratitude_entries: ['id'],
  books: ['id'],
  shows: ['id'],
  events: ['id'],
  yearly_goals: ['id'],
  bucket_items: ['id'],
  journal_texts: ['key'],
  notes: ['id'],
  vision_images: ['id'],
  memories: ['id'],
  memory_photos: ['id'],
  reset_items: ['id'],
  reset_checks: ['week_start', 'item_id'],
}
export const TABLE_NAMES = Object.keys(KEYS) as TableName[]

/** Tables whose database primary key begins with user_id. The others use a plain uuid. */
const OWNER_KEYED: readonly TableName[] = [
  'mood_levels', 'health_levels', 'habits', 'day_entries', 'habit_entries', 'sleep_records', 'day_notes', 'week_pages', 'month_pages',
  'month_reflections', 'journal_texts', 'reset_items', 'reset_checks',
]
export const isOwnerKeyed = (table: TableName) => OWNER_KEYED.includes(table)

/** The columns PostgREST should treat as the conflict target. */
export const conflictTarget = (table: TableName) =>
  (isOwnerKeyed(table) ? ['user_id', ...KEYS[table]] : KEYS[table]).join(',')

/** Columns holding storage paths. */
export const PATH_COLUMNS: Partial<Record<TableName, string>> = {
  books: 'cover_path',
  shows: 'poster_path',
  vision_images: 'path',
  memory_photos: 'path',
}

import type { SupabaseClient } from '@supabase/supabase-js'
import { JOURNAL_YEAR } from '../config/journal'
import { conflictTarget, PATH_COLUMNS, TABLE_NAMES, type TableName } from '../data/schema'
import type { Backend, Row } from '../data/store'
import { BUCKET } from './supabase'
import { readZip, zipWriter } from './zip'

const FORMAT = `journal-${JOURNAL_YEAR}`
/** 2: habits as rows, water in glasses. 3: repeating tasks, hidden sections. */
const VERSION = 3

export interface Backup {
  format: string
  version: number
  exported_at: string
  tables: Record<TableName, Row[]>
}
type Report = (message: string) => void

export async function collect(backend: Backend): Promise<Backup> {
  const tables = {} as Backup['tables']
  for (const table of TABLE_NAMES) tables[table] = await backend.read(table, [])
  return { format: FORMAT, version: VERSION, exported_at: new Date().toISOString(), tables }
}

export const picturePaths = (backup: Backup): string[] =>
  Object.entries(PATH_COLUMNS).flatMap(([table, column]) => backup.tables[table as TableName].map((r) => r[column]).filter((p): p is string => typeof p === 'string'))

export const toJSONFile = (backup: Backup) => new Blob([JSON.stringify(backup, null, 1)], { type: 'application/json' })

/** The JSON plus every picture. Fails rather than leaving pictures out silently. */
export async function toZipFile(backup: Backup, client: SupabaseClient, report: Report): Promise<Blob> {
  const zip = zipWriter()
  zip.text('journal.json', JSON.stringify(backup))
  const paths = picturePaths(backup)
  let done = 0
  const missing: string[] = []
  const queue = [...paths]
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let path = queue.shift(); path; path = queue.shift()) {
      const { data } = await client.storage.from(BUCKET).download(path)
      if (data) zip.file(`pictures/${path.split('/').slice(1).join('/')}`, new Uint8Array(await data.arrayBuffer()))
      else missing.push(path)
      report(`Collecting pictures, ${++done} of ${paths.length}`)
    }
  }))
  if (missing.length) throw new Error(`${missing.length} of ${paths.length} pictures could not be read, so no file was made. Try again.`)
  return zip.finish()
}

export interface ReadBackup { backup: Backup; pictures: Map<string, Blob> }

/** Version 1 kept self-care and exercise as columns, water in millilitres, and health as done / partly / not done. */
export function upgradeFromFirst(backup: Backup) {
  const glassOf = Number(backup.tables.settings?.[0]?.water_glass_ml ?? 250)
  const glasses = (ml: unknown, min: number, max: number) => typeof ml === 'number' ? Math.min(max, Math.max(min, Math.round(ml / glassOf))) : null
  backup.tables.habit_entries = []
  backup.tables.day_entries = (backup.tables.day_entries ?? []).map(({ health: _health, self_care, exercise, water_ml, water_target_ml, ...day }) => {
    for (const [habit_id, done] of Object.entries({ self_care, exercise })) {
      if (typeof done === 'boolean') backup.tables.habit_entries.push({ entry_date: day.entry_date, habit_id, state: done ? 'done' : 'missed' })
    }
    return { ...day, health_id: null, water_glasses: glasses(water_ml, 0, 60), water_target: glasses(water_target_ml, 1, 40) }
  })
  backup.tables.settings = (backup.tables.settings ?? []).map(({ water_target_ml, water_glass_ml: _glass, ...rest }) => ({ ...rest, water_target: glasses(water_target_ml, 1, 40) ?? 8 }))
  backup.version = 2
}

/** Reads and checks a file before anything is written. */
export async function readBackup(file: Blob): Promise<ReadBackup> {
  const start = new Uint8Array(await file.slice(0, 2).arrayBuffer())
  const pictures = new Map<string, Blob>()
  let text: string
  if (start[0] === 0x50 && start[1] === 0x4b) {
    const files = await readZip(file)
    const journal = files.get('journal.json')
    if (!journal) throw new Error('This ZIP file does not contain a journal.')
    text = await journal.text()
    for (const [name, data] of files) if (name.startsWith('pictures/')) pictures.set(name.slice('pictures/'.length), data)
  } else text = await file.text()

  let backup: Backup
  try { backup = JSON.parse(text) } catch { throw new Error('This file could not be read as a journal backup.') }
  if (backup?.format !== FORMAT || typeof backup.tables !== 'object') throw new Error('This file is not a backup of this journal.')
  if (backup.version > VERSION) throw new Error('This backup was made by a newer version of the journal.')
  if (TABLE_NAMES.some((t) => !Array.isArray(backup.tables[t] ?? []))) throw new Error('This backup is damaged.')
  if (backup.version === 1) upgradeFromFirst(backup)
  return { backup, pictures }
}

export const countEntries = (backup: Backup) => TABLE_NAMES.reduce((n, t) => n + (backup.tables[t]?.length ?? 0), 0)

const TYPES: Record<string, string> = { jpg: 'image/jpeg', webp: 'image/webp', png: 'image/png' }

/** Merges a backup into the signed-in account. Rows with the same key are replaced, nothing is deleted. */
export async function restore({ backup, pictures }: ReadBackup, client: SupabaseClient, user: string, report: Report): Promise<void> {
  let done = 0
  for (const [name, data] of pictures) {
    report(`Restoring pictures, ${++done} of ${pictures.size}`)
    const contentType = TYPES[name.split('.').pop() ?? ''] ?? 'image/jpeg'
    const { error } = await client.storage.from(BUCKET).upload(`${user}/${name}`, data.slice(0, data.size, contentType), { upsert: true, contentType })
    if (error) throw new Error(`A picture could not be restored (${error.message}). It is safe to try again.`)
  }
  for (const table of TABLE_NAMES) {
    const column = PATH_COLUMNS[table]
    const rows = (backup.tables[table] ?? []).map((r) => {
      const path = column ? r[column] : null
      return { ...r, user_id: user, ...(column && typeof path === 'string' ? { [column]: [user, ...path.split('/').slice(1)].join('/') } : {}) }
    })
    for (let i = 0; i < rows.length; i += 500) {
      report(`Restoring entries (${table.replaceAll('_', ' ')})`)
      const { error } = await client.from(table).upsert(rows.slice(i, i + 500), { onConflict: conflictTarget(table) })
      if (error) throw new Error(`Restoring stopped at ${table.replaceAll('_', ' ')} (${error.message}). Nothing was deleted, and it is safe to try again.`)
    }
  }
}

export function download(file: Blob, name: string) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

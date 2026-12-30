/** Stands in for the database while the demo is open. Everything stays in this tab's memory. */
import { KEYS, type TableName } from '../data/schema'
import { BackendError, type Backend, type Condition, type Key, type Row } from '../data/store'
import { sampleTables } from './sample'

let tables: Record<TableName, Row[]> = sampleTables()

export function startAfresh() { tables = sampleTables() }

/** What the database does with rows that belong to a removed one. */
const LINKS: Partial<Record<TableName, { table: TableName; column: string; cascade?: boolean }>> = {
  mood_levels: { table: 'day_entries', column: 'mood_id' },
  health_levels: { table: 'day_entries', column: 'health_id' },
  habits: { table: 'habit_entries', column: 'habit_id' },
  memories: { table: 'memory_photos', column: 'memory_id', cascade: true },
  reset_items: { table: 'reset_checks', column: 'item_id', cascade: true },
}

const fits = (row: Row, [column, op, value]: Condition) => {
  const v = row[column] as string | number | boolean | null | undefined
  if (v === null || v === undefined) return false
  return op === 'eq' ? v === value : op === 'gte' ? v >= value : v <= value
}
const has = (row: Row, key: Key) => Object.entries(key).every(([column, value]) => row[column] === value)

export const demoBackend: Backend = {
  async read(table, where) {
    return tables[table].filter((row) => where.every((c) => fits(row, c))).map((row) => ({ ...row }))
  },
  async write(table, key, patch, full) {
    const old = tables[table].find((row) => has(row, key))
    if (old) Object.assign(old, patch)
    else tables[table].push({ ...full, ...patch, ...key })
  },
  async remove(table, key) {
    const link = LINKS[table]
    if (link) {
      const belongs = (row: Row) => row[link.column] === key[KEYS[table][0]!]
      if (link.cascade) tables[link.table] = tables[link.table].filter((row) => !belongs(row))
      else if (tables[link.table].some(belongs)) throw new BackendError('This is still used by other entries, so it cannot be removed.', true)
    }
    tables[table] = tables[table].filter((row) => !has(row, key))
  },
}

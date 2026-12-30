import type { SupabaseClient } from '@supabase/supabase-js'
import { conflictTarget, KEYS, type TableName } from './schema'
import { BackendError, type Backend, type Condition, type Key, type Row } from './store'

const PAGE = 1000

interface Failure { message: string; code?: string }

/** Turns a database refusal into words, and decides whether trying again could help. */
export function toBackendError(error: Failure, status: number, removing = false): BackendError {
  const code = error.code ?? ''
  // 401 means the session has lapsed: keep the change until the owner signs in again.
  const refused = status !== 401 && (/^(22|23|42)/.test(code) || (status >= 400 && status < 500 && ![408, 429].includes(status)))
  const message =
    code === '23503' ? (removing ? 'This is still used by other entries, so it cannot be removed.' : 'This belongs to something the journal no longer has, so it could not be saved.')
    : code === '23514' || code.startsWith('22') ? 'One of the values is outside what the journal accepts.'
    : code === '42501' ? 'This account is not allowed to change that entry.'
    : error.message || 'The journal could not be reached.'
  return new BackendError(message, refused)
}

export function supabaseBackend(client: SupabaseClient): Backend {
  return {
    async read(table: TableName, where: readonly Condition[]) {
      const rows: Row[] = []
      for (let from = 0; ; from += PAGE) {
        let query = client.from(table).select('*')
        for (const [column, op, value] of where) query = query.filter(column, op, value)
        for (const column of KEYS[table]) query = query.order(column)
        const { data, error, status } = await query.range(from, from + PAGE - 1)
        if (error) throw toBackendError(error, status)
        rows.push(...(data as Row[]))
        if (data.length < PAGE) return rows
      }
    },

    async write(table, key, patch, full, isNew) {
      if (!isNew) {
        const { data, error, status } = await client.from(table).update(patch).match(key).select(KEYS[table].join(','))
        if (error) throw toBackendError(error, status)
        if (data.length > 0) return
        // The row disappeared, for example deleted on another device. Keep the writing: put it back whole.
      }
      const row = { ...full, ...patch, ...key }
      const { error, status } = await client.from(table).upsert(isNew ? { ...patch, ...key } : row, { onConflict: conflictTarget(table) })
      if (error) throw toBackendError(error, status)
    },

    async remove(table, key: Key) {
      const { error, status } = await client.from(table).delete().match(key)
      if (error) throw toBackendError(error, status, true)
    },
  }
}

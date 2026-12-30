import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isConfigured = Boolean(url && key)
export const BUCKET = 'journal'

export const supabase = createClient(url || 'http://not-configured.invalid', key || 'not-configured', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
})

let token: string | undefined
export const rememberToken = (t: string | undefined) => { token = t }

/** Browsers let a request outlive its page only up to 64 kB. */
export const PARTING_LIMIT = 60_000

/** Sends pending edits as the page closes. Plain fetch, because there is no time left to wait for anything. */
export function sendParting(body: string) {
  if (!token) return
  void fetch(`${url}/rest/v1/rpc/apply_writes`, {
    method: 'POST', body, keepalive: new Blob([body]).size < PARTING_LIMIT,
    headers: { apikey: key!, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  }).catch(() => undefined)
}

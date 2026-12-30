import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { execSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'

interface Stack { url: string; anon: string; service: string }

/** Keys of the local stack. Refuses anything that is not on this computer. */
export function localStack(): Stack {
  const cached = process.env.JOURNAL_TEST_STACK
  if (cached) return JSON.parse(cached) as Stack
  const s = JSON.parse(execSync('npx supabase status -o json', { stdio: ['ignore', 'pipe', 'ignore'] }).toString())
  if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(s.API_URL)) throw new Error('Tests only run against a local database.')
  const stack = { url: s.API_URL, anon: s.ANON_KEY, service: s.SERVICE_ROLE_KEY }
  process.env.JOURNAL_TEST_STACK = JSON.stringify(stack)
  return stack
}

const quiet = { auth: { persistSession: false, autoRefreshToken: false } }
export const anonClient = () => createClient(localStack().url, localStack().anon, quiet)
export const adminClient = () => createClient(localStack().url, localStack().service, quiet)

export interface TestUser { id: string; email: string; password: string; client: SupabaseClient; remove(): Promise<void> }

/** A throwaway account, so suites never share data with each other or with the owner's journal. */
export async function createTestUser(): Promise<TestUser> {
  const email = `test-${randomUUID()}@journal.test`
  const password = `pw-${randomUUID()}`
  const admin = adminClient()
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  if (error) throw error
  const client = anonClient()
  const signIn = await client.auth.signInWithPassword({ email, password })
  if (signIn.error) throw signIn.error
  const id = data.user.id
  return {
    id, email, password, client,
    async remove() {
      const { data: folders } = await admin.storage.from('journal').list(id)
      for (const folder of folders ?? []) {
        const { data: files } = await admin.storage.from('journal').list(`${id}/${folder.name}`, { limit: 1000 })
        if (files?.length) await admin.storage.from('journal').remove(files.map((f) => `${id}/${folder.name}/${f.name}`))
      }
      await admin.auth.admin.deleteUser(id)
    },
  }
}

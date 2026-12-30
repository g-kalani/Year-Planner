// Writes .env.local for the local Supabase stack and creates the local login.
// Usage: npm run local:setup [-- email password]
import { createClient } from '@supabase/supabase-js'
import { execSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const [email = 'me@journal.local', password = 'open-the-journal-2027'] = process.argv.slice(2)
const status = JSON.parse(execSync('npx supabase status -o json', { stdio: ['ignore', 'pipe', 'ignore'] }).toString())
const { API_URL: url, ANON_KEY: anon, SERVICE_ROLE_KEY: service } = status
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) throw new Error('This script is for the local stack only.')

const env = `VITE_SUPABASE_URL=${url}\nVITE_SUPABASE_ANON_KEY=${anon}\n`
if (existsSync('.env.local') && readFileSync('.env.local', 'utf8') !== env) {
  console.log('.env.local already exists with other values; leaving it alone.')
} else {
  writeFileSync('.env.local', env)
}

const admin = createClient(url, service, { auth: { persistSession: false } })
const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
if (error && error.code !== 'email_exists') throw error
console.log(error ? `The account ${email} already exists.` : `Local login created.\n  Email:    ${email}\n  Password: ${password}`)

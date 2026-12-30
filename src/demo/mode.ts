/**
 * The demo journal, open to anyone. It is not an account: its details are known to this page only, and
 * never reach the database. A real account with a public password could be taken over or filled up by
 * whoever talks to the database directly. The entries live in this tab, and a reload starts them afresh.
 */
import { pinToday } from '../lib/dates'

export const DEMO_EMAIL = 'demo@example.com'
export const DEMO_PASSWORD = 'demo-2027'
/** In the demo it is always this day, in the middle of the sample entries. */
export const DEMO_DAY = '2027-01-14'
export const DEMO_VISIT = { user: { id: 'demo', email: DEMO_EMAIL } }

const FLAG = 'journal-demo'
let on = false
try { on = sessionStorage.getItem(FLAG) === 'on' } catch { /* Storage is forbidden: a reload then leaves the demo. */ }
if (on) pinToday(DEMO_DAY)

export const isDemo = () => on
export const isDemoLogin = (email: string, password: string) => email.toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD

export function setDemo(next: boolean) {
  on = next
  pinToday(next ? DEMO_DAY : null)
  try {
    if (next) sessionStorage.setItem(FLAG, 'on')
    else sessionStorage.removeItem(FLAG)
  } catch { /* As above. */ }
}

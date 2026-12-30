import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../data/auth'
import { canOpenOffline, copyEverything, copyOwner, readAs } from '../data/deviceCopy'
import { database, store } from '../data/hooks'
import { isDemo } from '../demo/mode'
import { keepUnsent } from '../data/unsent'
import { supabase } from '../lib/supabase'

/** Asks the database for something small, and does not wait long. */
async function reachable(): Promise<boolean> {
  if (!navigator.onLine) return false
  // Renewing a lapsed login comes first, and can take far longer than the question itself.
  const late = new Promise<boolean>((resolve) => { setTimeout(() => resolve(false), 5000) })
  const answer = supabase.from('settings').select('user_id').retry(false).then(({ error, status }) => !error || (status >= 400 && status < 500 && status !== 401))
  return Promise.race([answer, late])
}

/** Nothing inside is rendered without a session. The data itself is protected by row level security. */
export function RequireSession({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const location = useLocation()
  const user = session?.user.id
  const [prepared, setPrepared] = useState<string>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!user) return
    if (isDemo()) { setPrepared(user); return }
    let current = true
    setFailed(false)
    const prepare = async () => {
      readAs(user)
      const offline = canOpenOffline(user) && !(await reachable())
      if (!offline) {
        const { error } = await supabase.rpc('ensure_journal_defaults')
        if (error) throw error
      }
      await keepUnsent(store, user, offline)
      // Once the first pages are up, so it does not hold them back.
      if (!offline && copyOwner()?.id === user) setTimeout(() => { copyEverything(database, copyOwner()!).catch(() => undefined) }, 3000)
    }
    prepare().then(() => { if (current) setPrepared(user) }, () => { if (current) setFailed(true) })
    return () => { current = false }
  }, [user, attempt])

  if (session === undefined) return <div className="desk" />
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (failed) {
    return (
      <div className="desk items-center justify-center gap-2 p-6 text-center" role="alert">
        <p>The journal could not be reached. Check your connection.</p>
        <button className="btn" onClick={() => setAttempt(attempt + 1)}>Try again</button>
      </div>
    )
  }
  return prepared === user ? children : <div className="desk" />
}

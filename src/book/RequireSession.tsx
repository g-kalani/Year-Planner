import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../data/auth'
import { store } from '../data/hooks'
import { isDemo } from '../demo/mode'
import { keepUnsent } from '../data/unsent'
import { supabase } from '../lib/supabase'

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
      const { error } = await supabase.rpc('ensure_journal_defaults')
      if (error) throw error
      await keepUnsent(store, user)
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

import { isAuthRetryableFetchError, type AuthError } from '@supabase/supabase-js'
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { DEMO_VISIT, isDemo, isDemoLogin, setDemo } from '../demo/mode'
import { forgetImages } from '../lib/images'
import { rememberToken, supabase } from '../lib/supabase'
import { copyOwner, forgetCopy } from './deviceCopy'
import { clearShared, store } from './hooks'
import { stopKeeping } from './unsent'

interface Visit { access_token?: string; user: { id: string; email?: string } }

interface Auth {
  /** undefined while the saved session is being restored */
  session: Visit | null | undefined
  signIn(email: string, password: string): Promise<void>
  /** Saves pending changes first. Throws, still signed in, if something could not be saved. */
  signOut(options?: { discard?: boolean }): Promise<void>
  /** Other devices are signed out. */
  changePassword(current: string, next: string): Promise<void>
}

const AuthContext = createContext<Auth | null>(null)
let lastUser: string | undefined
/** How long to wait for a poor connection before opening the copy on this device. */
const PATIENCE = 5000

function forgetEverything() {
  store.clear()
  clearShared()
  forgetImages()
}

const explain = (error: AuthError, wrong: string) => new Error(
  error.code === 'invalid_credentials' ? wrong
  : error.code === 'same_password' ? 'The new password is the same as the current one.'
  : error.code === 'weak_password' ? 'That password is too easy to guess. Choose a longer one.'
  : error.status === 429 ? 'Too many attempts. Wait a minute, then try again.'
  : 'The journal could not be reached. Check your connection and try again.',
)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Visit | null | undefined>(() => (isDemo() ? DEMO_VISIT : undefined))

  useEffect(() => {
    // Without a connection a lapsed login cannot be renewed. The copy on this device opens regardless:
    // it is there only because its owner has not logged out. The login is renewed once that is possible.
    const owner = copyOwner()
    const openCopy = () => { if (!isDemo()) setSession((old) => old ?? { user: { id: owner!.id, email: owner!.email } }) }
    const patience = owner?.complete ? setTimeout(openCopy, navigator.onLine ? PATIENCE : 0) : undefined
    if (!isDemo()) {
      void supabase.auth.getSession().then(({ data, error }) => {
        clearTimeout(patience)
        if (isDemo()) return
        if (!data.session && owner?.complete && error && isAuthRetryableFetchError(error)) return openCopy()
        rememberToken(data.session?.access_token)
        setSession(data.session)
      })
    }
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      // Whether there was a session to begin with is settled above.
      if (event === 'INITIAL_SESSION' && !next) return
      // Someone may sign in to a real journal in another tab. The demo stays the demo.
      if (isDemo()) return
      rememberToken(next?.access_token)
      const user = next?.user.id
      if (user) {
        // A lapsed session keeps unsent writing for the same person, and only for them.
        if (lastUser && lastUser !== user) { stopKeeping(); forgetEverything() }
        lastUser = user
        if (copyOwner() && copyOwner()!.id !== user) void forgetCopy()
      }
      setSession((old) => (old?.access_token === next?.access_token && old !== undefined ? old : next))
    })
    return () => { clearTimeout(patience); data.subscription.unsubscribe() }
  }, [])

  const value = useMemo<Auth>(() => ({
    session,
    async signIn(email, password) {
      if (isDemoLogin(email, password)) {
        // What a lapsed session left unsent stays on the device for its owner, and out of the demo.
        stopKeeping()
        forgetEverything()
        rememberToken(undefined)
        lastUser = undefined
        setDemo(true)
        setSession(DEMO_VISIT)
        return
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw explain(error, 'That email and password do not match.')
      store.retry()
    },
    async signOut(options) {
      if (isDemo()) {
        forgetEverything()
        ;(await import('../demo/backend')).startAfresh()
        setDemo(false)
        const { data } = await supabase.auth.getSession()
        rememberToken(data.session?.access_token)
        // At once, so the redirect to the login happens before the caller goes on to the cover.
        flushSync(() => setSession(data.session))
        return
      }
      if (!options?.discard) await store.flush()
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) throw error
      forgetEverything()
      stopKeeping()
      await forgetCopy()
    },
    async changePassword(current, next) {
      if (isDemo()) throw new Error('The demo has no password of its own.')
      const { error: wrong } = await supabase.auth.signInWithPassword({ email: session?.user.email ?? '', password: current })
      if (wrong) throw explain(wrong, 'That is not your current password.')
      const { error } = await supabase.auth.updateUser({ password: next })
      if (error) throw explain(error, 'The password could not be changed.')
      await supabase.auth.signOut({ scope: 'others' })
    },
  }), [session])

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth(): Auth {
  const auth = use(AuthContext)
  if (!auth) throw new Error('useAuth needs AuthProvider')
  return auth
}

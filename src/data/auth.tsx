import type { Session } from '@supabase/supabase-js'
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react'
import { forgetImages } from '../lib/images'
import { rememberToken, supabase } from '../lib/supabase'
import { clearShared, store } from './hooks'
import { stopKeeping } from './unsent'

interface Auth {
  /** undefined while the saved session is being restored */
  session: Session | null | undefined
  signIn(email: string, password: string): Promise<void>
  /** Saves pending changes first. Throws, still signed in, if something could not be saved. */
  signOut(options?: { discard?: boolean }): Promise<void>
}

const AuthContext = createContext<Auth | null>(null)
let lastUser: string | undefined

function forgetEverything() {
  store.clear()
  clearShared()
  forgetImages()
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => { rememberToken(data.session?.access_token); setSession(data.session) })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      rememberToken(next?.access_token)
      const user = next?.user.id
      if (user) {
        // A lapsed session keeps unsent writing for the same person, and only for them.
        if (lastUser && lastUser !== user) { stopKeeping(); forgetEverything() }
        lastUser = user
      }
      setSession((old) => (old?.access_token === next?.access_token && old !== undefined ? old : next))
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const value = useMemo<Auth>(() => ({
    session,
    async signIn(email, password) {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        throw new Error(
          error.code === 'invalid_credentials' ? 'That email and password do not match.'
          : error.status === 429 ? 'Too many attempts. Wait a minute, then try again.'
          : 'The journal could not be reached. Check your connection and try again.',
        )
      }
      store.retry()
    },
    async signOut(options) {
      if (!options?.discard) await store.flush()
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) throw error
      forgetEverything()
      stopKeeping()
    },
  }), [session])

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth(): Auth {
  const auth = use(AuthContext)
  if (!auth) throw new Error('useAuth needs AuthProvider')
  return auth
}

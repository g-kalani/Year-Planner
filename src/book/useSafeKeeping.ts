import { useEffect } from 'react'
import { store } from '../data/hooks'
import { PARTING_LIMIT, sendParting } from '../lib/supabase'

/**
 * Saves before the page disappears and re-reads when it comes back. Runs for the whole app, because
 * edits may still be on their way after the book has been closed.
 */
export function useSafeKeeping() {
  useEffect(() => {
    let last = Date.now()
    const part = () => { store.commitDrafts(); const message = store.parting(); if (message) sendParting(message) }
    const visibility = () => {
      if (document.visibilityState === 'hidden') { part(); store.flush().catch(() => undefined) }
      else if (Date.now() - last > 20_000) { last = Date.now(); store.refresh() }
    }
    const online = () => { if (store.getSaveState().kind === 'waiting') store.retry(); store.refresh() }
    // Ordinary edits are sent as the page closes. Ask only when that cannot work.
    const leaving = (e: BeforeUnloadEvent) => {
      const state = store.getSaveState().kind
      if (state === 'waiting' || state === 'failed' || store.partingSize() > PARTING_LIMIT / 2) e.preventDefault()
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('focus', visibility)
    window.addEventListener('online', online)
    window.addEventListener('beforeunload', leaving)
    window.addEventListener('pagehide', part)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('focus', visibility)
      window.removeEventListener('online', online)
      window.removeEventListener('beforeunload', leaving)
      window.removeEventListener('pagehide', part)
    }
  }, [])
}

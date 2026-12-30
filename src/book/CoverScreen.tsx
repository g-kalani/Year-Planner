import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../data/auth'
import { useRow } from '../data/hooks'
import { BookCover } from './BookCover'
import { LoginPage } from './LoginPage'
import { pagePath } from './paths'
import { useBookSize } from './useBookSize'

const OwnCover = () => <BookCover subtitle={useRow('journal_texts', { key: 'cover_subtitle' }).row?.body} />

export function CoverScreen() {
  const { session } = useAuth()
  const { pageW, pageH, mode, phone } = useBookSize()
  const navigate = useNavigate()
  const location = useLocation()
  const still = useReducedMotion()
  const asksLogin = location.pathname === '/login'
  const [opening, setOpening] = useState(false)
  const destination = (location.state as { from?: string } | null)?.from ?? pagePath('today')

  useEffect(() => { document.title = '2027' }, [])
  // Signing in, or arriving here already signed in, opens the book.
  useEffect(() => { if (asksLogin && session) setOpening(true) }, [asksLogin, session])

  const enter = () => navigate(destination, { replace: asksLogin })
  const width = phone ? Math.min(pageW - 48, (pageH - 40) * 0.72) : pageW
  const height = phone ? Math.min(pageH - 40, width * 1.42) : pageH
  const open = opening && !still

  useEffect(() => { if (opening && still) enter() })

  return (
    <main className="desk items-center justify-center overflow-hidden">
      <div style={{ perspective: 2600 }}>
        <motion.div className="relative" style={{ width, height, transformStyle: 'preserve-3d' }}
          animate={{ x: open && mode === 'spread' ? width / 2 : 0 }} transition={{ duration: 1.1, ease: [0.45, 0.05, 0.25, 1] }}>
          {/* the pages waiting beneath the cover */}
          <div className="sheet-paper absolute inset-y-[4px] left-0 right-[5px] rounded-[3px] shadow-[3px_0_0_-1px_var(--color-ivory),4px_0_0_-1px_var(--color-taupe),26px_34px_60px_-26px_rgb(74_59_51/.65)]" />
          <motion.div className="absolute inset-0" style={{ transformOrigin: 'left center', transformStyle: 'preserve-3d' }}
            initial={false} animate={{ rotateY: open ? (mode === 'spread' ? -180 : -105) : 0 }}
            transition={{ duration: 1.1, ease: [0.45, 0.05, 0.25, 1] }} onAnimationComplete={() => { if (open) enter() }}>
            <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden' }}>
              {asksLogin && !session ? (
                <>
                  <BookCover />
                  <LoginPage onBack={() => navigate('/')} />
                </>
              ) : (
                <button className="block h-full w-full" aria-label="Open the journal" disabled={session === undefined || opening}
                  onClick={() => (session ? setOpening(true) : navigate('/login', { state: location.state }))}>
                  {session ? <OwnCover /> : <BookCover />}
                </button>
              )}
            </div>
            <div className="sheet-paper absolute inset-0 rounded-[3px]" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }} />
          </motion.div>
        </motion.div>
      </div>
    </main>
  )
}

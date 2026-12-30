import { motion, useReducedMotion } from 'framer-motion'
import { useState, type ReactNode } from 'react'
import type { Side } from './Page'

interface PageTurnerProps {
  /** Page shown (single), or left page of the spread shown. */
  index: number
  mode: 'spread' | 'single'
  renderPage(index: number, side: Side): ReactNode
}

const face = { position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' } as const

/**
 * Turns one leaf between two positions, however far apart they are.
 * Outgoing pages are inert. At rest only the visible pages are mounted.
 */
export function PageTurner({ index, mode, renderPage }: PageTurnerProps) {
  const still = useReducedMotion()
  const [shown, setShown] = useState(index)
  const [turn, setTurn] = useState<{ from: number; to: number; id: number } | null>(null)

  // Adjusting state while rendering lets a new destination interrupt a turn at once.
  if (still) {
    if (shown !== index) setShown(index)
    if (turn) setTurn(null)
  } else if (turn ? turn.to !== index : shown !== index) {
    setTurn({ from: turn ? turn.to : shown, to: index, id: (turn?.id ?? 0) + 1 })
    setShown(index)
  }

  const forward = turn ? turn.to > turn.from : true
  const done = () => setTurn(null)

  if (mode === 'single') {
    const moving = turn && (forward ? turn.from : turn.to)
    return (
      <div className="absolute inset-0" style={{ perspective: 2200 }}>
        <div key={`p${turn && !forward ? turn.from : shown}`} className="absolute inset-0" inert={Boolean(turn && !forward)}>
          {renderPage(turn && !forward ? turn.from : shown, 'single')}
        </div>
        {turn && (
          <motion.div key={turn.id} className="absolute inset-0 z-10" style={{ transformOrigin: 'left center' }} inert
            initial={{ rotateY: forward ? 0 : -100 }} animate={{ rotateY: forward ? -100 : 0 }}
            transition={{ duration: 0.38, ease: [0.4, 0.1, 0.3, 1] }} onAnimationComplete={done}>
            {renderPage(moving!, 'single')}
          </motion.div>
        )}
      </div>
    )
  }

  const left = turn && forward ? turn.from : shown
  const right = turn && !forward ? turn.from + 1 : shown + 1
  return (
    <div className="absolute inset-0" style={{ perspective: 2600 }}>
      <div key={`l${left}`} className="absolute inset-y-0 left-0 w-1/2" inert={turn !== null && forward}>{renderPage(left, 'left')}</div>
      <div key={`r${right}`} className="absolute inset-y-0 right-0 w-1/2" inert={turn !== null && !forward}>{renderPage(right, 'right')}</div>
      {turn && (
        <motion.div key={turn.id} inert className="absolute inset-y-0 right-0 z-20 w-1/2"
          style={{ transformStyle: 'preserve-3d', transformOrigin: 'left center' }}
          initial={{ rotateY: forward ? 0 : -180 }} animate={{ rotateY: forward ? -180 : 0 }}
          transition={{ duration: 0.62, ease: [0.45, 0.05, 0.3, 1] }} onAnimationComplete={done}>
          <div style={face}>{renderPage(forward ? turn.from + 1 : turn.to + 1, 'right')}</div>
          <div style={{ ...face, transform: 'rotateY(180deg)' }}>{renderPage(forward ? turn.to : turn.from, 'left')}</div>
        </motion.div>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'

export interface BookSize {
  mode: 'spread' | 'single'
  phone: boolean
  pageW: number
  pageH: number
}

const NAV = 52

function measure(): BookSize {
  const { innerWidth: vw, innerHeight: vh } = window
  if (vw >= 960) {
    const pageH = Math.min(880, vh - NAV - 24)
    // Room for the page edges on the left and the month tabs on the right.
    const pageW = Math.floor(Math.min(660, (vw - 104) / 2, Math.max(440, pageH * 0.95)))
    return { mode: 'spread', phone: false, pageW, pageH }
  }
  if (vw >= 600) return { mode: 'single', phone: false, pageW: Math.min(680, vw - 96), pageH: Math.min(1040, vh - NAV - 24) }
  return { mode: 'single', phone: true, pageW: vw, pageH: vh - NAV }
}

export function useBookSize(): BookSize {
  const [size, setSize] = useState(measure)
  useEffect(() => {
    const update = () => setSize(measure())
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return size
}

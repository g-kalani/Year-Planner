import { useEffect, useState } from 'react'
import { today, type ISODate } from '../lib/dates'

/** Today's date, which moves on at midnight even if the journal stays open. */
export function useToday(): ISODate {
  const [date, setDate] = useState(() => today())
  useEffect(() => {
    const t = setInterval(() => setDate(today()), 30_000)
    return () => clearInterval(t)
  }, [])
  return date
}

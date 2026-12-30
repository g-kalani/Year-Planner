import { useNavigate } from 'react-router-dom'
import { pagePath } from '../book/paths'
import { JOURNAL_YEAR } from '../config/journal'
import { useRows } from '../data/hooks'
import { addDays, calendarDay, longDate, today, toISO, type ISODate } from '../lib/dates'

const EVERY = 14

/** Due two weeks after the last full copy, or two weeks into the year when there is none. */
export function backupDue(last: string | null | undefined, now: ISODate): boolean {
  return now >= addDays(last ? calendarDay(new Date(last)) : toISO(JOURNAL_YEAR, 1, 1), EVERY)
}

/** A quiet line when it is time to export again. Shows nothing otherwise. */
export function BackupReminder({ className = '' }: { className?: string }) {
  const navigate = useNavigate()
  const { rows: [settings], status } = useRows('settings')
  if (status !== 'ready' || !settings || !backupDue(settings.last_backup_at, today())) return null
  return (
    <p className={`text-[15px] text-ink-soft ${className}`}>
      {settings.last_backup_at ? `Your last backup was on ${longDate(calendarDay(new Date(settings.last_backup_at)))}.` : 'The journal has no backup yet.'}{' '}
      <button className="btn-quiet" onClick={() => navigate(pagePath('backup'))}>Make a copy</button>
    </p>
  )
}

import { useEffect, useState } from 'react'
import { Checkbox } from '../../components/CheckList'
import { useBackupAsks } from '../../book/useWeeklyBackup'
import { backupFolder, canChooseFolder, chooseFolder, forgetFolder, weeklyBackup } from '../../data/autoBackup'
import { copyEverything, copyOwner, forgetCopy } from '../../data/deviceCopy'
import { database } from '../../data/hooks'
import { calendarDay, longDate } from '../../lib/dates'

type User = { id: string; email?: string }
const reason = (e: unknown) => (e instanceof Error && e.message) || 'It did not work.'

/** The weekly backup into a folder. */
export function AutomaticBackup({ user }: { user: User }) {
  const [folder, setFolder] = useState<{ name: string; last: string | null } | null>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [, setAsks] = useBackupAsks()
  const look = () => backupFolder(user.id).then(setFolder, () => setFolder(null))
  useEffect(() => { void look() }, [user.id])
  if (!canChooseFolder()) return <p className="text-ink-soft">Weekly automatic backups need Chrome or Edge on a computer.</p>

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      const result = await weeklyBackup(user.id, { clicked: true, now: true })
      if (result === 'ask') setError('The browser was not allowed to write to that folder.')
      else setAsks(false)
    } catch (e) { setError(`No backup was made. ${reason(e)}`) }
    await look()
    setBusy(false)
  }
  const choose = async () => {
    try { await chooseFolder(user.id) } catch (e) {
      // Closing the browser's own window without choosing is not a fault.
      if ((e as Error).name !== 'AbortError') setError(reason(e))
      return
    }
    await save()
  }
  return (
    <div>
      {folder ? (
        <>
          <p>A full copy is saved in the folder <span className="font-medium">{folder.name}</span> every week, while the journal is open. The four newest are kept.</p>
          <p className="text-ink-soft" role="status">{busy ? 'Saving a copy…' : folder.last ? `Last saved on ${longDate(calendarDay(new Date(folder.last)))}.` : 'Nothing saved there yet.'}</p>
          <div className="flex flex-wrap gap-x-6">
            <button className="btn-quiet" disabled={busy} onClick={() => void save()}>Save one now</button>
            <button className="btn-quiet" disabled={busy} onClick={() => void choose()}>Choose another folder</button>
            <button className="btn-quiet" disabled={busy} onClick={() => { setAsks(false); void forgetFolder(user.id).then(look) }}>Stop</button>
          </div>
        </>
      ) : (
        <>
          <p>Choose a folder, and a full copy is saved there every week. One that OneDrive or Google Drive looks after keeps it safe outside this computer too.</p>
          <button className="btn-quiet" disabled={busy || folder === undefined} onClick={() => void choose()}>Save copies automatically</button>
        </>
      )}
      {error && <p role="alert" className="text-alert">{error}</p>}
    </div>
  )
}

/** The switch for opening the journal without a connection. */
export function OfflineCopy({ user }: { user: User }) {
  const own = () => { const owner = copyOwner(); return owner?.id === user.id ? (owner.complete ? 'kept' as const : 'partly' as const) : 'none' as const }
  const [state, setState] = useState(own)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const change = async (keep: boolean) => {
    setBusy(true)
    setError('')
    try { await (keep ? copyEverything(database, user) : forgetCopy()) } catch { setError('The copy could not be finished. It is tried again the next time you open the journal.') }
    setState(own())
    setBusy(false)
  }
  return (
    <div>
      <div className="flex items-start gap-2.5">
        <Checkbox checked={state !== 'none'} label="Open without internet on this device" onChange={(keep) => { if (!busy) void change(keep) }} />
        <span>Open without internet on this device</span>
      </div>
      <p className="pl-[28px] text-ink-soft" role="status">
        {busy ? 'Working…' : state === 'kept' ? 'Your entries are kept on this device. Photographs still need a connection. Logging out removes them.'
          : 'This keeps your entries on this device. Do not use it on a computer you share.'}
      </p>
      {error && <p role="alert" className="text-alert">{error}</p>}
    </div>
  )
}

import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogoutButton } from '../../book/LogoutButton'
import { PageHeader } from '../../components/PageHeader'
import { useAuth } from '../../data/auth'
import { isDemo } from '../../demo/mode'
import { store, useRows } from '../../data/hooks'
import { supabaseBackend } from '../../data/supabaseBackend'
import { collect, countEntries, download, readBackup, restore, toJSONFile, toZipFile, type ReadBackup } from '../../lib/backup'
import { calendarDay, longDate, today } from '../../lib/dates'
import { JOURNAL_YEAR } from '../../config/journal'
import { supabase } from '../../lib/supabase'
import { ChangePassword } from './ChangePassword'
import { AutomaticBackup, OfflineCopy } from './OnThisDevice'

function OnPaper() {
  const navigate = useNavigate()
  return (
    <section className="mb-6">
      <h2 className="heading mb-1">On paper</h2>
      <p>Everything you have written, laid out to print or to save as a PDF.</p>
      <button className="btn-quiet" onClick={() => navigate('/print')}>Print a month or the year</button>
    </section>
  )
}

export function BackupPage() {
  const { session } = useAuth()
  const settings = useRows('settings').rows[0]
  const input = useRef<HTMLInputElement>(null)
  const [working, setWorking] = useState('')
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)
  const [chosen, setChosen] = useState<ReadBackup | null>(null)

  const [changing, setChanging] = useState(false)

  const run = async (start: string, job: () => Promise<string>) => {
    setWorking(start)
    setResult(null)
    try { setResult({ ok: true, text: await job() }) } catch (e) { setResult({ ok: false, text: (e as Error).message }) }
    setWorking('')
  }
  const save = (withPictures: boolean) => run('Collecting your entries', async () => {
    await store.flush()
    const backup = await collect(supabaseBackend(supabase))
    const file = withPictures ? await toZipFile(backup, supabase, setWorking) : toJSONFile(backup)
    download(file, `journal-${JOURNAL_YEAR}-${today()}.${withPictures ? 'zip' : 'json'}`)
    // Only a copy with the photographs in it can bring everything back.
    if (withPictures && settings) store.save('settings', { user_id: settings.user_id }, { last_backup_at: backup.exported_at })
    return `Exported ${countEntries(backup)} entries. Keep the file somewhere other than this computer.`
  })
  const pick = (file?: File) => {
    if (!file) return
    setChosen(null)
    void run('Reading the file', async () => { setChosen(await readBackup(file)); return '' })
    input.current!.value = ''
  }
  const apply = () => run('Restoring', async () => {
    await store.flush()
    await restore(chosen!, supabase, session!.user.id, setWorking)
    setChosen(null)
    store.refresh()
    return 'The backup has been restored.'
  })

  if (isDemo()) {
    return (
      <>
        <PageHeader title="Backup and account" />
        <p className="mb-3">This is the demo. Everything in it is invented, and nothing you change is saved: it starts afresh when you reload or leave.</p>
        <p className="mb-6">In a real journal, this page makes a backup of every entry and photograph, restores one, and changes your password.</p>
        <OnPaper />
        <LogoutButton />
      </>
    )
  }
  return (
    <>
      <PageHeader title="Backup and account" />
      <section className="mb-6">
        <h2 className="heading mb-1">Keep a copy</h2>
        <p>The exported file is your backup.</p>
        <p className="mb-3 text-ink-soft">{settings?.last_backup_at ? `Last full copy: ${longDate(calendarDay(new Date(settings.last_backup_at)))}.` : 'No full copy has been made yet.'}</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <button className="btn" disabled={!!working} onClick={() => void save(true)}>Export with photographs</button>
          <button className="btn-quiet" disabled={!!working} onClick={() => void save(false)}>Export entries only (JSON)</button>
        </div>
        <div className="mt-3"><AutomaticBackup user={session!.user} /></div>
      </section>
      <section className="mb-6">
        <h2 className="heading mb-1">Restore a copy</h2>
        <p className="mb-2">Entries in the file replace the same entries here. Anything else you have written stays.</p>
        <input ref={input} type="file" accept=".json,.zip,application/json,application/zip" className="sr-only" tabIndex={-1} aria-label="Backup file" onChange={(e) => pick(e.target.files?.[0])} />
        <button className="btn-quiet" disabled={!!working} onClick={() => input.current?.click()}>Choose a backup file</button>
        {chosen && !working && (
          <div role="alert" className="mt-2 border-y border-rule py-3">
            <p>This backup is from {longDate(calendarDay(new Date(chosen.backup.exported_at)))}, with {countEntries(chosen.backup)} entries{chosen.pictures.size ? ` and ${chosen.pictures.size} pictures` : ' and no pictures'}.</p>
            <div className="mt-2 flex gap-6"><button className="btn" onClick={() => void apply()}>Restore it</button><button className="btn-quiet" onClick={() => setChosen(null)}>Cancel</button></div>
          </div>
        )}
      </section>
      {(working || (result?.ok && result.text)) && <p role="status" className="mb-6">{working ? `${working}…` : result?.text}</p>}
      {result && !result.ok && <p role="alert" className="mb-6 text-alert">{result.text}</p>}
      <OnPaper />
      <section className="mb-6"><OfflineCopy user={session!.user} /></section>
      <section className="mt-auto border-t border-rule pt-4">
        <h2 className="heading mb-1">Account</h2>
        <p className="break-words text-ink-soft">Signed in as {session?.user.email}</p>
        <div className="flex flex-wrap items-start gap-x-6"><button className="btn-quiet" onClick={() => setChanging(true)}>Change password</button><LogoutButton /></div>
        {changing && <ChangePassword onClose={() => setChanging(false)} />}
      </section>
    </>
  )
}

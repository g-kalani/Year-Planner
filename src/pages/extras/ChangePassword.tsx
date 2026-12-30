import { useState, type FormEvent } from 'react'
import { Dialog, Field } from '../../components/Dialog'
import { useAuth } from '../../data/auth'

const SHORTEST = 12

export function ChangePassword({ onClose }: { onClose(): void }) {
  const { session, changePassword } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [state, setState] = useState<'open' | 'busy' | 'done'>('open')
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (next.length < SHORTEST) return setError(`Use at least ${SHORTEST} characters. A few unrelated words work well.`)
    if (next !== again) return setError('The two new passwords are not the same.')
    setState('busy')
    setError('')
    try {
      await changePassword(current, next)
      setState('done')
    } catch (e) {
      setError((e as Error).message)
      setState('open')
    }
  }

  return (
    <Dialog title="Change password" onClose={onClose}>
      {state === 'done' ? (
        <>
          <p role="status" className="mb-4">Your password has been changed. Your other devices will ask for the new one.</p>
          <button className="btn" onClick={onClose}>Done</button>
        </>
      ) : (
        <form onSubmit={submit}>
          <input type="email" name="email" autoComplete="username" value={session?.user.email ?? ''} readOnly hidden />
          <Field label="Current password" className="mb-4"><input className="field" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
          <Field label="New password" className="mb-4"><input className="field" type="password" autoComplete="new-password" required value={next} onChange={(e) => setNext(e.target.value)} /></Field>
          <Field label="New password again"><input className="field" type="password" autoComplete="new-password" required value={again} onChange={(e) => setAgain(e.target.value)} /></Field>
          <p role="alert" className="min-h-12 py-2 text-[15px] leading-snug text-alert">{error}</p>
          <button className="btn" disabled={state === 'busy'}>{state === 'busy' ? 'Changing…' : 'Change it'}</button>
        </form>
      )}
    </Dialog>
  )
}

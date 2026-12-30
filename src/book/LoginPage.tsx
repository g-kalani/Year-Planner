import { useState, type FormEvent } from 'react'
import { useAuth } from '../data/auth'
import { DEMO_EMAIL, DEMO_PASSWORD } from '../demo/mode'

/** The login, dressed as a bookplate. */
export function LoginPage({ onBack }: { onBack(): void }) {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await signIn(email.trim(), password)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center p-4 pl-[42px]">
      <form onSubmit={submit} className="sheet-paper w-full max-w-[340px] p-2 shadow-[0_18px_40px_-16px_rgb(74_59_51/.8)]">
        <div className="border border-taupe px-6 py-5">
          <h1 className="text-center font-serif text-[26px] font-medium leading-tight">This journal is private</h1>
          <p className="mb-4 mt-1 text-center text-[15px] text-ink-soft">Sign in to open it.</p>
          <label className="mb-3 block"><span className="label">Email</span>
            <input className="field" type="email" name="email" autoComplete="username" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="block"><span className="label">Password</span>
            <input className="field" type="password" name="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <p role="alert" className="min-h-10 py-1.5 text-[15px] leading-snug text-alert">{error}</p>
          <button className="btn w-full" disabled={busy}>{busy ? 'Opening…' : 'Open the journal'}</button>
          <section aria-label="Demo" className="mt-4 border-t border-rule pt-3 text-center text-[15px] leading-snug">
            <p>Just looking? Try the demo.</p>
            <p className="select-text">Email: <span className="font-medium">{DEMO_EMAIL}</span></p>
            <p className="select-text">Password: <span className="font-medium">{DEMO_PASSWORD}</span></p>
            <p className="text-ink-soft">Changes are not saved.</p>
            <button type="button" className="btn-quiet" onClick={() => { setEmail(DEMO_EMAIL); setPassword(DEMO_PASSWORD); setError('') }}>Fill it in for me</button>
          </section>
          <div className="mt-1 text-center"><button type="button" className="btn-quiet" onClick={onBack}>Back to the cover</button></div>
        </div>
      </form>
    </div>
  )
}

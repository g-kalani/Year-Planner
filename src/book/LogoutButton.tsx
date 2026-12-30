import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isDemo } from '../demo/mode'
import { useAuth } from '../data/auth'

export function LogoutButton() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const leave = async (discard = false) => {
    setBusy(true)
    setError('')
    try {
      await signOut({ discard })
      navigate('/', { replace: true })
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <span>
      <button className="btn-quiet" disabled={busy} onClick={() => void leave()}>{busy ? 'Saving, then logging out…' : isDemo() ? 'Leave the demo' : 'Log out'}</button>
      {error && (
        <span role="alert" className="mt-1 block text-[15px] text-alert">
          {error} <button className="btn-quiet" onClick={() => void leave(true)}>Log out without saving it</button>
        </span>
      )}
    </span>
  )
}

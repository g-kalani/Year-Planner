import { useEffect, useSyncExternalStore } from 'react'

interface Message { id: number; text: string; undo?: () => void }
let current: Message | null = null
const listeners = new Set<() => void>()
const set = (m: Message | null) => { current = m; listeners.forEach((l) => l()) }

export const notify = (text: string, undo?: () => void) => set({ id: Date.now() + Math.random(), text, undo })

export function Toast() {
  const message = useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => current)
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => set(null), 8000)
    return () => clearTimeout(t)
  }, [message])
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      {message && (
        <div className="pointer-events-auto flex items-center gap-4 rounded-[2px] bg-ink px-4 py-2 text-[15px] text-ivory">
          <span className="max-w-[60vw] truncate">{message.text}</span>
          {message.undo && (
            <button className="font-medium underline underline-offset-4" onClick={() => { message.undo!(); set(null) }}>Undo</button>
          )}
        </div>
      )}
    </div>
  )
}

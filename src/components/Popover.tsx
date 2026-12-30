import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** A small palette beside the thing that opened it. Escape or a click elsewhere closes it. */
export function Popover({ anchor, label, onClose, children }: { anchor: HTMLElement; label: string; onClose(): void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState<{ left: number; top: number } | null>(null)
  const close = useRef(onClose)
  close.current = onClose

  useLayoutEffect(() => {
    const a = anchor.getBoundingClientRect()
    const b = ref.current!.getBoundingClientRect()
    const below = a.bottom + 6
    setAt({
      left: Math.max(8, Math.min(a.left + a.width / 2 - b.width / 2, window.innerWidth - b.width - 8)),
      top: below + b.height > window.innerHeight - 8 ? Math.max(8, a.top - b.height - 6) : below,
    })
  }, [anchor])

  // Transparent until it is placed, not hidden: something hidden cannot take the focus.
  const placed = at !== null
  useLayoutEffect(() => {
    if (!placed) return
    const inside = ref.current!
    ;(inside.querySelector<HTMLElement>('[data-first]') ?? inside.querySelector<HTMLElement>('button:not(:disabled), input'))?.focus({ preventScroll: true })
  }, [placed])

  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node) && !anchor.contains(e.target as Node)) close.current()
    }
    const moved = () => close.current()
    document.addEventListener('pointerdown', outside, true)
    window.addEventListener('resize', moved)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      window.removeEventListener('resize', moved)
    }
  }, [anchor])

  return createPortal(
    <div ref={ref} role="dialog" aria-label={label} data-noswipe
      className="fixed z-40 max-w-[94vw] rounded-[3px] border border-rule bg-paper p-3 shadow-[0_12px_30px_-12px_rgb(74_59_51/0.55)]"
      style={{ left: at?.left ?? 0, top: at?.top ?? 0, opacity: at ? 1 : 0 }}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape') { onClose(); anchor.focus() }
      }}>
      {children}
    </div>,
    document.body,
  )
}

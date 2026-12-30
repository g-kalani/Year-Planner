import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'

interface DialogProps {
  title: string
  onClose(): void
  children: ReactNode
  /** Something typed here is not kept yet: ask before closing. */
  dirty?: boolean
  wide?: boolean
}

export function Dialog({ title, onClose, children, dirty = false, wide = false }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])
  const tryClose = () => (dirty ? setAsking(true) : onClose())
  return createPortal(
    <dialog ref={ref} aria-labelledby={heading} data-noswipe
      style={wide ? { width: 'min(980px, 96vw)' } : undefined}
      onCancel={(e) => { e.preventDefault(); tryClose() }}
      onKeyDown={(e) => e.stopPropagation()}>
      <div className="p-6 max-[599px]:p-5">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={heading} className="title text-[28px]">{title}</h2>
          <button type="button" className="btn-icon -mr-2" aria-label="Close" onClick={tryClose}><Icon name="close" /></button>
        </div>
        {asking && dirty && (
          <div role="alert" className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-rule py-2">
            <span>Close without saving?</span>
            <button type="button" className="btn-quiet" onClick={onClose}>Discard changes</button>
            <button type="button" className="btn-quiet" onClick={() => setAsking(false)}>Keep editing</button>
          </div>
        )}
        {children}
      </div>
    </dialog>,
    document.body,
  )
}

/** Deleting something written takes two presses. */
export function ConfirmButton({ label, question, onConfirm }: { label: string; question: string; onConfirm(): void }) {
  const [asking, setAsking] = useState(false)
  if (!asking) return <button type="button" className="btn-quiet" onClick={() => setAsking(true)}>{label}</button>
  return (
    <span className="inline-flex flex-wrap items-center gap-x-4" role="alert">
      <span>{question}</span>
      <button type="button" className="btn-quiet text-alert" onClick={onConfirm}>Yes, delete</button>
      <button type="button" className="btn-quiet" onClick={() => setAsking(false)}>No</button>
    </span>
  )
}

export const Field = ({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) => (
  <label className={`block ${className}`}><span className="label">{label}</span>{children}</label>
)

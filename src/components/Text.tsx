import { useLayoutEffect, useRef, type KeyboardEvent, type Ref } from 'react'

interface TextProps {
  value: string
  onChange(value: string): void
  label: string
  placeholder?: string
  className?: string
  onBlur?(): void
  onKeyDown?(e: KeyboardEvent<HTMLElement>): void
  maxLength?: number
}

export const TextLine = ({ value, onChange, label, className = '', ref, ...rest }: TextProps & { ref?: Ref<HTMLInputElement> }) => (
  <input ref={ref} className={`bare ${className}`} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
)

const growsByItself = typeof CSS !== 'undefined' && CSS.supports?.('field-sizing', 'content')

/** Multi-line writing that grows with the text. `ruled` draws notebook lines. */
export function WritingArea({ value, onChange, label, className = '', ruled = false, lines = 1, ...rest }: TextProps & { ruled?: boolean; lines?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    if (growsByItself || !ref.current) return
    ref.current.style.height = 'auto'
    ref.current.style.height = `${ref.current.scrollHeight}px`
  }, [value])
  const height = lines * (ruled ? 28 : 24)
  return (
    <textarea ref={ref} rows={lines} className={`bare auto-grow block overflow-hidden ${ruled ? 'ruled' : ''} ${className}`}
      style={{ minHeight: height }} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
  )
}

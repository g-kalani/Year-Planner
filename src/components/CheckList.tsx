import { useEffect, useRef, useState } from 'react'
import { byPosition, nextPosition, store } from '../data/hooks'
import type { Tables } from '../data/schema'
import { Icon } from './Icon'
import { notify } from './Toast'

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange(v: boolean): void; label: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className="relative mt-[3px] inline-flex size-[18px] shrink-0 items-center justify-center after:absolute after:-inset-[7px]">
      <svg viewBox="0 0 18 18" className="size-full" fill="none" aria-hidden="true">
        <path d="M2.5 2.900C6 2.3 11 2.6 15.4 2.400C15.8 6 15.3 11 15.7 15.300C11 15.7 6 15.2 2.3 15.600C2.7 11 2.1 7 2.5 2.900Z"
          stroke="var(--color-brown)" strokeWidth="1.1" fill={checked ? 'rgb(155 176 131 / .55)' : 'none'} />
        {checked && <path d="M4.5 9.500C6 10.8 7 12 7.7 13.200C9.5 8.8 12 5.4 16.3 1.8" stroke="var(--color-ink)" strokeWidth="1.7" strokeLinecap="round" />}
      </svg>
    </button>
  )
}

/** A line that is always ready for the next entry. A half-written one is kept when the page turns or closes. */
export function AddLine({ label, onAdd, className = '' }: { label: string; onAdd(text: string): void; className?: string }) {
  const [draft, setDraft] = useState('')
  const latest = useRef({ draft, onAdd })
  latest.current = { draft, onAdd }
  const commit = () => {
    const text = latest.current.draft.trim()
    latest.current.draft = ''
    if (text) latest.current.onAdd(text)
    setDraft('')
  }
  useEffect(() => {
    const release = store.keepDraft(commit)
    return () => {
      release()
      const text = latest.current.draft.trim()
      latest.current.draft = ''
      if (text) latest.current.onAdd(text)
    }
  }, [])
  return (
    <div className={`flex items-start gap-2.5 ${className}`}>
      <span className="mt-[3px] inline-flex size-[18px] shrink-0 items-center justify-center text-ink-soft"><Icon name="plus" size={14} /></span>
      <input className="bare border-b border-transparent focus:border-rule" value={draft} placeholder={label} aria-label={label} enterKeyHint="done"
        onChange={(e) => setDraft(e.target.value)} onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); commit() } }} />
    </div>
  )
}

export interface CheckItem { id: string; text: string; done: boolean }

type ListTable = 'week_items' | 'month_items' | 'yearly_goals' | 'bucket_items'

/** Everything a CheckList needs to show and change rows of one table. `own` is what sets this list apart from others there. */
export function listOf<T extends ListTable>(table: T, rows: Tables[T][], own: Omit<Tables[T], keyof CheckItem | 'position' | 'user_id' | 'created_at' | 'updated_at'>) {
  type Item = Tables[T]
  const save = (item: Item, patch: Partial<CheckItem>, typing = false) => store.save(table, { id: item.id }, patch as Partial<Item>, { typing })
  return {
    items: [...rows].sort(byPosition),
    onAdd: (text: string) => store.create(table, { ...own, id: crypto.randomUUID(), text, done: false, position: nextPosition(rows) } as unknown as Item),
    onText: (item: Item, text: string) => save(item, { text }, true),
    onDone: (item: Item, done: boolean) => save(item, { done }),
    onRemove: (item: Item) => store.remove(table, { id: item.id }),
    onRestore: (item: Item) => store.create(table, item),
  }
}

interface CheckListProps<T extends CheckItem> {
  items: T[]
  /** What one entry is called, e.g. "task". Used in accessible names. */
  noun: string
  addLabel: string
  onAdd(text: string): void
  onText(item: T, text: string): void
  onDone?(item: T, done: boolean): void
  onRemove(item: T): void
  /** Puts a removed entry back. */
  onRestore(item: T): void
  extra?(item: T): React.ReactNode
  /** More buttons at the end of the line, before the one that removes it. */
  tools?(item: T): React.ReactNode
}

export function CheckList<T extends CheckItem>({ items, noun, addLabel, onAdd, onText, onDone, onRemove, onRestore, extra, tools }: CheckListProps<T>) {
  const remove = (item: T) => {
    onRemove(item)
    if (item.text.trim()) notify(`Removed “${item.text}”`, () => onRestore(item))
  }
  return (
    <div>
      <ul>
        {items.map((item) => (
          <li key={item.id} className="row flex items-start gap-2.5 py-[2px]">
            {onDone
              ? <Checkbox checked={item.done} label={`${item.text || noun}, done`} onChange={(v) => onDone(item, v)} />
              : <span aria-hidden="true" className="mt-[11px] ml-[6px] mr-[7px] size-[5px] shrink-0 rounded-full bg-taupe" />}
            <div className="min-w-0 flex-1">
              <textarea rows={1} aria-label={`Edit ${noun}`} value={item.text}
                className={`bare auto-grow block overflow-hidden ${item.done ? 'text-ink-soft line-through decoration-taupe decoration-1' : ''}`}
                onChange={(e) => onText(item, e.target.value.replace(/\n/g, ' '))}
                onBlur={() => { if (!item.text.trim()) onRemove(item) }}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                  e.preventDefault()
                  e.currentTarget.closest('ul')!.parentElement!.querySelector<HTMLInputElement>(':scope > div input')?.focus()
                }} />
              {extra?.(item)}
            </div>
            {tools?.(item)}
            <button type="button" className="row-tools btn-icon -my-1" aria-label={`Remove ${item.text || noun}`} onClick={() => remove(item)}>
              <Icon name="close" size={14} />
            </button>
          </li>
        ))}
      </ul>
      <AddLine label={addLabel} onAdd={onAdd} className="py-[2px]" />
    </div>
  )
}

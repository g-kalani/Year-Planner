import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { useBookSize } from '../book/useBookSize'
import { useShared } from '../data/hooks'
import type { PictureRow } from '../data/schema'
import { boxOf, keepOnSheet, MOUNT, SHEET_HEIGHT, type Decoration, type Layout } from '../lib/collage'
import { TitleDoodle } from './Doodles'
import { Icon } from './Icon'
import { StoredImage } from './StoredImage'

export interface CollageItem extends PictureRow { caption: string; alt: string }
type Change = Partial<Layout>
type Gesture = { id: string; kind: 'move' | 'resize' | 'rotate'; x: number; y: number; start: CollageItem; angle: number }

const Tape = ({ className }: { className: string }) => (
  <span aria-hidden="true" className={`pointer-events-none absolute h-[7%] min-h-[14px] w-[30%] bg-rose/75 [clip-path:polygon(0_0,3%_50%,0_100%,100%_100%,97%_50%,100%_0)] ${className}`} />
)

function Decorations({ kind, seed }: { kind: Decoration; seed: string }) {
  const odd = seed.charCodeAt(0) % 2 === 1
  if (kind === 'tape') return <Tape className={odd ? '-top-[3%] left-[35%] rotate-[-3deg]' : '-left-[10%] top-[1%] rotate-[-38deg]'} />
  if (kind === 'pin') return <span aria-hidden="true" className="absolute left-1/2 top-[1%] size-[11px] -translate-x-1/2 rounded-full bg-brown shadow-[1px_3px_3px_rgb(74_59_51/.45)]" />
  if (kind === 'corners') {
    return ['left-0 top-0', 'right-0 top-0 rotate-90', 'right-0 bottom-0 rotate-180', 'left-0 bottom-0 -rotate-90'].map((c) => (
      <span key={c} aria-hidden="true" className={`absolute size-[9%] bg-taupe/80 [clip-path:polygon(0_0,100%_0,0_100%)] ${c}`} />
    ))
  }
  return null
}

/** One scrapbook sheet. Positions are fractions of its width, so it looks the same at every size. */
function Sheet({ items, arranging, selected, onSelect, onChange, onOpen, label }: {
  items: CollageItem[]; arranging: boolean; selected: string | null; onSelect(id: string | null): void
  onChange(id: string, patch: Change): void; onOpen(id: string): void; label: string
}) {
  const frame = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [draft, setDraft] = useState<{ id: string; patch: Change } | null>(null)
  const gesture = useRef<Gesture | null>(null)

  useLayoutEffect(() => {
    const el = frame.current!
    const measure = () => setWidth(Math.min(el.clientWidth, el.clientHeight / SHEET_HEIGHT))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const top = items.reduce((m, i) => Math.max(m, i.z), 0)
  const angleAt = (e: PointerEvent, el: Element) => {
    const r = el.getBoundingClientRect()
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI
  }
  const begin = (e: PointerEvent<HTMLElement>, item: CollageItem, kind: Gesture['kind']) => {
    if (!arranging || e.button !== 0) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    onSelect(item.id)
    gesture.current = { id: item.id, kind, x: e.clientX, y: e.clientY, start: item, angle: angleAt(e, e.currentTarget.closest('[data-picture]')!) }
  }
  const during = (e: PointerEvent<HTMLElement>) => {
    const g = gesture.current
    if (!g) return
    const dx = (e.clientX - g.x) / width
    const dy = (e.clientY - g.y) / width
    if (!draft && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 3) return
    let patch: Change
    if (g.kind === 'rotate') {
      const turned = g.start.rotation + angleAt(e, e.currentTarget.closest('[data-picture]')!) - g.angle
      patch = { rotation: Math.round((((turned + 540) % 360) - 180) * 10) / 10 }
    } else {
      const next = keepOnSheet(g.kind === 'move' ? { ...g.start, x: g.start.x + dx, y: g.start.y + dy } : { ...g.start, w: g.start.w + dx })
      patch = { x: next.x, y: next.y, w: next.w }
    }
    setDraft({ id: g.id, patch })
  }
  const end = () => {
    const g = gesture.current
    gesture.current = null
    if (g && draft) onChange(g.id, { ...draft.patch, ...(g.start.z < top ? { z: top + 1 } : {}) })
    setDraft(null)
  }
  const keys = (e: KeyboardEvent, item: CollageItem) => {
    if (!arranging) return
    const step = e.shiftKey ? 0.05 : 0.01
    const change: Record<string, Partial<CollageItem>> = {
      ArrowLeft: { x: item.x - step }, ArrowRight: { x: item.x + step }, ArrowUp: { y: item.y - step }, ArrowDown: { y: item.y + step },
      '+': { w: item.w + 0.02 }, '=': { w: item.w + 0.02 }, '-': { w: item.w - 0.02 }, '[': { rotation: item.rotation - 1 }, ']': { rotation: item.rotation + 1 },
    }
    const patch = change[e.key]
    if (!patch) return
    e.preventDefault()
    e.stopPropagation()
    const next = keepOnSheet({ ...item, ...patch })
    onChange(item.id, { x: next.x, y: next.y, w: next.w, rotation: next.rotation })
  }

  return (
    <div ref={frame} className="relative min-h-[300px] flex-1" onPointerDown={() => arranging && onSelect(null)}>
      <div className={`absolute left-1/2 top-0 -translate-x-1/2 ${arranging ? 'outline-1 outline-dashed outline-taupe' : ''}`} style={{ width, height: width * SHEET_HEIGHT }} role="group" aria-label={label}>
        {width > 0 && items.map((saved) => {
          const item = draft?.id === saved.id ? { ...saved, ...draft.patch } : saved
          const box = boxOf(item)
          const active = arranging && selected === item.id
          return (
            <div key={item.id} data-picture={item.id} className="absolute"
              style={{ left: item.x * width, top: item.y * width, width: box.w * width, height: box.h * width, rotate: `${item.rotation}deg`, zIndex: active ? 9999 : item.z }}>
              <button type="button" aria-label={arranging ? `Arrange ${item.alt}. Arrow keys move, plus and minus resize, brackets turn.` : `Open ${item.alt}`}
                aria-pressed={arranging ? active : undefined} onKeyDown={(e) => keys(e, item)}
                onClick={() => { if (!arranging) onOpen(item.id) }} onFocus={() => arranging && onSelect(item.id)}
                {...(arranging ? { 'data-noswipe': true, 'data-noturn': true } : {})}
                onPointerDown={(e) => begin(e, saved, 'move')} onPointerMove={during} onPointerUp={end} onPointerCancel={end}
                className={`relative block h-full w-full bg-paper shadow-[1px_5px_14px_-6px_rgb(74_59_51/.6)] ${arranging ? 'cursor-grab touch-none active:cursor-grabbing' : ''} ${active ? 'outline-2 outline-ink' : ''}`}
                style={{ padding: `${MOUNT.top * width}px ${MOUNT.side * width}px 0` }}>
                <span className="block overflow-hidden" style={{ height: (box.h - MOUNT.top - MOUNT.bottom) * width }}>
                  <StoredImage path={item.path} alt="" className="h-full w-full object-cover" />
                </span>
                <span className="hand flex items-center justify-center overflow-hidden whitespace-nowrap" style={{ height: MOUNT.bottom * width, fontSize: Math.max(12, width * 0.032) }}>
                  <span className="truncate px-1">{item.caption}</span>
                </span>
                <Decorations kind={item.decoration} seed={item.id} />
              </button>
              {active && (
                <>
                  <span data-noswipe data-handle="rotate" onPointerDown={(e) => begin(e, saved, 'rotate')} onPointerMove={during} onPointerUp={end} onPointerCancel={end}
                    className="absolute -top-9 left-1/2 flex size-7 -translate-x-1/2 cursor-grab touch-none items-center justify-center rounded-full border border-ink bg-paper"><Icon name="turn" size={14} /></span>
                  <span data-noswipe data-handle="resize" onPointerDown={(e) => begin(e, saved, 'resize')} onPointerMove={during} onPointerUp={end} onPointerCancel={end}
                    className="absolute -bottom-3 -right-3 size-7 cursor-nwse-resize touch-none rounded-full border border-ink bg-paper" />
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const DECORATIONS: Decoration[] = ['none', 'tape', 'corners', 'pin']

interface CollagePageProps {
  /** Shared by the two facing pages. */
  name: string
  side: 0 | 1
  title: ReactNode
  items: CollageItem[]
  empty: string
  add: ReactNode
  onChange(id: string, patch: Change): void
  onOpen(id: string): void
}

/** One page of a two-page collage. Further leaves appear as pictures accumulate. */
export function CollagePage({ name, side, title, items, empty, add, onChange, onOpen }: CollagePageProps) {
  const single = useBookSize().mode === 'single'
  const [leafWanted, setLeaf] = useShared(`${name}/leaf`, 0)
  const [arranging, setArranging] = useShared(`${name}/arranging`, false)
  const [selected, setSelected] = useShared<string | null>(`${name}/selected`, null)
  const leaves = Math.floor(items.reduce((m, i) => Math.max(m, i.sheet), 0) / 2) + 1
  const leaf = Math.min(leafWanted, leaves - 1)
  const sheet = leaf * 2 + side
  const own = items.filter((i) => i.sheet === sheet)
  const chosen = arranging ? own.find((i) => i.id === selected) : undefined
  const top = (s: number) => items.filter((i) => i.sheet === s).reduce((m, i) => Math.max(m, i.z), 0)
  const last = side === 1 || single

  return (
    <>
      <header className="mb-2 flex min-h-10 shrink-0 flex-wrap items-center justify-between gap-x-4">
        {side === 0 || single ? <div className="flex items-center gap-2.5"><h1 className="title">{title}</h1><TitleDoodle /></div> : <span />}
        <span className="flex items-center gap-4">
          {(side === 0 || single) && add}
          {last && items.length > 0 && <button className="btn-quiet" aria-pressed={arranging} onClick={() => { setArranging(!arranging); setSelected(null) }}>{arranging ? 'Done arranging' : 'Arrange'}</button>}
        </span>
      </header>
      {items.length === 0 && (side === 0 || single) && <p className="text-ink-soft">{empty}</p>}
      <Sheet items={own} arranging={arranging} selected={selected} onSelect={setSelected} onChange={onChange} onOpen={onOpen} label={`Collage page ${sheet + 1}`} />
      <footer className="flex min-h-9 shrink-0 flex-wrap items-center justify-between gap-x-4 text-[15px]">
        {chosen ? (
          <span className="flex flex-wrap gap-x-4" onPointerDown={(e) => e.stopPropagation()}>
            <button className="btn-quiet" onClick={() => onChange(chosen.id, { z: top(sheet) + 1 })}><Icon name="front" size={15} />To the front</button>
            <button className="btn-quiet" onClick={() => onChange(chosen.id, { sheet: side ? sheet - 1 : sheet + 1, z: top(side ? sheet - 1 : sheet + 1) + 1 })}><Icon name="swap" size={15} />To the other page</button>
            <button className="btn-quiet" onClick={() => onChange(chosen.id, { decoration: DECORATIONS[(DECORATIONS.indexOf(chosen.decoration) + 1) % 4]! })}>Change mount</button>
          </span>
        ) : <span className="text-[14px] text-ink-soft">{arranging && own.length > 0 && 'Drag to move. Choose a picture to resize or turn it.'}</span>}
        {last && leaves > 1 && (
          <span className="flex items-center">
            <button className="btn-icon" aria-label="Earlier leaf" disabled={leaf === 0} onClick={() => setLeaf(leaf - 1)}><Icon name="left" /></button>
            <span className="label">Leaf {leaf + 1} of {leaves}</span>
            <button className="btn-icon" aria-label="Later leaf" disabled={leaf === leaves - 1} onClick={() => setLeaf(leaf + 1)}><Icon name="right" /></button>
          </span>
        )}
      </footer>
    </>
  )
}

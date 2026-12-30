import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Dialog } from '../components/Dialog'
import { Icon } from '../components/Icon'
import { Toast } from '../components/Toast'
import { store } from '../data/hooks'
import { MONTH_NAMES } from '../lib/dates'
import { PAGES, pageIndex } from '../pages/registry'
import { IndexList } from './IndexList'
import { LogoutButton } from './LogoutButton'
import { Page } from './Page'
import { PageTurner } from './PageTurner'
import { monthSlug, pagePath } from './paths'
import { SaveIndicator } from './SaveIndicator'
import { useBookSize } from './useBookSize'
import { useWeeklyBackup } from './useWeeklyBackup'

function MonthTabs({ current, height }: { current?: number; height: number }) {
  const navigate = useNavigate()
  return (
    <nav aria-label="Month tabs" className="absolute left-full top-0 z-0 flex flex-col py-3" style={{ height }}>
      {MONTH_NAMES.map((name, i) => {
        const here = current === i + 1
        return (
          <button key={name} title={name} aria-label={name}
            aria-current={here || undefined} onClick={() => navigate(pagePath(monthSlug(i + 1)))}
            className={`flex min-h-0 flex-1 items-center justify-center rounded-r-[3px] border border-l-0 border-rule text-[13px] font-medium transition-[width,background-color] duration-150
              ${here ? 'w-[36px] bg-rose text-ink' : 'w-[31px] bg-ivory text-ink hover:w-[35px]'}`}>
            <span style={{ writingMode: 'vertical-rl' }}>{name.slice(0, 3)}</span>
          </button>
        )
      })}
    </nav>
  )
}

export function OpenBook() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const { mode, phone, pageW, pageH } = useBookSize()
  const [drawer, setDrawer] = useState(false)
  useWeeklyBackup()
  const touch = useRef<{ x: number; y: number } | null>(null)
  // The last edits of a page closed a moment ago may land just after this one was read.
  useEffect(() => { const settle = setTimeout(() => store.refresh(), 2500); return () => clearTimeout(settle) }, [])

  const spread = mode === 'spread'
  const step = spread ? 2 : 1
  /** The page to show for an address: the left one of a spread, or the page that holds both halves. */
  const place = (at: number) => spread ? at - (at % 2) : PAGES[at]?.spreadOnly ? at - 1 : at
  const found = pageIndex(slug)
  const index = found < 0 ? found : place(found)
  const go = (to: number) => { if (to >= 0 && to < PAGES.length) navigate(pagePath(PAGES[to]!.slug)) }
  // Counted from the address, which changes at once, so quick presses are not lost while a page is still being drawn.
  const turnBy = (by: number) => {
    const at = pageIndex(window.location.pathname.split('/').pop() ?? '')
    const to = (at < 0 ? index : place(at)) + by
    go(!spread && PAGES[to]?.spreadOnly ? to + by : to)
  }
  const previous = () => turnBy(-step)
  const next = () => turnBy(step)
  const page = PAGES[found]

  useEffect(() => { if (page) document.title = `${page.title} · 2027` }, [page])

  const turn = useRef({ previous, next })
  turn.current = { previous, next }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return
      if (target.closest('input, textarea, select, dialog, [role=dialog], [data-noturn]')) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); turn.current.next() }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); turn.current.previous() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!page) return <Navigate to={pagePath('contents')} replace />

  const first = index <= 0
  const last = index + step >= PAGES.length
  const read = index / PAGES.length
  const edges = (n: number, sign: 1 | -1) =>
    Array.from({ length: Math.max(1, Math.round(n * 6)) }, (_, i) => `${sign * (i + 1) * 1.5}px 0 0 ${i % 2 ? 'var(--color-ivory)' : 'var(--color-taupe)'}`).join(',')

  return (
    <div className="desk">
      <header className="flex h-[52px] shrink-0 items-center justify-between gap-2 px-4 max-[599px]:px-2">
        <div className="flex flex-1 items-center">
          <button className="btn-quiet no-underline" onClick={() => setDrawer(true)}><Icon name="menu" /><span className="max-[599px]:sr-only">Contents</span></button>
          <button className="btn-quiet ml-5 no-underline max-[599px]:ml-3" aria-current={slug === 'today' || undefined} onClick={() => navigate(pagePath('today'))}><Icon name="sun" /><span className="max-[599px]:sr-only">Today</span></button>
        </div>
        <div className="flex min-w-0 items-center gap-1">
          <button className="btn-icon" aria-label="Previous page" disabled={first} onClick={previous}><Icon name="left" /></button>
          <p className="min-w-0 truncate text-center font-serif text-[19px] font-medium min-[600px]:min-w-[230px]" aria-live="polite">{page.title}</p>
          <button className="btn-icon" aria-label="Next page" disabled={last} onClick={next}><Icon name="right" /></button>
        </div>
        <div className="flex flex-1 items-center justify-end gap-5">
          <SaveIndicator />
          <button className="btn-icon max-[759px]:hidden" aria-label="Search" title="Search" onClick={() => navigate(pagePath('search'))}><Icon name="search" /></button>
          <button className="btn-quiet max-[759px]:hidden" onClick={() => navigate('/')}>Close book</button>
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center">
        <div className="relative" style={{ width: pageW * step, height: pageH, marginRight: phone ? 0 : 24 }}
          onTouchStart={(e) => {
            const t = e.touches[0]!
            const blocked = e.touches.length > 1 || (e.target as HTMLElement).closest('[data-noswipe], input, textarea, select')
            touch.current = blocked ? null : { x: t.clientX, y: t.clientY }
          }}
          onTouchEnd={(e) => {
            const start = touch.current
            const t = e.changedTouches[0]!
            touch.current = null
            if (!start) return
            const [dx, dy] = [t.clientX - start.x, t.clientY - start.y]
            if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.8) (dx < 0 ? next : previous)()
          }}>
          {!phone && <MonthTabs current={page.month} height={pageH} />}
          <div className={`absolute inset-0 ${phone ? '' : 'rounded-[3px]'}`}
            style={phone ? undefined : { boxShadow: `${spread ? `${edges(read, -1)},` : ''}${edges(1 - read, 1)},0 26px 50px -22px rgb(74 59 51 / .6)` }}>
            <PageTurner key={mode} mode={mode} index={index} renderPage={(i, side) => <Page index={i} side={side} phone={phone} />} />
          </div>
          {!phone && !first && (
            <button className="page-edge left-0 bg-gradient-to-r from-taupe/35 to-transparent" aria-label="Turn back" tabIndex={-1} onClick={previous} />
          )}
          {!phone && !last && (
            <button className="page-edge right-0 bg-gradient-to-l from-taupe/35 to-transparent" aria-label="Turn the page" tabIndex={-1} onClick={next} />
          )}
        </div>
      </main>

      {drawer && (
        <Dialog title="Contents" wide onClose={() => setDrawer(false)}>
          <IndexList roomy onGo={() => setDrawer(false)} />
          <div className="mt-6 flex flex-wrap gap-x-8 border-t border-rule pt-3">
            <button className="btn-quiet" onClick={() => navigate('/')}>Close book</button>
            <LogoutButton />
          </div>
        </Dialog>
      )}
      <Toast />
    </div>
  )
}

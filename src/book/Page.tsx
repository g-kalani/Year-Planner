import { Component, Suspense, type ReactNode } from 'react'
import { CornerDoodles, PageSlug } from '../components/Doodles'
import { PAGES } from '../pages/registry'

export type Side = 'left' | 'right' | 'single'

class PageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  override render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="py-6">
        <p>Something went wrong on this page. Your entries are safe.</p>
        <span className="flex gap-6">
          <button className="btn-quiet" onClick={() => this.setState({ failed: false })}>Show the page again</button>
          <button className="btn-quiet" onClick={() => window.location.reload()}>Reload the journal</button>
        </span>
      </div>
    )
  }
}

export function Page({ index, side, phone }: { index: number; side: Side; phone: boolean }) {
  const page = PAGES[index]
  if (!page) return null
  const x = phone ? 18 : 36
  const short = !phone && window.innerHeight <= 800
  return (
    <article className={`page page-${side}`} aria-label={page.title} data-page={page.slug}>
      <div className="page-scroll" style={{
        top: phone ? 16 : short ? 16 : 28, bottom: phone ? 34 : short ? 28 : 38,
        left: side === 'right' ? 40 : x, right: side === 'left' ? 40 : phone ? 12 : 28,
        paddingRight: side === 'left' ? 4 : phone ? 6 : 8,
      }}>
        <div className="flex min-h-full flex-col">
          <PageSlug value={page.slug}><PageBoundary><Suspense fallback={<p className="py-6 text-ink-soft" role="status">Turning to this page…</p>}>{page.render()}</Suspense></PageBoundary></PageSlug>
          <CornerDoodles slug={page.slug} />
        </div>
      </div>
      <p className={`absolute text-[13px] ${short ? 'bottom-1' : 'bottom-2.5'} text-ink-soft ${side === 'left' ? 'left-9' : side === 'right' ? 'right-9' : 'inset-x-0 text-center'}`}>
        <span className="sr-only">Page </span>{index + 1}
      </p>
    </article>
  )
}

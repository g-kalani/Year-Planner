import { Link, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { JOURNAL_YEAR } from '../config/journal'
import { useShared } from '../data/hooks'
import { clampToYear, MONTH_NAMES, monthName, parts, shortDate, weeksFiledUnderMonth } from '../lib/dates'
import { PAGES, pageIndex } from '../pages/registry'
import { daySlug, hasMonth, monthSlug, nearestWeek, pagePath, weekSlug } from './paths'
import { useToday } from './useToday'

const PageLink = ({ slug, children, onGo }: { slug: string; children: React.ReactNode; onGo?(): void }) => (
  <Link to={pagePath(slug)} onClick={onGo} className="block py-[1px] underline decoration-transparent underline-offset-4 transition-colors hover:decoration-taupe">{children}</Link>
)

/** Every section of the book. Used on the contents page and in the drawer. One month is laid open at a time. */
export function IndexList({ onGo, roomy = false }: { onGo?(): void; roomy?: boolean }) {
  const today = useToday()
  const { slug = '' } = useParams()
  const here = PAGES[pageIndex(slug)]?.month
  // Begins with the month being read, or else the current one, until another is chosen.
  const [chosen, choose] = useShared<{ from: string; month: number } | null>('index/month', null)
  const month = chosen?.from === slug ? chosen.month : here ?? parts(clampToYear(today, JOURNAL_YEAR)).month
  const show = (m: number) => choose({ from: slug, month: m })
  const listed = (group: string) => PAGES.filter((p) => p.group === group && !p.unlisted)
  return (
    <div className={`grid gap-x-8 gap-y-5 ${roomy ? 'sm:grid-cols-3' : 'grid-cols-2'}`}>
      <nav aria-label="The year">
        <h2 className="heading mb-1">The year</h2>
        {listed('opening').map((p) => <PageLink key={p.slug} slug={p.slug} onGo={onGo}>{p.title}</PageLink>)}
      </nav>
      <nav aria-label="Months">
        <h2 className="heading mb-1">Months</h2>
        <div className="grid grid-cols-2 gap-x-3">
          {MONTH_NAMES.map((name, i) => <PageLink key={name} slug={monthSlug(i + 1)} onGo={onGo}>{name}</PageLink>)}
        </div>
        <h2 className="heading mb-1 mt-4">Weeks</h2>
        <PageLink slug={daySlug(today) ?? weekSlug(nearestWeek(today).number)} onGo={onGo}>This week</PageLink>
        {weeksFiledUnderMonth(JOURNAL_YEAR, month).map((w) => <PageLink key={w.number} slug={weekSlug(w.number)} onGo={onGo}>{w.number}. {shortDate(w.start)} – {shortDate(w.end)}</PageLink>)}
      </nav>
      <nav aria-label={`In ${monthName(month)}`}>
        <div className="mb-1 flex items-center gap-1">
          <h2 className="heading sm:min-w-[118px]" aria-live="polite">In {monthName(month)}</h2>
          <button type="button" className="btn-icon -my-1.5 max-[599px]:!w-7" aria-label="Show the month before" disabled={!hasMonth(month - 1)} onClick={() => show(month - 1)}><Icon name="left" size={15} /></button>
          <button type="button" className="btn-icon -my-1.5 max-[599px]:!w-7" aria-label="Show the month after" disabled={!hasMonth(month + 1)} onClick={() => show(month + 1)}><Icon name="right" size={15} /></button>
        </div>
        {listed('month').filter((p) => p.month === month).map((p) => <PageLink key={p.slug} slug={p.slug} onGo={onGo}>{p.short ?? p.title}</PageLink>)}
      </nav>
      <nav aria-label="Always at hand" className={roomy ? 'sm:col-start-1 sm:row-start-2' : ''}>
        <h2 className="heading mb-1">Always at hand</h2>
        {listed('extras').map((p) => <PageLink key={p.slug} slug={p.slug} onGo={onGo}>{p.title}</PageLink>)}
      </nav>
    </div>
  )
}

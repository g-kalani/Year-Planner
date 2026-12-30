import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { pagePath } from '../../book/paths'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { useShared, useTables } from '../../data/hooks'
import { excerpt, search, SEARCHED } from '../../lib/search'

const MOST = 100

export function SearchPage() {
  const navigate = useNavigate()
  const [query, setQuery] = useShared('search/query', '')
  const [, openBrainDump] = useShared<string | null>('notebook/brain_dump', null)
  const [, openNote] = useShared<string | null>('notebook/general', null)
  const { rows, version, ...all } = useTables(SEARCHED)
  const found = useMemo(() => (all.status === 'ready' ? search(rows, query) : []), [query, version, all.status])
  return (
    <>
      <PageHeader title="Search" />
      <input type="search" className="field mb-3 text-[18px]" aria-label="Search the journal" placeholder="A word, a name, a place" autoFocus value={query} onChange={(e) => setQuery(e.target.value)} />
      <Loadable of={[all]}>
        <p role="status" className="label mb-1">
          {query.trim() && (found.length === 0 ? 'Nothing found.' : found.length > MOST ? `${found.length} found. Showing the first ${MOST}.` : `${found.length} found`)}
        </p>
        <ul>
          {found.slice(0, MOST).map((e) => (
            <li key={e.id} className="border-b border-rule">
              <button className="block w-full px-1 py-2 text-left hover:bg-cream/50" onClick={() => {
                if (e.note) (e.note.kind === 'brain_dump' ? openBrainDump : openNote)(e.note.id)
                navigate(pagePath(e.slug))
              }}>
                <span className="label block">{e.where}</span>
                <span className="block break-words">{excerpt(e.text, query)}</span>
              </button>
            </li>
          ))}
        </ul>
      </Loadable>
    </>
  )
}

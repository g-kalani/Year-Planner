import type { ReactNode } from 'react'
import type { Rows } from '../data/hooks'

/** Holds back a page's fields until its data has arrived, so an empty view is never mistaken for an empty record. */
export function Loadable({ of, children }: { of: Pick<Rows<unknown>, 'status' | 'reload'>[]; children: ReactNode }) {
  if (of.some((q) => q.status === 'error')) {
    return (
      <div role="alert" className="py-6">
        <p>This page could not be read. Your entries are safe.</p>
        <button className="btn-quiet mt-1" onClick={() => of.forEach((q) => q.status === 'error' && q.reload())}>Try again</button>
      </div>
    )
  }
  if (of.some((q) => q.status === 'loading')) return <p className="py-6 text-ink-soft" role="status">Turning to this page…</p>
  return children
}

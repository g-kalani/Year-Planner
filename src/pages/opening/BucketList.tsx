import { CheckList, listOf } from '../../components/CheckList'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { JOURNAL_YEAR } from '../../config/journal'
import { byPosition, store, useRows } from '../../data/hooks'
import { today } from '../../lib/dates'

export function BucketList() {
  const items = useRows('bucket_items')
  const rows = [...items.rows].sort(byPosition)
  const done = rows.filter((r) => r.done).length
  return (
    <>
      <PageHeader title={`${JOURNAL_YEAR} bucket list`} note={rows.length > 0 ? `${done} of ${rows.length} done` : undefined} />
      <Loadable of={[items]}>
        <CheckList {...listOf('bucket_items', rows, { done_on: null })} noun="wish" addLabel="Add an experience or a goal"
          onDone={(i, value) => store.save('bucket_items', { id: i.id }, { done: value, done_on: value ? (i.done_on ?? today()) : null })}
          extra={(i) => i.done && (
            <label className="flex items-center gap-2 text-[14px] text-ink-soft">Done on
              <input type="date" className="bg-transparent" value={i.done_on ?? ''} onChange={(e) => store.save('bucket_items', { id: i.id }, { done_on: e.target.value || null })} />
            </label>
          )} />
      </Loadable>
    </>
  )
}

import { CheckList, listOf } from '../../components/CheckList'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { WritingArea } from '../../components/Text'
import { JOURNAL_YEAR } from '../../config/journal'
import { useSections } from '../../data/useSections'
import { store, useRow, useRows } from '../../data/hooks'
import type { MonthItem, MonthItemKind } from '../../data/schema'
import { monthName, monthStart } from '../../lib/dates'

function MonthList({ month, kind, rows, title, add }: { month: number; kind: MonthItemKind; rows: MonthItem[]; title: string; add: string }) {
  return (
    <section className="mb-6">
      <h2 className="heading mb-1">{title}</h2>
      <CheckList {...listOf('month_items', rows.filter((r) => r.kind === kind), { month_start: monthStart(JOURNAL_YEAR, month), kind })} noun={title.toLowerCase()} addLabel={add} />
    </section>
  )
}

const useMonthItems = (month: number) => useRows('month_items', [['month_start', 'eq', monthStart(JOURNAL_YEAR, month)]])

export function MonthlyGoals({ month }: { month: number }) {
  const items = useMonthItems(month)
  return (
    <>
      <PageHeader title="Goals and intentions" note={`What matters in ${monthName(month)}.`} />
      <Loadable of={[items]}>
        <MonthList month={month} kind="goal" rows={items.rows} title="Goals" add="Add a goal" />
        <MonthList month={month} kind="priority" rows={items.rows} title="Priorities" add="Add a priority" />
      </Loadable>
    </>
  )
}

export function MonthlyOutlook({ month }: { month: number }) {
  const items = useMonthItems(month)
  const key = { month_start: monthStart(JOURNAL_YEAR, month) }
  const page = useRow('month_pages', key)
  const { shows, query: sections } = useSections()
  return (
    <>
      <PageHeader title="Looking ahead" />
      <Loadable of={[items, page, sections]}>
        <MonthList month={month} kind="look_forward" rows={items.rows} title="Things to look forward to" add="Add something" />
        {shows('month_reminders', items.rows.some((r) => r.kind === 'reminder')) && <MonthList month={month} kind="reminder" rows={items.rows} title="Important reminders" add="Add a reminder" />}
        {shows('month_notes', page.row?.notes) && (
          <>
            <h2 className="heading mb-1">Notes</h2>
            <WritingArea ruled lines={6} label="Notes for the month" className="flex-1" value={page.row?.notes ?? ''}
              onChange={(notes) => store.save('month_pages', key, { notes }, { typing: true })} />
          </>
        )}
      </Loadable>
    </>
  )
}

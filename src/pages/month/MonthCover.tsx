import { ILLUSTRATIONS } from '../../components/MonthFlowers'
import { Loadable } from '../../components/Loadable'
import { WritingArea } from '../../components/Text'
import { JOURNAL_YEAR } from '../../config/journal'
import { MONTH_THEMES } from '../../config/months'
import { store, useRow } from '../../data/hooks'
import { monthName, monthStart } from '../../lib/dates'

export function MonthCover({ month }: { month: number }) {
  const key = { month_start: monthStart(JOURNAL_YEAR, month) }
  const page = useRow('month_pages', key)
  const theme = MONTH_THEMES[month]!
  const Illustration = ILLUSTRATIONS[theme.illustration]
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center">
      <Illustration className="h-[min(44vh,360px)] max-w-full text-brown" />
      <h1 className="mt-5 font-serif text-[clamp(56px,9vh,80px)] font-medium leading-none">{monthName(month)}</h1>
      <p className="mt-2 font-serif text-[22px] text-ink-soft">{JOURNAL_YEAR}</p>
      <div className="mt-6 w-full max-w-[380px]">
        <Loadable of={[page]}>
          <WritingArea label="Quote for the month" className="hand pb-2 text-center !leading-[1.6]" value={page.row?.quote ?? theme.quote} placeholder="A line for this month" maxLength={240}
            onChange={(quote) => store.save('month_pages', key, { quote }, { typing: true })} />
        </Loadable>
      </div>
    </div>
  )
}

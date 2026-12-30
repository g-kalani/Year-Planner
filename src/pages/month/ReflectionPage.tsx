import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { WritingArea } from '../../components/Text'
import { JOURNAL_YEAR } from '../../config/journal'
import { REFLECTION_PROMPTS } from '../../config/sections'
import { useSections } from '../../data/useSections'
import { store, useRows } from '../../data/hooks'
import { monthName, monthStart } from '../../lib/dates'
import { MonthRecap } from './MonthRecap'

export function ReflectionPage({ month }: { month: number }) {
  const month_start = monthStart(JOURNAL_YEAR, month)
  const answers = useRows('month_reflections', [['month_start', 'eq', month_start]])
  const { shows, query: sections } = useSections()
  const answer = (prompt: string) => answers.rows.find((a) => a.prompt === prompt)?.body ?? ''
  return (
    <>
      <PageHeader title={`Looking back on ${monthName(month)}`} />
      <MonthRecap month={month} />
      <Loadable of={[answers, sections]}>
        <div className="flex flex-1 flex-col justify-between gap-4">
          {Object.entries(REFLECTION_PROMPTS).filter(([prompt]) => shows(`ask_${prompt}`, answer(prompt))).map(([prompt, title]) => (
            <section key={prompt}>
              <h2 className="heading text-[19px]">{title}</h2>
              <WritingArea ruled lines={2} label={title} value={answer(prompt)}
                onChange={(body) => store.save('month_reflections', { month_start, prompt }, { body }, { typing: true })} />
            </section>
          ))}
        </div>
      </Loadable>
    </>
  )
}

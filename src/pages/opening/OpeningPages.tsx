import { useNavigate } from 'react-router-dom'
import { IndexList } from '../../book/IndexList'
import { monthSlug, pagePath } from '../../book/paths'
import { useToday } from '../../book/useToday'
import { Branch, Sprig } from '../../components/Botanicals'
import { CheckList, listOf } from '../../components/CheckList'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { TextLine, WritingArea } from '../../components/Text'
import { DEFAULT_SUBTITLE, JOURNAL_YEAR } from '../../config/journal'
import { store, useRow, useRows } from '../../data/hooks'
import type { GoalCategory, JournalText } from '../../data/schema'
import { daysOfMonth, MONTH_NAMES, parts, weekdayIndex } from '../../lib/dates'

function useText(key: JournalText['key']) {
  const query = useRow('journal_texts', { key })
  return { query, body: query.row?.body, write: (body: string) => store.save('journal_texts', { key }, { body }, { typing: true }) }
}

export function TitlePage() {
  const { query, body, write } = useText('cover_subtitle')
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center">
      <Sprig className="mb-6 h-[min(30vh,230px)] text-brown" />
      <h1 className="font-serif text-[84px] font-medium leading-none oldstyle-nums">{JOURNAL_YEAR}</h1>
      <span className="my-5 h-px w-16 bg-taupe" />
      <Loadable of={[query]}>
        <TextLine label="Subtitle" className="text-center font-serif text-[26px] italic" value={body ?? DEFAULT_SUBTITLE}
          placeholder={DEFAULT_SUBTITLE} maxLength={80} onChange={write} />
      </Loadable>
    </div>
  )
}

export const ContentsPage = () => (
  <>
    <PageHeader title="Contents" />
    <IndexList />
  </>
)

export function WelcomePage() {
  const { query, body, write } = useText('welcome')
  return (
    <>
      <PageHeader title="Welcome" />
      <Loadable of={[query]}>
        <WritingArea ruled lines={16} label="Welcome message" value={body ?? ''} onChange={write} className="flex-1"
          placeholder="A few words to begin the year. Who are you today, and what do you hope this book will hold?" />
      </Loadable>
    </>
  )
}

export function LetterPage() {
  const { query, body, write } = useText('letter')
  return (
    <>
      <PageHeader title="A letter to my future self" note={`To be read on 31 December ${JOURNAL_YEAR}.`} />
      <Loadable of={[query]}>
        <WritingArea ruled lines={18} label="Letter to my future self" value={body ?? ''} onChange={write} className="flex-1" placeholder="Dear me," />
      </Loadable>
    </>
  )
}

export function AtAGlancePage() {
  const navigate = useNavigate()
  const today = useToday()
  return (
    <>
      <PageHeader title={`${JOURNAL_YEAR} at a glance`} />
      <div className="grid flex-1 grid-cols-3 content-between gap-x-5 gap-y-4 max-[420px]:grid-cols-2">
        {MONTH_NAMES.map((name, i) => {
          const month = i + 1
          const days = daysOfMonth(JOURNAL_YEAR, month)
          return (
            <button key={name} aria-label={`Open ${name}`}
              onClick={() => navigate(pagePath(monthSlug(month)))}
              className="self-start rounded-[2px] p-1 text-left transition-colors hover:bg-cream/60">
              <span className="mb-1 block border-b border-rule font-serif text-[18px] font-semibold">{name}</span>
              <span className="grid grid-cols-7 text-center text-[11px] leading-[1.45] text-ink-soft" aria-hidden="true">
                {days.map((d, n) => (
                  <span key={d} style={n === 0 ? { gridColumnStart: weekdayIndex(d) + 1 } : undefined}
                    className={d === today ? 'rounded-full bg-rose font-medium text-ink' : ''}>{parts(d).day}</span>
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </>
  )
}

const CATEGORY_NAMES: Record<GoalCategory, string> = {
  personal: 'Personal development',
  career: 'Career',
  health: 'Health and wellness',
  financial: 'Financial goals',
  hobbies: 'Hobbies and interests',
  experiences: 'Experiences',
}

export function YearlyGoalsPage({ categories, heading }: { categories: GoalCategory[]; heading: string }) {
  const goals = useRows('yearly_goals')
  return (
    <>
      <PageHeader title={heading} />
      <Loadable of={[goals]}>
        <div className="flex flex-1 flex-col gap-6">
          {categories.map((category) => {
            return (
              <section key={category} className="flex-1">
                <h2 className="heading mb-1">{CATEGORY_NAMES[category]}</h2>
                <CheckList {...listOf('yearly_goals', goals.rows.filter((g) => g.category === category), { category })} noun="goal" addLabel="Add a goal" />
              </section>
            )
          })}
        </div>
      </Loadable>
      <Branch className="mx-auto mt-4 h-8 shrink-0 text-taupe" />
    </>
  )
}

import { lazy, type ReactNode } from 'react'
import { JOURNAL_YEAR } from '../config/journal'
import { MONTH_NAMES } from '../lib/dates'
import { MemoriesCollection } from './extras/MemoryCollage'
import { NotebookList, NotebookPage } from './extras/Notebook'
import { SundayReset, WeekReview } from './extras/SundayReset'
import { monthlySection } from './month/MonthlySection'
import { BucketList } from './opening/BucketList'
import { ImportantDatesPage } from './opening/ImportantDatesPage'
import { AtAGlancePage, ContentsPage, LetterPage, TitlePage, WelcomePage, YearlyGoalsPage } from './opening/OpeningPages'
import { VisionBoard } from './opening/VisionBoard'
import { TodayEvening, TodayPage } from './today/TodayPage'

// Opened now and then, so they are fetched when they are.
const BackupPage = lazy(() => import('./extras/BackupPage').then((m) => ({ default: m.BackupPage })))
const RepeatingTasks = lazy(() => import('./extras/RepeatingTasks').then((m) => ({ default: m.RepeatingTasks })))
const SearchPage = lazy(() => import('./extras/SearchPage').then((m) => ({ default: m.SearchPage })))
const TrackerSettings = lazy(() => import('./extras/TrackerSettings').then((m) => ({ default: m.TrackerSettings })))
const YearInPixels = lazy(() => import('./opening/YearInPixels').then((m) => ({ default: m.YearInPixels })))

export interface PageDef {
  slug: string
  title: string
  /** Name inside its own section, where the month is already clear. */
  short?: string
  group: 'opening' | 'month' | 'week' | 'extras'
  month?: number
  /** Left out of the index because its neighbour stands for both. */
  unlisted?: boolean
  /** Left out on narrow screens, where the page before it holds both halves. */
  spreadOnly?: boolean
  render(): ReactNode
}

/** The whole book, in order. Pages 2i and 2i + 1 face each other. */
export const PAGES: PageDef[] = [
  { slug: 'title', title: 'Title page', group: 'opening', render: () => <TitlePage /> },
  { slug: 'contents', title: 'Contents', group: 'opening', unlisted: true, render: () => <ContentsPage /> },
  { slug: 'today', title: 'Today', group: 'extras', render: () => <TodayPage /> },
  { slug: 'today-evening', title: 'Today, continued', group: 'extras', unlisted: true, spreadOnly: true, render: () => <TodayEvening /> },
  { slug: 'welcome', title: 'Welcome', group: 'opening', render: () => <WelcomePage /> },
  { slug: 'at-a-glance', title: `${JOURNAL_YEAR} at a glance`, group: 'opening', render: () => <AtAGlancePage /> },
  { slug: 'yearly-goals', title: 'Yearly goals', group: 'opening', render: () => <YearlyGoalsPage heading="Yearly goals" categories={['personal', 'career', 'health']} /> },
  { slug: 'yearly-goals-2', title: 'Yearly goals, continued', group: 'opening', unlisted: true, render: () => <YearlyGoalsPage heading="And also" categories={['financial', 'hobbies', 'experiences']} /> },
  { slug: 'vision-board', title: 'Vision board', group: 'opening', render: () => <VisionBoard side={0} /> },
  { slug: 'vision-board-2', title: 'Vision board, continued', group: 'opening', unlisted: true, render: () => <VisionBoard side={1} /> },
  { slug: 'bucket-list', title: 'Bucket list', group: 'opening', render: () => <BucketList /> },
  { slug: 'important-dates', title: 'Important dates', group: 'opening', render: () => <ImportantDatesPage /> },
  { slug: 'letter', title: 'Letter to my future self', group: 'opening', render: () => <LetterPage /> },
  { slug: 'year-in-pixels', title: 'Year in Pixels', group: 'opening', render: () => <YearInPixels /> },
  ...MONTH_NAMES.flatMap((_, i) => monthlySection(i + 1)),
  { slug: 'search', title: 'Search', group: 'extras', render: () => <SearchPage /> },
  { slug: 'repeating-tasks', title: 'Repeating tasks', group: 'extras', render: () => <RepeatingTasks /> },
  { slug: 'memories', title: `Memories of ${JOURNAL_YEAR}`, group: 'extras', render: () => <MemoriesCollection side={0} /> },
  { slug: 'memories-2', title: `Memories of ${JOURNAL_YEAR}, continued`, group: 'extras', unlisted: true, render: () => <MemoriesCollection side={1} /> },
  { slug: 'sunday-reset', title: 'Sunday Reset', group: 'extras', render: () => <SundayReset /> },
  { slug: 'week-review', title: 'Looking over the week', group: 'extras', unlisted: true, render: () => <WeekReview /> },
  { slug: 'brain-dump', title: 'Brain Dump', group: 'extras', render: () => <NotebookList kind="brain_dump" title="Brain Dump" invitation="Put it all down here. It does not have to make sense yet." writingSlug="brain-dump-page" /> },
  { slug: 'brain-dump-page', title: 'Brain Dump, open note', group: 'extras', unlisted: true, render: () => <NotebookPage kind="brain_dump" /> },
  { slug: 'notes', title: 'Notes', group: 'extras', render: () => <NotebookList kind="general" title="Notes" invitation="Lists, ideas and anything that has no other page." writingSlug="notes-page" /> },
  { slug: 'notes-page', title: 'Notes, open note', group: 'extras', unlisted: true, render: () => <NotebookPage kind="general" /> },
  { slug: 'tracker-settings', title: 'Settings', group: 'extras', render: () => <TrackerSettings /> },
  { slug: 'backup', title: 'Backup and account', group: 'extras', render: () => <BackupPage /> },
]

const indexes = new Map(PAGES.map((p, i) => [p.slug, i]))
export const pageIndex = (slug: string) => indexes.get(slug) ?? -1

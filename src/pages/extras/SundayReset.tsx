import { nearestWeek, WEEKS } from '../../book/paths'
import { useToday } from '../../book/useToday'
import { Branch } from '../../components/Botanicals'
import { BackupReminder } from '../../components/BackupReminder'
import { CheckList, Checkbox } from '../../components/CheckList'
import { TaskMove } from '../../components/DayTasks'
import { Icon } from '../../components/Icon'
import { Loadable } from '../../components/Loadable'
import { PageHeader } from '../../components/PageHeader'
import { byPosition, nextPosition, store, useRows, useShared } from '../../data/hooks'
import { saveTask, useTasks } from '../../data/tasks'
import { weekdayName, weekRange } from '../../lib/dates'
import { WeekList } from '../week/WeeklySpread'

/** The week shown on both facing pages: this week, until another is chosen. */
function useResetWeek() {
  const today = useToday()
  const [chosen, setChosen] = useShared<number | null>('reset/week', null)
  const week = WEEKS.find((w) => w.number === chosen) ?? nearestWeek(today)
  const at = WEEKS.indexOf(week)
  return { week, previous: WEEKS[at - 1], next: WEEKS[at + 1], choose: setChosen }
}

export function SundayReset() {
  const { week, previous, next, choose } = useResetWeek()
  const items = useRows('reset_items')
  const checks = useRows('reset_checks', [['week_start', 'eq', week.start]])
  const ticked = (id: string) => checks.rows.some((c) => c.item_id === id && c.done)
  // An item taken off the list stays visible in the weeks where it was ticked.
  const rows = items.rows.filter((i) => !i.archived || ticked(i.id)).sort(byPosition).map((i) => ({ ...i, text: i.label, done: ticked(i.id) }))
  return (
    <>
      <PageHeader title="Sunday Reset" note={`Week ${week.number}, ${weekRange(week)}`} aside={
        <span className="flex">
          <button className="btn-icon" aria-label="Previous week" disabled={!previous} onClick={() => choose(previous!.number)}><Icon name="left" /></button>
          <button className="btn-icon" aria-label="Next week" disabled={!next} onClick={() => choose(next!.number)}><Icon name="right" /></button>
        </span>
      } />
      <Loadable of={[items, checks]}>
        <p className="mb-3 text-ink-soft">The list is the same every week. The ticks belong to this one.</p>
        <div className="text-[18px] [&_li]:py-1.5">
          <CheckList items={rows} noun="reset item" addLabel="Add your own"
            onAdd={(label) => store.create('reset_items', { id: crypto.randomUUID(), label, position: nextPosition(items.rows), archived: false })}
            onText={(i, label) => store.save('reset_items', { id: i.id }, { label }, { typing: true })}
            onDone={(i, done) => store.save('reset_checks', { week_start: week.start, item_id: i.id }, { done })}
            onRemove={(i) => store.save('reset_items', { id: i.id }, { archived: true })}
            onRestore={(i) => store.save('reset_items', { id: i.id }, { archived: false })} />
        </div>
      </Loadable>
      <BackupReminder className="mt-4" />
      <Branch className="mx-auto mt-auto h-10 shrink-0 text-taupe" />
    </>
  )
}

export function WeekReview() {
  const { week } = useResetWeek()
  const following = WEEKS.find((w) => w.number === week.number + 1)
  const tasks = useTasks(week.start, week.end)
  const items = useRows('week_items', [['week_start', 'eq', (following ?? week).start]])
  const open = tasks.rows.filter((t) => !t.done).sort((a, b) => a.task_date.localeCompare(b.task_date) || byPosition(a, b))
  return (
    <>
      <PageHeader title="Looking over the week" />
      <Loadable of={[...tasks.queries, items]}>
        <section className="mb-8">
          <h2 className="heading mb-1">Unfinished tasks</h2>
          {open.length === 0 ? <p className="text-ink-soft">{tasks.rows.length ? 'Everything is done.' : 'No tasks were written this week.'}</p> : (
            <ul>
              {open.map((t) => (
                <li key={t.id} className="flex items-start gap-2.5 py-1">
                  <Checkbox checked={false} label={`${t.title}, done`} onChange={() => saveTask(t, { done: true })} />
                  <span className="min-w-0 flex-1 break-words">{t.title}</span>
                  <span className="label mt-0.5">{weekdayName(t.task_date)}</span>
                  <TaskMove task={t} className="!min-h-0">Move</TaskMove>
                </li>
              ))}
            </ul>
          )}
        </section>
        {following && <WeekList week={following} kind="priority" title={`Priorities for week ${following.number}`} add="Add a priority" rows={items.rows} />}
      </Loadable>
    </>
  )
}

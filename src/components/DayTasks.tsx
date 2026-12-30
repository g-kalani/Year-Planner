import { useState } from 'react'
import { byPosition } from '../data/hooks'
import type { Task } from '../data/schema'
import { addTask, FIRST_DAY, LAST_DAY, moveTask, placesFor, removeTask, restoreTask, saveTask } from '../data/tasks'
import { longDate, weekdayName, type ISODate } from '../lib/dates'
import { isOccurrence } from '../lib/repeats'
import { CheckList, type CheckItem } from './CheckList'
import { Icon } from './Icon'
import { Popover } from './Popover'
import { notify } from './Toast'

export function moveAndTell(task: Task, date: ISODate) {
  notify(`Moved “${task.title}” to ${weekdayName(date)}, ${longDate(date).replace(/ \d+$/, '')}`, moveTask(task, date))
}

/** Sends a task to another day, or lets it go. */
export function TaskMove({ task, className = '', children }: { task: Task; className?: string; children?: React.ReactNode }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [date, setDate] = useState('')
  const go = (to: ISODate) => { setAnchor(null); moveAndTell(task, to) }
  const item = 'rounded-[2px] px-2 py-1.5 text-left hover:bg-cream/70 [@media(pointer:coarse)]:min-h-10'
  return (
    <>
      <button type="button" className={children ? `btn-quiet ${className}` : `btn-icon ${className}`} aria-label={`Move ${task.title || 'task'}`} title="Move to another day"
        aria-haspopup="dialog" aria-expanded={anchor !== null} onClick={(e) => setAnchor(anchor ? null : e.currentTarget)}>{children ?? <Icon name="later" size={15} />}</button>
      {anchor && (
        <Popover anchor={anchor} label={`Move ${task.title || 'task'}`} onClose={() => setAnchor(null)}>
          <div className="flex w-[230px] flex-col">
            {placesFor(task).map((p) => <button key={p.date} type="button" className={item} onClick={() => go(p.date)}>{p.label}</button>)}
            <form className="flex items-center justify-between gap-2 px-2 py-1" onSubmit={(e) => { e.preventDefault(); if (date && date !== task.task_date) go(date) }}>
              <input type="date" aria-label="Another day" required min={FIRST_DAY} max={LAST_DAY} className="min-w-0 bg-transparent text-[15px]" value={date} onChange={(e) => setDate(e.target.value)} />
              <button className="btn-quiet" disabled={!date}>Move</button>
            </form>
            <button type="button" className={`${item} mt-1 border-t border-rule text-ink-soft`}
              onClick={() => { setAnchor(null); removeTask(task); notify(`Let go of “${task.title}”`, () => restoreTask(task)) }}>Let it go</button>
          </div>
        </Popover>
      )}
    </>
  )
}

/** The tasks of one day. */
export function DayTasks({ date, tasks }: { date: ISODate; tasks: Task[] }) {
  const own = tasks.filter((t) => t.task_date === date).sort(byPosition)
  return (
    <CheckList<Task & CheckItem> items={own.map((t) => ({ ...t, text: t.title }))} noun="task" addLabel="Add a task"
      onAdd={(title) => addTask(date, title, own)}
      onText={(t, title) => saveTask(t, { title }, true)}
      onDone={(t, done) => saveTask(t, { done })}
      onRemove={removeTask}
      onRestore={({ text: title, ...t }) => restoreTask({ ...t, title })}
      tools={(t) => (
        <>
          {isOccurrence(t) && <span className="mt-[5px] text-ink-soft" title="Repeats"><Icon name="repeat" size={14} /><span className="sr-only">Repeats</span></span>}
          <TaskMove task={t} className="row-tools -my-1" />
        </>
      )} />
  )
}

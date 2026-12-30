import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Row } from '../../src/data/store'

const { tables } = vi.hoisted(() => ({ tables: new Map<string, Record<string, unknown>[]>() }))
vi.mock('../../src/data/supabaseBackend', () => ({
  supabaseBackend: () => ({
    read: async (t: string) => structuredClone(tables.get(t) ?? []),
    write: async (t: string, key: Row, patch: Row) => {
      const rows = tables.get(t) ?? []
      const old = rows.find((r) => Object.entries(key).every(([c, v]) => r[c] === v))
      if (old) Object.assign(old, patch)
      else rows.push({ ...key, ...patch })
      tables.set(t, rows)
    },
    remove: async (t: string, key: Row) => { tables.set(t, (tables.get(t) ?? []).filter((r) => !Object.entries(key).every(([c, v]) => r[c] === v))) },
  }),
}))

import { store } from '../../src/data/hooks'
import { HabitTracker } from '../../src/pages/month/HabitTracker'
import { legendOf, markOf, SLEEP } from '../../src/pages/month/trackerMarks'
import { upgradeFromFirst, type Backup } from '../../src/lib/backup'
import { SleepTracker } from '../../src/pages/month/SleepTracker'
import { WeekdaysPage } from '../../src/pages/week/WeeklySpread'
import { weeksOfYear } from '../../src/lib/dates'
import { occurrenceId } from '../../src/lib/repeats'
import { TodayEvening, TodayPage } from '../../src/pages/today/TodayPage'
import { backupDue } from '../../src/components/BackupReminder'

// jsdom has no modal dialogs.
HTMLDialogElement.prototype.showModal = function () { this.open = true }
HTMLDialogElement.prototype.close = function () { this.open = false }

beforeEach(() => {
  store.clear()
  tables.clear()
  tables.set('settings', [{ user_id: 'u', anxiety_max: 5, water_target: 8 }])
  tables.set('mood_levels', [{ id: 'good', label: 'Good', colour: '#A5A58B', position: 1 }, { id: 'low', label: 'Low', colour: '#B99B83', position: 2 }])
  tables.set('health_levels', [{ id: 'well', label: 'Well', colour: '#A9C191', position: 1 }, { id: 'tired', label: 'Tired', colour: '#BDB4DA', position: 2 }])
  tables.set('habits', [['mood', 'Mood', 'mood'], ['health', 'Health', 'health'], ['exercise', 'Exercise', 'check'], ['secret', 'Secret', 'check'], ['water', 'Water', 'water']]
    .map(([id, label, kind], position) => ({ id, label, kind, position, hidden: id === 'secret' })))
})
const show = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>)
const flush = () => act(() => store.flush())

describe('daily tasks', () => {
  it('adds with Enter, completes, edits, and removes an emptied line', async () => {
    const user = userEvent.setup()
    show(<WeekdaysPage week={weeksOfYear(2027)[1]!} />)
    const day = within(await screen.findByRole('region', { name: 'Monday, 4 January 2027' }))
    await user.type(day.getByLabelText('Add a task'), 'First{Enter}Second{Enter}')
    expect(day.getAllByLabelText('Edit task').map((e) => (e as HTMLTextAreaElement).value)).toEqual(['First', 'Second'])
    await user.click(day.getByRole('checkbox', { name: 'First, done' }))
    await user.type(day.getAllByLabelText('Edit task')[0]!, '!')
    await flush()
    expect(tables.get('tasks')).toMatchObject([{ title: 'First!', done: true, task_date: '2027-01-04' }, { title: 'Second', done: false }])
    await user.clear(day.getAllByLabelText('Edit task')[1]!)
    await user.tab()
    await flush()
    expect(tables.get('tasks')).toHaveLength(1)
  })
})

describe('repeating tasks', () => {
  const id = '11111111-1111-4111-8111-111111111111'
  it('show up by themselves, are written down when ticked, and leave one day without leaving the others', async () => {
    const user = userEvent.setup()
    tables.set('task_repeats', [{ id, title: 'Water the plants', weekdays: [0, 2], month_day: null, starts_on: '2027-01-04', ends_on: null }])
    show(<WeekdaysPage week={weeksOfYear(2027)[1]!} />)
    const monday = within(await screen.findByRole('region', { name: 'Monday, 4 January 2027' }))
    const wednesday = within(screen.getByRole('region', { name: 'Wednesday, 6 January 2027' }))
    expect(screen.getAllByDisplayValue('Water the plants')).toHaveLength(2)
    await user.click(monday.getByRole('checkbox', { name: 'Water the plants, done' }))
    await flush()
    expect(tables.get('tasks')).toMatchObject([{ id: occurrenceId(id, '2027-01-04'), title: 'Water the plants', done: true, task_date: '2027-01-04' }])
    await user.click(wednesday.getByRole('button', { name: 'Remove Water the plants' }))
    await flush()
    expect(wednesday.queryByDisplayValue('Water the plants')).toBeNull()
    expect(monday.getByDisplayValue('Water the plants')).toBeInTheDocument()
    expect(tables.get('tasks')).toMatchObject([{}, { id: occurrenceId(id, '2027-01-06'), dropped: true }])
  })
})

describe('today', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 0, 12, 9) }) })
  afterEach(() => { vi.useRealTimers() })

  it('gathers tasks, dates and what is left over, and moves a task to today', async () => {
    const user = userEvent.setup()
    tables.set('tasks', [{ id: 'old', task_date: '2027-01-10', title: 'Post the parcel', done: false, position: 1 }])
    tables.set('events', [{ id: 'e', event_date: '2027-01-12', title: 'Birthday of Ana', kind: 'birthday', notes: '' }])
    show(<TodayPage />)
    expect(await screen.findByText('Birthday of Ana')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Do Post the parcel today' }))
    await flush()
    expect(tables.get('tasks')).toMatchObject([{ id: 'old', task_date: '2027-01-12' }])
    expect(screen.queryByText('Left from earlier days')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Move Post the parcel' }))
    await user.click(screen.getByRole('button', { name: 'Tomorrow' }))
    await flush()
    expect(tables.get('tasks')).toMatchObject([{ task_date: '2027-01-13' }])
  })

  it('records each tracker with one press, and clears it with another', async () => {
    const user = userEvent.setup()
    show(<TodayEvening />)
    const mood = within(await screen.findByRole('group', { name: 'Mood' }))
    await user.click(mood.getByRole('button', { name: 'Good' }))
    await user.click(screen.getByRole('button', { name: 'One glass more' }))
    await user.click(within(screen.getByRole('group', { name: 'Exercise' })).getByRole('button', { name: 'partly' }))
    await user.type(screen.getByLabelText('Something small will do'), 'Soup{Enter}')
    await flush()
    expect(tables.get('day_entries')).toMatchObject([{ entry_date: '2027-01-12', mood_id: 'good', water_glasses: 1, water_target: 8 }])
    expect(tables.get('habit_entries')).toMatchObject([{ habit_id: 'exercise', state: 'partial' }])
    expect(tables.get('gratitude_entries')).toMatchObject([{ entry_date: '2027-01-12', body: 'Soup' }])
    await user.click(mood.getByRole('button', { name: 'Good' }))
    await flush()
    expect(tables.get('day_entries')).toMatchObject([{ mood_id: null }])
  })
})

describe('sections', () => {
  it('can be hidden, unless something is written in them', async () => {
    tables.set('settings', [{ user_id: 'u', anxiety_max: 5, water_target: 8, hidden_sections: ['week_reminders', 'day_notes'] }])
    tables.set('day_notes', [{ note_date: '2027-01-05', body: 'Kept' }])
    show(<WeekdaysPage week={weeksOfYear(2027)[1]!} />)
    expect(await screen.findByDisplayValue('Kept')).toBeInTheDocument()
    expect(screen.queryByText('Reminders')).toBeNull()
    expect(screen.queryByLabelText('Notes for Monday')).toBeNull()
    expect(screen.getByText('Priorities')).toBeInTheDocument()
  })
})

describe('backup reminder', () => {
  it('waits two weeks from the last copy, or from the start of the year', () => {
    expect(backupDue(null, '2027-01-14')).toBe(false)
    expect(backupDue(null, '2027-01-15')).toBe(true)
    expect(backupDue('2027-03-01T12:00:00Z', '2027-03-14')).toBe(false)
    expect(backupDue('2027-03-01T12:00:00Z', '2027-03-15')).toBe(true)
  })
})

describe('habit tracker', () => {
  it('has a row for each real day, and cycles simple states', async () => {
    const user = userEvent.setup()
    const { container } = show(<HabitTracker month={1} />)
    const cell = await screen.findByRole('button', { name: 'Exercise, 31 January 2027: not recorded' })
    expect(container.querySelectorAll('[data-date]')).toHaveLength(31)
    for (const [state, value] of [['done', 'done'], ['partly', 'partial'], ['not done', 'missed'], ['not recorded', null]] as const) {
      await user.click(cell)
      expect(cell).toHaveAccessibleName(`Exercise, 31 January 2027: ${state}`)
      await flush()
      expect(tables.get('habit_entries')).toMatchObject(value ? [{ entry_date: '2027-01-31', habit_id: 'exercise', state: value }] : [])
    }
    expect(tables.get('day_entries') ?? []).toHaveLength(0)
    expect(screen.queryByRole('button', { name: /^Secret/ })).toBeNull()
  })
  it('records and clears a mood without touching the rest of the day', async () => {
    const user = userEvent.setup()
    tables.set('day_entries', [{ entry_date: '2027-01-03', mood_id: null, anxiety: 4 }])
    show(<HabitTracker month={1} />)
    await user.click(await screen.findByRole('button', { name: /^Mood, 3 January/ }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Low' }))
    await flush()
    expect(tables.get('day_entries')).toMatchObject([{ mood_id: 'low', anxiety: 4 }])
    await user.click(screen.getByRole('button', { name: 'Mood, 3 January 2027: Low' }))
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    await flush()
    expect(tables.get('day_entries')).toMatchObject([{ mood_id: null, anxiety: 4 }])
  })
})

describe('tracker marks', () => {
  const day = (patch: object) => ({ moods: [], health: [], day: () => ({ entry_date: 'd', mood_id: null, anxiety: null, health_id: null, water_glasses: null, water_target: null, ...patch }), check: () => undefined })
  const water = { id: 'water', label: 'Water', kind: 'water' as const }
  const night = (minutes: number) => ({ ...day({}), sleep: () => ({ sleep_date: 'd', slept_at: null, woke_at: null, adjusted: false, minutes_by_hour: [Math.min(minutes, 60), ...Array(23).fill(0)].map((m, i) => i === 0 ? m : Math.max(0, Math.min(60, minutes - i * 60))) }) })
  it('counts water in glasses against the target of that day', () => {
    expect(markOf(water, 'd', day({}))).toBeUndefined()
    expect(markOf(water, 'd', day({ water_glasses: 0, water_target: 8 }))).toMatchObject({ key: 'some', text: '0', label: '0 of 8 glasses' })
    expect(markOf(water, 'd', day({ water_glasses: 5, water_target: 10 }))).toMatchObject({ key: 'half', share: 0.5 })
    expect(markOf(water, 'd', day({ water_glasses: 9, water_target: 8 }))).toMatchObject({ key: 'full', share: 1, text: '9' })
  })
  it('turns a night into hours of sleep', () => {
    expect(markOf(SLEEP, 'd', night(0))).toBeUndefined()
    expect(markOf(SLEEP, 'd', night(465))).toMatchObject({ key: '8', text: '8', label: '7 h 45' })
    expect(markOf(SLEEP, 'd', night(600))).toMatchObject({ key: '9', text: '10' })
    expect(markOf(SLEEP, 'd', night(90))).toMatchObject({ key: '4', text: '2' })
    expect(legendOf(SLEEP, day({})).map((m) => m.label)).toEqual(['4 h or less', '5 h', '6 h', '7 h', '8 h', '9 h or more'])
  })
})

describe('older backups', () => {
  it('are brought up to date without losing what still has a place', () => {
    const backup = { format: 'journal-2027', version: 1, exported_at: '', tables: {
      settings: [{ user_id: 'u', anxiety_max: 5, water_target_ml: 3000, water_glass_ml: 300 }],
      day_entries: [{ entry_date: '2027-01-02', mood_id: 'good', health: 'done', self_care: true, exercise: null, water_ml: 1500, water_target_ml: 3000 }],
    } } as unknown as Backup
    upgradeFromFirst(backup)
    expect(backup.version).toBe(2)
    expect(backup.tables.settings).toEqual([{ user_id: 'u', anxiety_max: 5, water_target: 10 }])
    expect(backup.tables.day_entries).toEqual([{ entry_date: '2027-01-02', mood_id: 'good', health_id: null, water_glasses: 5, water_target: 10 }])
    expect(backup.tables.habit_entries).toEqual([{ entry_date: '2027-01-02', habit_id: 'self_care', state: 'done' }])
  })
})

describe('sleep editor', () => {
  it('refuses equal times and keeps what was recorded', async () => {
    const user = userEvent.setup()
    tables.set('sleep_records', [{ sleep_date: '2027-01-02', slept_at: '23:00:00', woke_at: '07:00:00', minutes_by_hour: [...Array(7).fill(60), ...Array(16).fill(0), 60], adjusted: false }])
    show(<SleepTracker month={1} />)
    await user.click(await screen.findByRole('button', { name: /^Saturday 2 January 2027: 8 h, 11 PM to 7 AM/ }))
    const { fireEvent } = await import('@testing-library/react')
    fireEvent.change(screen.getByLabelText('Woke up'), { target: { value: '23:00' } })
    expect(screen.getByText('Those times are the same.')).toBeInTheDocument()
    await flush()
    expect(tables.get('sleep_records')![0]!.woke_at).toBe('07:00:00')
  })
})

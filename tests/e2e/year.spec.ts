import { daysOfMonth, longDate, MONTH_NAMES, weekdayIndex, weeksFiledUnderMonth, weeksTouchingMonth } from '../../src/lib/dates'
import { expect, on, open, png, saved, test } from './fixtures'

// Every kind of entry, in every month: written on its page, stored under its date, and shown again after a reload.
for (const [i, name] of MONTH_NAMES.entries()) {
  const month = i + 1, m = name.toLowerCase(), mm = String(month).padStart(2, '0')
  const days = daysOfMonth(2027, month), last = days.at(-1)!, monthStart = days[0]!

  test(`${name} keeps everything written in it`, async ({ journal: page, user }) => {
    test.setTimeout(60_000)
    const rows = async (table: string) => (await user.client.from(table).select('*')).data!

    await open(page, `${m}-calendar`)
    const calendar = on(page, `${m}-calendar`)
    await expect(calendar.getByRole('button', { name: new RegExp(`^\\d+ ${name} 2027`) })).toHaveCount(days.length)
    await expect(calendar.locator('tbody tr')).toHaveCount(weeksTouchingMonth(2027, month).length)
    await expect(calendar.locator('tbody tr').first().locator('td').nth(weekdayIndex(monthStart))).toContainText('1')
    await calendar.getByRole('button', { name: longDate(last), exact: true }).click()
    await page.getByRole('button', { name: 'Add to this day' }).click()
    await page.getByLabel('What').fill('Last day')
    await page.getByRole('button', { name: 'Add date' }).click()
    await page.getByRole('button', { name: 'Close', exact: true }).click()

    await open(page, `${m}-goals`)
    await page.getByLabel('Add a goal').fill(`A goal for ${name}`)
    await page.getByLabel('Add a goal').press('Enter')
    await page.getByLabel('Notes for the month').fill(`Notes for ${name}`)

    await open(page, `${m}-habits`)
    await expect(page.locator('[data-date]')).toHaveCount(days.length)
    await expect(page.locator('[data-sleep]')).toHaveCount(days.length)
    const cell = (habit: string) => page.locator(`[data-date="${last}"] [data-habit="${habit}"]`)
    await cell('mood').click()
    await page.getByRole('dialog').getByRole('button', { name: 'Good', exact: true }).click()
    await cell('outdoors').click()
    await cell('water').click()
    await page.getByRole('button', { name: 'One glass more' }).click()
    await page.keyboard.press('Escape')
    await page.locator(`[data-sleep="${last}"]`).getByRole('button', { name: /Edit$/ }).click()
    await page.getByLabel('Fell asleep').fill('22:30')
    await page.getByLabel('Woke up').fill('06:00')
    await page.getByRole('button', { name: 'Done', exact: true }).click()

    const week = weeksFiledUnderMonth(2027, month).at(-1)!
    await open(page, `week-${week.number}`)
    await expect(page.locator('[data-day]')).toHaveCount(7)
    const monday = page.locator(`[data-day="${week.start}"]`)
    await monday.getByLabel('Add a task').fill(`Task in ${name}`)
    await monday.getByLabel('Add a task').press('Enter')

    await open(page, `${m}-books`)
    await page.getByRole('button', { name: 'Add a book' }).click()
    await page.getByLabel('Title').fill(`Book of ${name}`)
    await page.getByRole('button', { name: 'Add book' }).click()
    await page.getByRole('button', { name: 'Add a film or show' }).click()
    await page.getByLabel('Title').fill(`Film of ${name}`)
    await page.getByRole('button', { name: 'Add to the page' }).click()

    await open(page, `${m}-gratitude`)
    await page.getByLabel('New gratitude entry').fill(`Thankful in ${name}`)
    await page.getByRole('button', { name: 'Keep this' }).click()
    await page.getByLabel('Something I accomplished').fill(`Done in ${name}`)

    await open(page, `${m}-scrapbook`)
    await page.getByRole('button', { name: 'Add a little memory' }).click()
    await page.getByLabel(/Choose photographs/).setInputFiles(png('a.png', 320, 240, [200, 170, 150]))
    await page.getByLabel('Title').fill(`Seen in ${name}`)
    await page.getByRole('button', { name: 'Add to the scrapbook' }).click()
    await expect(on(page, `${m}-scrapbook`).locator('[data-picture]')).toHaveCount(1)
    await saved(page)

    expect(await rows('events')).toMatchObject([{ event_date: last }])
    expect(await rows('month_items')).toMatchObject([{ month_start: monthStart }])
    expect(await rows('day_entries')).toMatchObject([{ entry_date: last, mood_id: 'good', water_glasses: 1 }])
    expect(await rows('habit_entries')).toMatchObject([{ entry_date: last, habit_id: 'outdoors', state: 'done' }])
    expect(await rows('sleep_records')).toMatchObject([{ sleep_date: last }])
    expect(await rows('tasks')).toMatchObject([{ task_date: week.start }])
    for (const table of ['books', 'shows', 'month_reflections', 'month_pages']) expect(await rows(table)).toMatchObject([{ month_start: monthStart }])
    expect((await rows('gratitude_entries'))[0].entry_date).toContain(`2027-${mm}-`)
    expect((await rows('memories'))[0].memory_date).toContain(`2027-${mm}-`)

    // Shown again, and only here.
    await page.reload()
    await expect(on(page, `${m}-scrapbook`).locator('[data-picture]')).toHaveCount(1)
    await open(page, `${m}-gratitude`)
    await expect(page.getByLabel('Gratitude entry', { exact: true })).toHaveValue(`Thankful in ${name}`)
    await expect(page.getByLabel('Something I accomplished')).toHaveValue(`Done in ${name}`)
    await open(page, `${m}-habits`)
    await expect(cell('mood')).toHaveAccessibleName(`Mood, ${longDate(last)}: Good`)
    await open(page, `week-${week.number}`)
    await expect(monday.getByLabel('Edit task')).toHaveValue(`Task in ${name}`)
    const other = MONTH_NAMES[(month + 5) % 12]!.toLowerCase()
    await open(page, `${other}-books`)
    await expect(page.getByText(`Book of ${name}`)).toHaveCount(0)

    // And in the pages of the whole year.
    await open(page, 'year-in-pixels')
    await page.getByRole('button', { name: 'Mood', exact: true }).click()
    await expect(page.locator(`[data-pixel="${last}"]`)).toHaveAttribute('data-mark', 'good')
    await page.locator(`[data-pixel="${last}"]`).click()
    await expect(page).toHaveURL(new RegExp(`${m}-habits$`))
    await expect(cell('mood')).toBeFocused()
    await open(page, 'important-dates')
    await expect(on(page, 'important-dates')).toContainText('Last day')
    await open(page, 'memories')
    await expect(on(page, 'memories')).toContainText(`Seen in ${name}`)
  })
}

test('a completely filled year is all there, and quick', async ({ journal: page, user }) => {
  test.setTimeout(60_000)
  const dates = MONTH_NAMES.flatMap((_, i) => daysOfMonth(2027, i + 1))
  const put = async (table: string, rows: object[]) => {
    for (let i = 0; i < rows.length; i += 1000) expect((await user.client.from(table).insert(rows.slice(i, i + 1000))).error).toBeNull()
  }
  await open(page, 'title')
  await put('day_entries', dates.map((entry_date, i) => ({ entry_date, mood_id: ['joyful', 'good', 'okay', 'low'][i % 4], anxiety: (i % 5) + 1, health_id: 'well', water_glasses: i % 9, water_target: 8 })))
  await put('habit_entries', dates.flatMap((entry_date) => ['self_care', 'exercise', 'meditation', 'outdoors'].map((habit_id) => ({ entry_date, habit_id, state: 'done' }))))
  await put('sleep_records', dates.map((sleep_date) => ({ sleep_date, minutes_by_hour: [...Array(8).fill(60), ...Array(16).fill(0)] })))
  await put('tasks', dates.flatMap((task_date) => [0, 1, 2, 3].map((position) => ({ task_date, title: `Task ${position}`, position }))))

  const start = Date.now()
  await open(page, 'year-in-pixels')
  await expect(page.locator('[data-mini][data-count="365"]')).toHaveCount(9)
  expect(Date.now() - start).toBeLessThan(8000)
  await page.getByRole('button', { name: 'Exercise', exact: true }).click()
  await expect(page.locator('[data-pixel][data-mark="done"]')).toHaveCount(365)

  // One stop for Tab, arrows from day to day.
  await expect(page.locator('[data-pixel][tabindex="0"]')).toHaveCount(1)
  await page.locator('[data-pixel="2027-03-31"]').focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('[data-pixel="2027-04-30"]')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('[data-pixel="2027-05-01"]')).toBeFocused()
  await expect(page).toHaveURL(/year-in-pixels$/)

  await open(page, 'backup')
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /JSON/ }).click()])
  const { readFileSync } = await import('node:fs')
  const { tables } = JSON.parse(readFileSync(await file.path(), 'utf8'))
  expect([tables.day_entries.length, tables.habit_entries.length, tables.tasks.length]).toEqual([365, 1460, 1460])
})

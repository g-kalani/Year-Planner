import type { Page } from '@playwright/test'
import { unzipSync } from 'fflate'
import type { TestUser } from '../support'
import { expect, on, open, png, saved, test } from './fixtures'

const letter = (page: Page) => page.getByRole('textbox', { name: 'Letter to my future self' })
const programKept = (page: Page) => page.evaluate(async () => { await navigator.serviceWorker.ready })
const keepCopy = async (page: Page) => {
  await open(page, 'backup')
  await programKept(page)
  await page.getByRole('checkbox', { name: 'Open without internet on this device' }).click()
  await expect(page.getByText('Your entries are kept on this device.')).toBeVisible()
}
/** The login ran out while the computer was off. */
const lapse = (page: Page) => page.evaluate(() => {
  const key = 'sb-127-auth-token', session = JSON.parse(localStorage.getItem(key)!)
  localStorage.setItem(key, JSON.stringify({ ...session, expires_at: 1000, expires_in: 0 }))
})
const written = async (user: TestUser, key: string) => (await user.client.from('journal_texts').select('body').eq('key', key)).data![0]?.body

test('with a copy on the device, the journal opens offline, and what is written there is sent later', async ({ journal: page, context, user }) => {
  await user.client.from('tasks').insert([{ task_date: '2027-01-12', title: 'Seen before' }])
  await open(page, 'letter')
  await letter(page).fill('Written at home')
  await saved(page)
  await keepCopy(page)
  await lapse(page)

  await context.setOffline(true)
  await page.goto('/journal/letter')
  await expect(letter(page)).toHaveValue('Written at home')
  // Pages that were never opened on this device are there as well.
  await page.goto('/journal/week-3')
  await expect(page.locator('[data-day="2027-01-12"]').getByLabel('Edit task')).toHaveValue('Seen before')
  await page.goto('/journal/letter')
  await letter(page).fill('Written on the train')
  await expect(page.getByText('Waiting to save')).toBeVisible()
  // Opened once more before there is a connection.
  await page.goto('/journal/letter')
  await expect(letter(page)).toHaveValue('Written on the train')
  expect(await written(user, 'letter')).toBe('Written at home')

  await context.setOffline(false)
  await saved(page)
  await expect.poll(() => written(user, 'letter')).toBe('Written on the train')
  await page.reload()
  await expect(letter(page)).toHaveValue('Written on the train')
})

test('an edit that did arrive is not sent again over something newer', async ({ journal: page, context, user }) => {
  await open(page, 'letter')
  await keepCopy(page)
  await open(page, 'letter')
  // The page is closed at once: its last message arrives, but it never hears so.
  await letter(page).fill('From this device')
  await page.goto('/icon.svg')
  await expect.poll(() => written(user, 'letter')).toBe('From this device')
  await context.setOffline(true)
  await page.goto('/journal/letter')
  await expect(letter(page)).toHaveValue('From this device')
  await user.client.from('journal_texts').update({ body: 'Newer, from a phone' }).eq('key', 'letter')
  await context.setOffline(false)
  await expect(letter(page)).toHaveValue('Newer, from a phone', { timeout: 15_000 })
  await saved(page)
  expect(await written(user, 'letter')).toBe('Newer, from a phone')
})

test('without a copy nothing is kept, and logging out removes one', async ({ journal: page, context }) => {
  const rows = () => page.evaluate(() => new Promise<number>((resolve, reject) => {
    const request = indexedDB.open('journal-device')
    request.onerror = () => reject(request.error!)
    request.onsuccess = () => {
      if (!request.result.objectStoreNames.contains('rows')) { request.result.close(); return resolve(0) }
      const count = request.result.transaction('rows').objectStore('rows').count()
      count.onsuccess = () => { request.result.close(); resolve(count.result) }
    }
  }))
  await open(page, 'today')
  await programKept(page)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('The journal could not be reached.')).toBeVisible()
  await context.setOffline(false)
  await open(page, 'backup')
  expect(await rows()).toBe(0)
  await keepCopy(page)
  expect(await rows()).toBeGreaterThan(10)
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect.poll(rows).toBe(0)
  expect(await page.evaluate(() => localStorage.getItem('journal-device-copy'))).toBeNull()
})

test('a full backup goes into the chosen folder every week, and only its own old files are removed', async ({ journal: page, user }) => {
  // A real folder needs the browser's own window. This one belongs to the page, and works the same otherwise.
  await page.addInitScript(() => { Object.assign(window, { showDirectoryPicker: () => navigator.storage.getDirectory() }) })
  await open(page, 'january-scrapbook')
  await page.getByRole('button', { name: 'Add a little memory' }).click()
  await page.getByLabel(/Choose photographs/).setInputFiles(png('a.png', 640, 400, [120, 150, 110]))
  await page.getByLabel('Title').fill('In the backup')
  await page.getByRole('button', { name: 'Add to the scrapbook' }).click()
  await saved(page)
  const own = `journal-2027-auto-${user.id.slice(0, 8)}-`
  await page.evaluate(async (names) => {
    const folder = await navigator.storage.getDirectory()
    for (const name of names) await folder.getFileHandle(name, { create: true })
  }, ['holiday.zip', 'journal-2027-auto-someone1-2026-01-01.zip', ...[1, 2, 3, 4].map((n) => `${own}2026-11-0${n}.zip`)])
  const files = () => page.evaluate(async () => { const names: string[] = []; for await (const n of (await navigator.storage.getDirectory()).keys()) names.push(n); return names.sort() })

  await open(page, 'backup')
  await page.getByRole('button', { name: 'Save copies automatically' }).click()
  await expect(page.getByText(/^Last saved on/)).toBeVisible()
  const after = await files()
  const newest = after.filter((n) => n.startsWith(own)).at(-1)!
  expect(after).toContain('holiday.zip')
  expect(after).toContain('journal-2027-auto-someone1-2026-01-01.zip')
  expect(after.filter((n) => n.startsWith(own))).toEqual([...[2, 3, 4].map((n) => `${own}2026-11-0${n}.zip`), newest])
  const bytes = await page.evaluate(async (name) => [...new Uint8Array(await (await (await (await navigator.storage.getDirectory()).getFileHandle(name)).getFile()).arrayBuffer())], newest)
  const zip = unzipSync(new Uint8Array(bytes))
  expect(JSON.parse(new TextDecoder().decode(zip['journal.json'])).tables.memories[0].title).toBe('In the backup')
  expect(Object.keys(zip).filter((n) => n.startsWith('pictures/'))).toHaveLength(1)
  await saved(page)
  expect((await user.client.from('settings').select('last_backup_at')).data![0]!.last_backup_at).not.toBeNull()

  // Eight days later it is made by itself.
  await page.clock.install({ time: new Date(Date.now() + 8 * 86_400_000) })
  await page.addInitScript(() => { const key = 'sb-127-auth-token', s = JSON.parse(localStorage.getItem(key)!); localStorage.setItem(key, JSON.stringify({ ...s, expires_at: 4_000_000_000 })) })
  await open(page, 'today')
  expect((await files()).filter((n) => n.startsWith(own)).at(-1)).toBe(newest)
  await page.clock.fastForward(31_000)
  await expect.poll(async () => (await files()).filter((n) => n.startsWith(own)).at(-1)).not.toBe(newest)
  expect((await files()).filter((n) => n.startsWith(own))).toHaveLength(4)
})

test('the year can be printed: what was written, and nothing else', async ({ journal: page, user }) => {
  const insert = async (table: string, rows: object[]) => { expect((await user.client.from(table).insert(rows, { defaultToNull: false })).error).toBeNull() }
  await user.client.rpc('ensure_journal_defaults')
  await insert('tasks', [{ task_date: '2027-01-12', title: 'Buy stamps', done: true }, { task_date: '2027-03-02', title: 'Plant peas' }])
  await insert('task_repeats', [{ title: 'Water the plants', weekdays: [0], starts_on: '2027-01-04' }])
  await insert('gratitude_entries', [{ entry_date: '2027-03-05', body: 'The first warm day' }])
  await insert('day_entries', [{ entry_date: '2027-03-05', mood_id: 'joyful' }])
  await insert('notes', [{ kind: 'brain_dump', title: 'Private thought', body: 'Hmm' }])
  await page.addInitScript(() => { Object.assign(window, { print: () => { document.body.dataset.printed = 'yes' } }) })
  await open(page, 'backup')
  await page.getByRole('button', { name: 'Print a month or the year' }).click()
  const months = page.locator('[data-print-month]')
  await expect(months).toHaveCount(2)
  await expect(months.first()).toContainText('Buy stamps')
  await expect(months.last()).toContainText('The first warm day')
  await expect(page.locator('main')).not.toContainText('Water the plants')
  await expect(page.locator('main')).not.toContainText('Private thought')
  await page.getByLabel('With Brain Dump and Notes').check()
  await expect(page.locator('main')).toContainText('Private thought')
  await page.getByRole('combobox').selectOption({ label: 'March' })
  await expect(months).toHaveCount(1)
  await expect(page.locator('main')).not.toContainText('Buy stamps')
  await page.getByRole('button', { name: 'Print, or save as PDF' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'yes')
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('button', { name: 'Back to the journal' })).toBeHidden()
  expect((await page.pdf({ preferCSSPageSize: true })).length).toBeGreaterThan(5000)
  await page.emulateMedia({ media: 'screen' })
  await page.getByRole('button', { name: 'Back to the journal' }).click()
  await expect(on(page, 'backup')).toBeVisible()
})

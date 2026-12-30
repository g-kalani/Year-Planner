import type { Page } from '@playwright/test'
import { anonClient } from '../support'
import { expect, on, open, png, saved, test } from './fixtures'

const enterDemo = async (page: Page) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Fill it in for me' }).click()
  await page.getByRole('button', { name: 'Open the journal' }).click()
  await expect(on(page, 'today').getByRole('heading', { name: 'Thursday' })).toBeVisible()
}
const signIn = async (page: Page, email: string, password: string) => {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Open the journal' }).click()
}

test('anyone can try the demo, which never reaches the database and forgets every change', async ({ page }) => {
  const sent: string[] = [], problems: string[] = []
  page.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith('http://localhost:4173')) sent.push(`${r.method()} ${r.url()}`) })
  page.on('pageerror', (e) => problems.push(e.message))
  await page.goto('/login')
  await expect(page.getByLabel('Demo')).toContainText('Email: demo@example.com')
  await expect(page.getByLabel('Demo')).toContainText('Password: demo-2027')
  // Typing the details works as well as the button.
  await signIn(page, 'Demo@example.com', 'demo-2027')
  const today = on(page, 'today')
  await expect(today).toContainText("Mum's birthday")
  await expect(page.locator('[data-save-state]')).toContainText('Demo, changes are not saved')

  await today.getByLabel('Add a task').fill('Only a visitor')
  await today.getByLabel('Add a task').press('Enter')
  await saved(page)
  await page.getByRole('button', { name: 'See the whole week' }).click()
  await expect(page.locator('[data-day="2027-01-14"]').getByLabel('Edit task').last()).toHaveValue('Only a visitor')

  await open(page, 'january-scrapbook')
  await expect.poll(() => page.locator('[data-picture] img').evaluateAll((all) => all.length > 0 && all.every((i) => (i as HTMLImageElement).naturalWidth > 0))).toBe(true)
  const before = await page.locator('[data-picture]').count()
  await page.getByRole('button', { name: 'Add a little memory' }).click()
  await page.getByLabel(/Choose photographs/).setInputFiles(png('a.png', 640, 400, [120, 150, 110]))
  await page.getByLabel('Title').fill('A visit')
  await page.getByRole('button', { name: 'Add to the scrapbook' }).click()
  await expect(page.locator('[data-picture]')).toHaveCount(before + 1)
  await open(page, 'backup')
  await expect(on(page, 'backup')).toContainText('This is the demo')
  await expect(page.getByRole('button', { name: /Export|Change password/ })).toHaveCount(0)

  // Opening an address reloads the page, so by now everything is as it was.
  await open(page, 'today')
  await expect(today.getByLabel('Edit task').first()).toHaveValue('Water the plants')
  expect(await today.getByLabel('Edit task').evaluateAll((all) => all.map((i) => (i as HTMLInputElement).value))).not.toContain('Only a visitor')
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([])
  await open(page, 'backup')
  await page.getByRole('button', { name: 'Leave the demo' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.goto('/journal/today')
  await expect(page).toHaveURL(/\/login$/)
  expect(sent).toEqual([])
  expect(problems).toEqual([])
})

test('the demo is not an account in the database', async () => {
  const { error } = await anonClient().auth.signInWithPassword({ email: 'demo@example.com', password: 'demo-2027' })
  expect(error?.code).toBe('invalid_credentials')
})

test('the cover opens the demo with one click', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Try the demo' }).click()
  await expect(page).toHaveURL(/\/journal\/today$/)
  await expect(on(page, 'today').getByRole('heading', { name: 'Thursday' })).toBeVisible()
  await page.getByRole('button', { name: 'Close book' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('a real journal in one tab and the demo in another stay apart', async ({ context, user }) => {
  const demo = await context.newPage(), real = await context.newPage()
  await enterDemo(demo)
  await real.goto('/login')
  await signIn(real, user.email, user.password)
  await expect(on(real, 'today')).toBeVisible()
  await real.goto('/journal/letter')
  await real.getByRole('textbox', { name: 'Letter to my future self' }).fill('Mine alone')
  await saved(real)

  await expect(demo.locator('[data-save-state]')).toContainText('Demo')
  await on(demo, 'today').getByLabel('Add a task').fill('From the demo')
  await on(demo, 'today').getByLabel('Add a task').press('Enter')
  await saved(demo)
  await demo.getByRole('button', { name: 'Contents' }).click()
  await demo.getByRole('button', { name: 'Leave the demo' }).click()
  expect((await user.client.from('tasks').select('id')).data).toEqual([])
  // Leaving the demo does not sign anyone out.
  await real.reload()
  await expect(real.getByRole('textbox', { name: 'Letter to my future self' })).toHaveValue('Mine alone')
})

test('writing left by a lapsed session is still saved after someone used the demo in the same tab', async ({ context, page, user }) => {
  await page.goto('/journal/letter')
  await signIn(page, user.email, user.password)
  const letter = page.getByRole('textbox', { name: 'Letter to my future self' })
  await expect(letter).toBeVisible()
  await page.evaluate(() => { const w = window as unknown as { real: typeof fetch }; w.real = window.fetch; window.fetch = () => Promise.reject(new TypeError('offline')) })
  await letter.fill('Not sent yet')
  await expect(page.locator('[data-save-state]')).toHaveAttribute('data-save-state', 'waiting')
  // Another tab reports that the session has ended.
  const other = await context.newPage()
  await other.goto('/')
  await other.evaluate(() => { localStorage.removeItem('sb-127-auth-token'); new BroadcastChannel('sb-127-auth-token').postMessage({ event: 'SIGNED_OUT', session: null }) })
  await expect(page).toHaveURL(/\/login$/)
  await page.getByRole('button', { name: 'Fill it in for me' }).click()
  await page.getByRole('button', { name: 'Open the journal' }).click()
  await expect(page.locator('[data-save-state]')).toContainText('Demo')
  await expect(page.getByText('Not sent yet')).toHaveCount(0)
  await page.getByRole('button', { name: 'Contents' }).click()
  await page.getByRole('button', { name: 'Leave the demo' }).click()
  await page.evaluate(() => { window.fetch = (window as unknown as { real: typeof fetch }).real })
  await page.getByRole('button', { name: 'Open the journal' }).click()
  await signIn(page, user.email, user.password)
  await expect(on(page, 'today')).toBeVisible()
  await expect.poll(async () => (await user.client.from('journal_texts').select('body').eq('key', 'letter')).data).toEqual([{ body: 'Not sent yet' }])
  await open(page, 'letter')
  await expect(letter).toHaveValue('Not sent yet')
})

test('people can change their own password', async ({ page, user }) => {
  await page.goto('/journal/backup')
  await signIn(page, user.email, user.password)
  await page.getByRole('button', { name: 'Change password' }).click()
  const fill = async (current: string, next: string, again = next) => {
    await page.getByLabel('Current password').fill(current)
    await page.getByLabel('New password', { exact: true }).fill(next)
    await page.getByLabel('New password again').fill(again)
    await page.getByRole('button', { name: 'Change it' }).click()
  }
  const alert = page.getByRole('dialog').getByRole('alert')
  await fill(user.password, 'short')
  await expect(alert).toContainText('at least 12')
  await fill(user.password, 'river lamp biscuit', 'river lamp')
  await expect(alert).toContainText('not the same')
  await fill('not-my-password', 'river lamp biscuit')
  await expect(alert).toHaveText('That is not your current password.')
  await fill(user.password, 'river lamp biscuit')
  await expect(page.getByText('Your password has been changed.')).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()
  expect((await anonClient().auth.signInWithPassword({ email: user.email, password: user.password })).error?.code).toBe('invalid_credentials')
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.goto('/login')
  await signIn(page, user.email, 'river lamp biscuit')
  await expect(on(page, 'today')).toBeVisible()
})

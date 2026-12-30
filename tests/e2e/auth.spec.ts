import { expect, open, saved, test } from './fixtures'

test('the closed book asks for a login, then opens', async ({ page, user }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.getByText('A Year of Becoming')).toBeVisible()
  await page.getByRole('button', { name: 'Open the journal' }).click()
  await expect(page).toHaveURL(/\/login$/)

  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill('not-the-password')
  await page.getByRole('button', { name: 'Open the journal' }).click()
  await expect(page.getByRole('alert')).toHaveText('That email and password do not match.')

  await page.getByLabel('Password').fill(user.password)
  await page.getByRole('button', { name: 'Open the journal' }).click()
  await expect(page).toHaveURL(/\/journal\/today$/)
  await expect(page.locator('[data-page="today"]')).toBeVisible()
})

test('signed-out visitors are sent to the login and returned to their page', async ({ page, user }) => {
  await page.goto('/journal/january-habits')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.locator('article')).toHaveCount(0)
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill(user.password)
  await page.getByRole('button', { name: 'Open the journal' }).click()
  await expect(page).toHaveURL(/\/journal\/january-habits$/)
})

test('writing survives logging out, even when it was only just typed', async ({ page, user }) => {
  const login = async () => {
    await page.getByLabel('Email').fill(user.email)
    await page.getByLabel('Password').fill(user.password)
    await page.getByRole('button', { name: 'Open the journal' }).click()
  }
  await page.goto('/journal/letter')
  await login()
  await page.getByRole('textbox', { name: 'Letter to my future self' }).fill('Dear me, hello.')
  await page.getByRole('button', { name: 'Contents' }).click()
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.goto('/journal/letter')
  await expect(page).toHaveURL(/\/login$/)
  await login()
  await expect(page.getByRole('textbox', { name: 'Letter to my future self' })).toHaveValue('Dear me, hello.')
})

test('the cover carries the edited subtitle', async ({ journal: page }) => {
  await open(page, 'title')
  await page.getByLabel('Subtitle').fill('A year of small joys')
  await saved(page)
  await page.getByRole('button', { name: 'Close book' }).click()
  await expect(page.getByText('A year of small joys')).toBeVisible()
  await page.getByRole('button', { name: 'Open the journal' }).click()
  await expect(page).toHaveURL(/today$/)
})

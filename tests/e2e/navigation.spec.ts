import { MONTH_NAMES, weeksFiledUnderMonth } from '../../src/lib/dates'
import { expect, on, open, test } from './fixtures'

/** The order of the book, written out independently of the registry. */
const SLUGS = [
  'title', 'contents', 'today', 'today-evening', 'welcome', 'at-a-glance', 'yearly-goals', 'yearly-goals-2', 'vision-board', 'vision-board-2', 'bucket-list', 'important-dates', 'letter', 'year-in-pixels',
  ...MONTH_NAMES.flatMap((name, i) => {
    const m = name.toLowerCase()
    return [m, ...['calendar', 'goals', 'outlook', 'habits', 'sleep'].map((p) => `${m}-${p}`),
      ...weeksFiledUnderMonth(2027, i + 1).flatMap((w) => [`week-${w.number}`, `week-${w.number}-weekend`]),
      ...['books', 'shows', 'gratitude', 'reflection', 'scrapbook', 'scrapbook-2'].map((p) => `${m}-${p}`)]
  }),
  'search', 'repeating-tasks', 'memories', 'memories-2', 'sunday-reset', 'week-review', 'brain-dump', 'brain-dump-page', 'notes', 'notes-page', 'tracker-settings', 'backup',
]
const PAGE_COUNT = SLUGS.length

test('pages turn by button, key and page edge, with the animation on', async ({ journal: page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await open(page, 'contents')
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page).toHaveURL(/today$/)
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page).toHaveURL(/welcome$/)
  await expect(page.locator('article')).toHaveCount(2)
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/yearly-goals$/)
  await page.keyboard.press('PageUp')
  await expect(page).toHaveURL(/welcome$/)
  // Several turns in a row must not get stuck.
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/letter$/)
  await expect(page.locator('article')).toHaveCount(2)
  await page.getByRole('button', { name: 'Turn the page' }).click({ position: { x: 12, y: 400 } })
  await expect(page).toHaveURL(/january$/)
  await page.getByRole('button', { name: 'Turn back' }).click({ position: { x: 12, y: 400 } })
  await expect(page).toHaveURL(/letter$/)
})

test('arrow keys do not turn the page while writing', async ({ journal: page }) => {
  await open(page, 'welcome')
  await page.getByLabel('Welcome message').fill('abc')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/welcome$/)
})

test('month tabs, at a glance and the contents lead to every month', async ({ journal: page }) => {
  await open(page, 'contents')
  const tabs = page.getByRole('navigation', { name: 'Month tabs' })
  for (const name of MONTH_NAMES) {
    await tabs.getByRole('button', { name, exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/journal/${name.toLowerCase()}$`))
    await expect(on(page, name.toLowerCase()).getByRole('heading', { name, exact: true })).toBeVisible()
  }
  await open(page, 'at-a-glance')
  await page.getByRole('button', { name: 'Open September' }).click()
  await expect(page).toHaveURL(/journal\/september$/)

  // The drawer opens at the month being read, and can be leafed to another.
  await page.getByRole('button', { name: 'Contents' }).click()
  const drawer = page.getByRole('dialog')
  await expect(drawer.getByRole('heading', { name: 'In September' })).toBeVisible()
  await drawer.getByRole('button', { name: 'Show the month after' }).click()
  await expect(drawer.getByRole('heading', { name: 'In October' })).toBeVisible()
  await drawer.getByRole('link', { name: 'Habit tracker' }).click()
  await expect(page).toHaveURL(/october-habits$/)
  await page.getByRole('button', { name: 'Contents' }).click()
  await drawer.getByRole('link', { name: '42. 11 Oct – 17 Oct' }).click()
  await expect(page).toHaveURL(/week-42$/)
  await page.getByRole('button', { name: 'Contents' }).click()
  await drawer.getByRole('link', { name: 'Brain Dump' }).click()
  await expect(page).toHaveURL(/brain-dump$/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('calendar leads to weeks, and weeks to each other', async ({ journal: page }) => {
  await open(page, 'january-calendar')
  await expect(on(page, 'january-calendar').getByRole('button', { name: /January 2027/ })).toHaveCount(31)
  // 1 January is a Friday.
  await expect(page.locator('tbody tr').first().locator('td').nth(4)).toContainText('1')
  await page.getByRole('button', { name: 'Go to week 3' }).click()
  await expect(page).toHaveURL(/week-3$/)
  await expect(page.getByText('11–17 January 2027')).toBeVisible()
  await page.getByRole('button', { name: 'Next week' }).click()
  await page.getByRole('button', { name: 'Next week' }).click()
  await expect(page).toHaveURL(/week-5$/)
  await expect(page.locator('[data-day="2027-01-31"]')).toBeVisible()
  await page.getByRole('button', { name: 'Next week' }).click()
  await expect(page.locator('[data-day="2027-02-01"]')).toBeVisible()

  await open(page, 'december-calendar')
  await expect(page.getByRole('button', { name: 'Next month' })).toBeDisabled()
  await page.getByRole('button', { name: 'Go to week 53' }).click()
  await expect(page.locator('[data-day="2028-01-02"]')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Next week' })).toBeDisabled()
})

// The whole book, in four parts that run side by side.
const SPREADS = PAGE_COUNT / 2
for (const part of [0, 1, 2, 3]) {
  test(`every page of the book opens without an error or sideways scrolling, part ${part + 1}`, async ({ journal: page }) => {
    test.setTimeout(90_000)
    const [first, end] = [Math.floor((SPREADS * part) / 4), Math.floor((SPREADS * (part + 1)) / 4)]
    await open(page, SLUGS[first * 2]!)
    for (let i = first; i < end; i++) {
      await expect(page.locator(`[data-page="${SLUGS[i * 2]}"]`)).toBeVisible()
      await expect(page.locator(`[data-page="${SLUGS[i * 2 + 1]}"]`)).toBeVisible()
      await expect(page.getByText('Something went wrong')).toHaveCount(0)
      const wide = await page.evaluate(() => [...document.querySelectorAll('.page-scroll')].filter((e) => e.scrollWidth > e.clientWidth + 1).length)
      expect(wide, SLUGS[i * 2]).toBe(0)
      const next = page.getByRole('button', { name: 'Next page' })
      if (i === SPREADS - 1) await expect(next).toBeDisabled()
      else await next.click()
    }
  })
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('one page shows at a time and swiping turns it', async ({ journal: page }) => {
    await open(page, 'welcome')
    await expect(page.locator('article')).toHaveCount(1)
    const swipe = (from: number, to: number) => page.evaluate(([a, b]) => {
      const el = document.querySelector('article h1')!
      const touch = (x: number) => new Touch({ identifier: 1, target: el, clientX: x, clientY: 300 })
      el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [touch(a!)], changedTouches: [touch(a!)] }))
      el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [touch(b!)] }))
    }, [from, to])
    await swipe(300, 100)
    await expect(page).toHaveURL(/at-a-glance$/)
    await swipe(100, 300)
    await expect(page).toHaveURL(/welcome$/)
  })

  test('sleep is entered through the large editor', async ({ journal: page }) => {
    await open(page, 'january-sleep')
    await page.locator('[data-sleep="2027-01-05"]').tap({ position: { x: 200, y: 12 } })
    await page.getByLabel('Fell asleep').fill('23:00')
    await page.getByLabel('Woke up').fill('07:00')
    await expect(page.getByText('8 h asleep')).toBeVisible()
  })
})

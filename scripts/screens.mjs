// Captures pages for visual review: node scripts/screens.mjs <outDir> <WxH[,WxH…]> <slug,slug…> [email password]
// Reports horizontal overflow and console errors.
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const [out, sizes, slugs, email = 'me@journal.local', password = 'open-the-journal-2027'] = process.argv.slice(2)
const base = process.env.BASE_URL ?? 'http://localhost:5173'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })

await Promise.all(sizes.split(',').map(async (size) => {
  const [width, height] = size.split('x').map(Number)
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', hasTouch: width < 900, isMobile: width < 900 })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(size, m.type(), m.text().slice(0, 300)) })
  page.on('pageerror', (e) => console.log(size, 'PAGE ERROR', e.message))
  await page.goto(base)
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${out}/${size}-0-cover.png` })
  await page.getByRole('button', { name: 'Open the journal' }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.screenshot({ path: `${out}/${size}-0-login.png` })
  await page.getByRole('button', { name: 'Open the journal' }).click()
  await page.waitForURL('**/journal/**')
  for (const slug of slugs.split(',')) {
    await page.goto(`${base}/journal/${slug}`)
    await page.locator('article').first().waitFor()
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(150)
    const wide = await page.evaluate(() => [...document.querySelectorAll('.page-scroll')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.closest('article').dataset.page))
    if (wide.length) console.log(size, 'OVERFLOW', wide)
    await page.screenshot({ path: `${out}/${size}-${slug}.png` })
  }
  await context.close()
}))
await browser.close()

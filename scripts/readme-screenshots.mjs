// Takes the README's screenshots again, from the demo journal. Needs `npm run dev` running.
// Usage: node scripts/readme-screenshots.mjs [outDir]
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const out = process.argv[2] ?? 'docs/screenshots'
const base = process.env.BASE_URL ?? 'http://localhost:5173'
const PAGES = {
  today: 'today', week: 'week-3', trackers: 'january-habits', 'year-in-pixels': 'year-in-pixels', scrapbook: 'january-scrapbook',
  month: 'may-calendar', 'books-and-films': 'january-books', 'gratitude-and-reflection': 'january-gratitude', 'vision-board': 'vision-board',
}
/** Pages that need a taller window to show everything. */
const TALL = { week: 1000 }
const PHONE = ['today', 'trackers', 'week']
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const shot = { type: 'jpeg', quality: 88 }

async function visit(options, take) {
  const context = await browser.newContext({ reducedMotion: 'reduce', ...options })
  const page = await context.newPage()
  page.setDefaultTimeout(15_000)
  page.on('pageerror', (e) => { console.error('PAGE ERROR', e.message); process.exitCode = 1 })
  await page.goto(base)
  await page.getByRole('button', { name: 'Open the journal' }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await take(page, 'cover')
  await page.getByRole('button', { name: 'Open the journal' }).click()
  await page.getByRole('button', { name: 'Fill it in for me' }).click()
  await page.getByRole('button', { name: 'Open the journal' }).click()
  await page.waitForURL('**/journal/**')
  return { context, open: async (name) => {
    await page.goto(`${base}/journal/${PAGES[name]}`)
    await page.locator('article').first().waitFor()
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))]))
    await page.waitForTimeout(400)
    if (!page.url().endsWith(PAGES[name])) throw new Error(`${name} opened ${page.url()}`)
    await take(page, name)
  } }
}

const desk = async (names, height = 900) => {
  const { context, open } = await visit({ viewport: { width: 1440, height } }, async (page, name) => { if (name !== 'cover' || names.includes('today')) await page.screenshot({ ...shot, path: `${out}/${name}.jpg` }) })
  for (const name of names) await open(name)
  await context.close()
}
const phone = async () => {
  const taken = []
  const { context, open } = await visit({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async (page) => { taken.push((await page.screenshot(shot)).toString('base64')) })
  for (const name of PHONE) await open(name)
  await context.close()
  const page = await browser.newPage({ viewport: { width: 1632, height: 844 } })
  await page.setContent(`<body style="margin:0;display:flex;gap:24px;background:#fff">${taken.map((b) => `<img width="390" height="844" src="data:image/jpeg;base64,${b}">`).join('')}`)
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
  await page.screenshot({ ...shot, path: `${out}/phone.jpg` })
}
const names = Object.keys(PAGES).filter((n) => !TALL[n])
/** The picture a shared link shows, made of the cover and the Today page. */
const preview = async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  await page.goto(base)
  const demo = page.getByText('Try the demo')
  await demo.waitFor()
  await page.evaluate(() => document.fonts.ready)
  await demo.evaluate((e) => { e.style.visibility = 'hidden' })
  const cover = await page.screenshot({ clip: { x: 390, y: 38, width: 660, height: 824 } })
  await demo.evaluate((e) => { e.style.visibility = '' })
  await demo.click()
  await page.getByRole('heading', { name: 'Thursday' }).waitFor()
  await page.waitForTimeout(400)
  const inside = await page.screenshot({ clip: { x: 47, y: 52, width: 1322, height: 824 } })
  const image = (b, style) => `<img src="data:image/png;base64,${b.toString('base64')}" style="position:absolute;border-radius:4px;box-shadow:0 22px 44px -14px rgb(74 59 51/.6);${style}">`
  const card = await context.newPage()
  await card.setViewportSize({ width: 1200, height: 627 })
  await card.setContent(`<body style="margin:0;background:#F0DCC2;overflow:hidden">${image(inside, 'left:316px;top:62px;height:503px')}${image(cover, 'left:56px;top:52px;height:523px')}`)
  await card.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
  await card.screenshot({ ...shot, path: process.argv[2] ? `${out}/preview.jpg` : 'public/preview.jpg' })
  await context.close()
}
await Promise.all([preview(), desk(names.slice(0, 4)), desk(names.slice(4)), ...Object.entries(TALL).map(([n, height]) => desk([n], height)), phone()]).finally(() => browser.close())

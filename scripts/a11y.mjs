// Keyboard and contrast check: node scripts/a11y.mjs <email> <password> [slug,slug…]
// Tabs through each spread; reports controls with no name, no visible focus, or that Tab never reaches,
// and text below 4.5:1 (3:1 when large). Text over pictures is not measured.
import { chromium } from '@playwright/test'

const [email, password, slugs = 'contents,at-a-glance,yearly-goals,january-calendar,january-goals,january-habits,january-books,january-gratitude,january-reflection,january-scrapbook,week-1,week-3,year-in-pixels,vision-board,bucket-list,sunday-reset,brain-dump,tracker-settings'] = process.argv.slice(2)
const base = process.env.BASE_URL ?? 'http://localhost:5173'
const browser = await chromium.launch({ channel: 'chrome' })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
const first = await context.newPage()
await first.goto(base)
await first.getByRole('button', { name: 'Open the journal' }).click()
await first.getByLabel('Email').fill(email)
await first.getByLabel('Password').fill(password)
await first.getByRole('button', { name: 'Open the journal' }).click()
await first.waitForURL('**/journal/**')

async function check(page, slug) {
  await page.goto(`${base}/journal/${slug}`)
  await page.locator('article').first().waitFor()
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(600)
  const low = await page.evaluate(() => {
    const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
    const rgba = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255] }
    const over = (t, b) => [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3]))
    const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
    const found = new Map()
    for (const el of document.querySelectorAll('article *, nav *, header *')) {
      const hint = el.matches('input,textarea') && !el.value && el.placeholder
      const text = hint ? hint : el.matches('input,textarea') ? el.value : [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join('').trim()
      const s = getComputedStyle(el, hint ? '::placeholder' : null)
      if (!text || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest('[aria-hidden=true],[disabled],[aria-disabled=true],.sr-only')) continue
      const layers = []; let opacity = hint ? +s.opacity : 1
      for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); opacity *= +cs.opacity; const c = rgba(cs.backgroundColor); if (c[3]) layers.unshift(c) }
      const bg = layers.reduce((b, l) => over(l, b), [255, 255, 255])
      const fg = rgba(s.color); fg[3] *= opacity
      const [a, b] = [lum(over(fg, bg)), lum(bg)].sort((x, y) => y - x)
      const ratio = (a + 0.05) / (b + 0.05), px = parseFloat(s.fontSize)
      if (ratio < (px >= 24 || (px >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5)) found.set(`${ratio.toFixed(2)} ${s.color} ${px}px "${String(text).slice(0, 30)}"`, 1)
    }
    return [...found.keys()]
  })
  await page.addStyleTag({ content: '*{transition:none!important}' })
  const total = await page.evaluate(() => {
    let i = 0
    for (const el of document.querySelectorAll('a[href],button,input,textarea,select,[tabindex]')) if (el.tabIndex >= 0 && !el.disabled && el.checkVisibility({ visibilityProperty: true }) && !el.closest('[inert]')) { el.dataset.audit = String(i++); el.dataset.line = getComputedStyle(el).borderBottomColor }
    return i
  })
  const seen = new Set(), bad = new Set()
  for (let i = 0; i < total * 4 && seen.size < total; i++) {
    await page.keyboard.press('Tab')
    const r = await page.evaluate(() => {
      const el = document.activeElement
      if (!el || el === document.body) return null
      const s = getComputedStyle(el), near = el.parentElement ? getComputedStyle(el.parentElement) : s
      const label = el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.textContent?.trim() || el.getAttribute('title') || (el.getAttribute('aria-labelledby') ? 'ref' : '')
      const mark = (c) => (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0) || c.boxShadow !== 'none'
      return { id: el.dataset.audit, tag: el.tagName, label, focus: mark(s) || mark(near) || (el.dataset.line && s.borderBottomColor !== el.dataset.line), html: el.outerHTML.slice(0, 110) }
    })
    if (!r) continue
    if (r.id) seen.add(r.id)
    if (!r.label) bad.add(`no name: ${r.html}`)
    if (!r.focus) bad.add(`no visible focus: ${r.tag} "${r.label.slice(0, 40)}"`)
  }
  const missed = await page.evaluate((s) => [...document.querySelectorAll('[data-audit]')].filter((e) => !s.includes(e.dataset.audit) && !(e.type === 'radio' && !e.checked)).map((e) => e.outerHTML.slice(0, 110)), [...seen])
  console.log(`\n${slug}: ${seen.size}/${total} reached`)
  for (const l of [...bad].slice(0, 6)) console.log('  ', l)
  for (const l of missed.slice(0, 4)) console.log('   not reached:', l)
  for (const l of low.slice(0, 8)) console.log('   contrast', l)
}

const queue = slugs.split(',')
await Promise.all([0, 1, 2].map(async () => {
  const page = await context.newPage()
  for (let slug; (slug = queue.shift());) await check(page, slug)
}))
await browser.close()

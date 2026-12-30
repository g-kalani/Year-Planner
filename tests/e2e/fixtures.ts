import { expect, test as base, type Page } from '@playwright/test'
import { deflateSync, crc32 } from 'node:zlib'
import { createTestUser, type TestUser } from '../support'

export { expect }

/** Every test gets its own account, already signed in unless it wants the login itself. */
export const test = base.extend<{ user: TestUser; journal: Page }>({
  user: async ({}, use) => {
    const user = await createTestUser()
    await use(user)
    await user.remove()
  },
  journal: async ({ page, user }, use) => {
    const { data } = await user.client.auth.getSession()
    await page.addInitScript(([key, value]) => { if (!localStorage.getItem(key!)) localStorage.setItem(key!, value!) }, ['sb-127-auth-token', JSON.stringify(data.session)])
    const problems: string[] = []
    page.on('pageerror', (e) => problems.push(e.message))
    await use(page)
    expect(problems).toEqual([])
  },
})

export const open = async (page: Page, slug: string) => {
  await page.goto(`/journal/${slug}`)
  await expect(page.locator(`[data-page="${slug}"]`)).toBeVisible()
  await expect(page.getByText('Turning to this page…')).toHaveCount(0)
}
export const saved = (page: Page) => expect(page.locator('[data-save-state]')).toHaveAttribute('data-save-state', 'saved')
export const on = (page: Page, slug: string) => page.locator(`[data-page="${slug}"]`)

/** A plain PNG of one colour. */
export function png(name: string, width: number, height: number, [r, g, b]: [number, number, number]) {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4)
    return out
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 2, 0, 0, 0], 8)
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width * 3, Buffer.from([r, g, b]))])
  const data = deflateSync(Buffer.concat(Array(height).fill(row)))
  return { name, mimeType: 'image/png', buffer: Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', data), chunk('IEND', Buffer.alloc(0))]) }
}

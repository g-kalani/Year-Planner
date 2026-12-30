import { describe, expect, it } from 'vitest'
import { autoPlace, boxOf, keepOnSheet, SHEET_HEIGHT, type Placed } from '../../src/lib/collage'

function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
const shapes = [{ width: 4000, height: 3000 }, { width: 3000, height: 4000 }, { width: 2000, height: 2000 }, { width: 5000, height: 1200 }, { width: 900, height: 3000 }]
const many = (n: number) => Array.from({ length: n }, (_, i) => shapes[i % shapes.length]!)

describe('automatic collage', () => {
  it('keeps every picture on its sheet, for many arrangements', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const pictures = many(12)
      autoPlace(pictures, [], seeded(seed)).forEach((l, i) => {
        const b = boxOf({ ...l, ...pictures[i]! })
        expect(b.x).toBeGreaterThanOrEqual(0)
        expect(b.y).toBeGreaterThanOrEqual(0)
        expect(b.x + b.w).toBeLessThanOrEqual(1.0001)
        expect(b.y + b.h).toBeLessThanOrEqual(SHEET_HEIGHT + 0.0001)
      })
    }
  })

  it('never changes pictures already placed', () => {
    const first = autoPlace(many(4), [], seeded(3)).map((l, i): Placed => ({ ...l, ...many(4)[i]! }))
    const before = structuredClone(first)
    const added = autoPlace(many(5), first, seeded(9))
    expect(first).toEqual(before)
    expect(added).toHaveLength(5)
    expect(Math.min(...added.map((a) => a.z))).toBeGreaterThan(Math.max(...first.map((f) => f.z)))
  })

  it('starts new sheets when full, and barely covers earlier pictures', () => {
    const pictures = many(30)
    const placed = autoPlace(pictures, [], seeded(5)).map((l, i): Placed => ({ ...l, ...pictures[i]! }))
    const sheets = Math.max(...placed.map((p) => p.sheet))
    expect(sheets).toBeGreaterThan(1)
    for (const a of placed) for (const b of placed) {
      if (a === b || a.sheet !== b.sheet) continue
      const [p, q] = [boxOf(a), boxOf(b)]
      const area = Math.max(0, Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x)) * Math.max(0, Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y))
      expect(area / Math.min(p.w * p.h, q.w * q.h)).toBeLessThanOrEqual(0.121)
    }
  })

  it('varies sizes and angles', () => {
    const placed = autoPlace(Array(6).fill(shapes[2]), [], seeded(7))
    expect(new Set(placed.map((p) => p.w.toFixed(3))).size).toBeGreaterThan(3)
    expect(new Set(placed.map((p) => p.rotation)).size).toBeGreaterThan(3)
  })

  it('pulls a dragged picture back on to the page', () => {
    const p = keepOnSheet({ x: -0.4, y: 9, w: 3, width: 1000, height: 1000 })
    expect(p.x).toBe(0)
    expect(p.y + boxOf(p).h).toBeLessThanOrEqual(SHEET_HEIGHT + 0.0001)
  })
})

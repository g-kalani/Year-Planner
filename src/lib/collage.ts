/**
 * Automatic placement of pictures on scrapbook sheets.
 * x, y and w are fractions of the page WIDTH, so a sheet scales without distortion.
 * Existing pictures are read as obstacles and never returned or changed.
 */
export type Decoration = 'none' | 'tape' | 'corners' | 'pin'

export interface Layout {
  sheet: number
  x: number
  y: number
  w: number
  rotation: number
  z: number
  decoration: Decoration
}

export interface Placed extends Layout {
  width: number
  height: number
}

export interface Picture {
  width: number
  height: number
}

/** Usable height of a sheet, in page widths. Sheets are drawn with exactly this proportion. */
export const SHEET_HEIGHT = 1.12
/** Print border plus caption strip around a picture, in page widths. */
export const MOUNT = { side: 0.018, top: 0.018, bottom: 0.062 }

const MARGIN = 0.03
/** Share of a new picture that may lie over an older one. */
const OVERLAP = 0.12

export interface Box { x: number; y: number; w: number; h: number }

export function boxOf(p: Pick<Placed, 'x' | 'y' | 'w' | 'width' | 'height'>): Box {
  const inner = p.w - MOUNT.side * 2
  return { x: p.x, y: p.y, w: p.w, h: (inner * p.height) / p.width + MOUNT.top + MOUNT.bottom }
}

function overlapArea(a: Box, b: Box): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  return w > 0 && h > 0 ? w * h : 0
}

/** Keeps a picture on its sheet. */
export function keepOnSheet<T extends Pick<Placed, 'x' | 'y' | 'w' | 'width' | 'height'>>(p: T): T {
  let w = Math.min(Math.max(p.w, 0.14), 0.94)
  const tallest = SHEET_HEIGHT - 0.02
  let h = boxOf({ ...p, w }).h
  if (h > tallest) {
    w = ((tallest - MOUNT.top - MOUNT.bottom) * p.width) / p.height + MOUNT.side * 2
    h = tallest
  }
  return {
    ...p,
    w,
    x: Math.min(Math.max(p.x, 0), 1 - w),
    y: Math.min(Math.max(p.y, 0), Math.max(0, SHEET_HEIGHT - h)),
  }
}

export function autoPlace(pictures: Picture[], existing: Placed[], random: () => number = Math.random): Layout[] {
  const all: Placed[] = [...existing]
  return pictures.map((picture) => {
    const ratio = picture.width / picture.height
    // Varied sizes; wide pictures need more width to feel as large as tall ones.
    const base = ratio > 1.2 ? 0.5 : ratio < 0.85 ? 0.35 : 0.41
    let size = base * (0.82 + random() * 0.36)
    const z = all.reduce((m, p) => Math.max(m, p.z), 0) + 1
    const lastSheet = all.reduce((m, p) => Math.max(m, p.sheet), 0)

    let best: { p: Placed; cost: number } | undefined
    for (let sheet = 0; !best; sheet++) {
      const others = all.filter((p) => p.sheet === sheet).map(boxOf)
      // Try the intended size, then a little smaller, before moving to another sheet.
      for (const scale of sheet > lastSheet ? [1] : [1, 0.86, 0.74]) {
        for (let i = 0; i < 90; i++) {
          const trial = keepOnSheet({
            ...picture, sheet, z, rotation: 0, decoration: 'none' as Decoration, w: size * scale,
            x: MARGIN + random() * Math.max(0, 1 - 2 * MARGIN - size * scale),
            y: MARGIN + random() * SHEET_HEIGHT,
          })
          const box = boxOf(trial)
          const covered = others.reduce((a, o) => Math.max(a, overlapArea(box, o) / Math.min(box.w * box.h, o.w * o.h)), 0)
          if (covered > OVERLAP) continue
          // Prefer upper places so a page fills from the top, with some looseness.
          const cost = trial.y + covered * 2 + random() * 0.25
          if (!best || cost < best.cost) best = { p: trial, cost }
        }
        if (best) break
      }
    }

    const roll = random()
    const placed: Placed = {
      ...best.p,
      rotation: Math.round((random() * 9 - 4.5) * 10) / 10,
      decoration: roll < 0.35 ? 'tape' : roll < 0.55 ? 'corners' : roll < 0.65 ? 'pin' : 'none',
    }
    all.push(placed)
    const { sheet, x, y, w, rotation, decoration } = placed
    return { sheet, x, y, w, rotation, z, decoration }
  })
}

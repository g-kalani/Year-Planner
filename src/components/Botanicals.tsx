/** Line-drawn botanicals. Decorative only, so always hidden from assistive technology. */
import type { SVGProps } from 'react'

export type P = [number, number]

export function bezier(a: P, b: P, c: P, t: number): { p: P; angle: number } {
  const u = 1 - t
  const at = (i: 0 | 1) => u * u * a[i] + 2 * u * t * b[i] + t * t * c[i]
  const d = (i: 0 | 1) => 2 * u * (b[i] - a[i]) + 2 * t * (c[i] - b[i])
  return { p: [at(0), at(1)], angle: Math.atan2(d(1), d(0)) }
}

const f = (n: number) => n.toFixed(1)

export function leaf([x, y]: P, angle: number, length: number, width: number) {
  const tip: P = [x + Math.cos(angle) * length, y + Math.sin(angle) * length]
  const mid = (side: number, at: number): P => [
    x + Math.cos(angle) * length * at + Math.cos(angle + (Math.PI / 2) * side) * width,
    y + Math.sin(angle) * length * at + Math.sin(angle + (Math.PI / 2) * side) * width,
  ]
  const [l1, l2, r1, r2] = [mid(-1, 0.3), mid(-0.75, 0.72), mid(0.75, 0.72), mid(1, 0.3)]
  return {
    outline: `M${f(x)} ${f(y)}C${f(l1[0])} ${f(l1[1])} ${f(l2[0])} ${f(l2[1])} ${f(tip[0])} ${f(tip[1])}C${f(r1[0])} ${f(r1[1])} ${f(r2[0])} ${f(r2[1])} ${f(x)} ${f(y)}Z`,
    rib: `M${f(x)} ${f(y)}L${f(x + Math.cos(angle) * length * 0.8)} ${f(y + Math.sin(angle) * length * 0.8)}`,
  }
}

interface StemProps { from: P; via: P; to: P; leaves: number; size: number; spread?: number; start?: number }

function Stem({ from, via, to, leaves, size, spread = 0.85, start = 0.18 }: StemProps) {
  const shapes = Array.from({ length: leaves }, (_, i) => {
    const t = start + ((1 - start) * i) / leaves
    const { p, angle } = bezier(from, via, to, t)
    const side = i % 2 ? 1 : -1
    const l = size * (1 - t * 0.45) * (0.92 + ((i * 37) % 10) / 60)
    return leaf(p, angle + side * spread * (1 - t * 0.25), l, l * 0.2)
  })
  const end = bezier(from, via, to, 1)
  shapes.push(leaf(end.p, end.angle, size * 0.55, size * 0.1))
  return (
    <>
      <path d={`M${from}Q${via} ${to}`} />
      {shapes.map((s, i) => (
        <g key={i}>
          <path d={s.outline} fill="currentColor" fillOpacity={i % 3 === 0 ? 0.2 : 0.07} />
          <path d={s.rib} strokeWidth={0.6} />
        </g>
      ))}
    </>
  )
}

export const line: SVGProps<SVGSVGElement> = {
  'aria-hidden': true, fill: 'none', stroke: 'currentColor', strokeWidth: 1.1, strokeLinecap: 'round', strokeLinejoin: 'round',
}

/** A small horizontal branch, used as a divider. */
export const Branch = ({ className = '' }) => (
  <svg viewBox="0 0 160 36" className={className} {...line}>
    <Stem from={[80, 20]} via={[115, 12]} to={[146, 20]} leaves={6} size={16} start={0.12} />
    <Stem from={[80, 20]} via={[45, 12]} to={[14, 20]} leaves={6} size={16} start={0.12} />
    <circle cx={80} cy={20} r={2} fill="currentColor" stroke="none" />
  </svg>
)

/** A tall sprig for covers and quiet corners. */
export const Sprig = ({ className = '' }) => (
  <svg viewBox="0 0 120 200" className={className} {...line}>
    <Stem from={[58, 194]} via={[70, 110]} to={[60, 18]} leaves={13} size={38} />
    <Stem from={[62, 146]} via={[88, 122]} to={[98, 92]} leaves={5} size={20} start={0.3} />
    <Stem from={[64, 124]} via={[38, 102]} to={[26, 74]} leaves={5} size={20} start={0.3} />
  </svg>
)

function Snowdrop({ base, bend, head, scale = 1, turn = 0 }: { base: P; bend: P; head: P; scale?: number; turn?: number }) {
  const [x, y] = head
  return (
    <>
      <path d={`M${base}Q${bend} ${x - 9 * Math.sign(bend[0] - x || 1) * -1} ${y - 24}Q${x} ${y - 30} ${x} ${y - 9}`} />
      <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${scale})`}>
        <path d="M-3.6 -9C-4.6 -5 -4 -1 0 0C4 -1 4.6 -5 3.6 -9C1.5 -10.4 -1.5 -10.4 -3.6 -9Z" fill="currentColor" fillOpacity={0.35} />
        <path d="M-2 -1C-13 6 -17 20 -13 31C-5 26 -1 13 -2 -1Z" fill="var(--color-paper)" />
        <path d="M2 -1C13 6 17 20 13 31C5 26 1 13 2 -1Z" fill="var(--color-paper)" />
        <path d="M0 -1C-7 9 -7 24 0 34C7 24 7 9 0 -1Z" fill="var(--color-paper)" />
        <path d="M0 6V25M-3 12C-3.6 17 -3 21 -1.6 25M3 12C3.6 17 3 21 1.6 25" strokeWidth={0.5} />
      </g>
    </>
  )
}

/** January. */
export const Snowdrops = ({ className = '' }) => {
  const blade = (x: number, tipX: number, tipY: number, w: number) =>
    `M${x} 262C${x - w} ${(262 + tipY) / 2 + 20} ${tipX - w} ${tipY + 40} ${tipX} ${tipY}C${tipX + w * 0.8} ${tipY + 44} ${x + w * 1.4} ${(262 + tipY) / 2 + 24} ${x} 262Z`
  return (
    <svg viewBox="0 0 240 280" className={className} {...line}>
      <g fill="currentColor" fillOpacity={0.14}>
        <path d={blade(106, 58, 142, 6)} />
        <path d={blade(116, 92, 104, 6)} />
        <path d={blade(126, 152, 118, 6)} />
        <path d={blade(134, 190, 156, 6)} />
        <path d={blade(121, 124, 168, 5)} />
      </g>
      <Snowdrop base={[116, 262]} bend={[112, 110]} head={[84, 74]} scale={1.15} turn={8} />
      <Snowdrop base={[122, 262]} bend={[128, 90]} head={[156, 52]} scale={1.25} turn={-6} />
      <Snowdrop base={[128, 262]} bend={[152, 156]} head={[196, 124]} scale={0.95} turn={-10} />
      <path d="M58 264C84 258 98 266 120 262C146 258 160 267 186 262M84 270C104 267 132 272 158 269" strokeWidth={0.8} />
    </svg>
  )
}

/** Sleep timeline maths. A row is 24 numbers: minutes asleep in each hour, starting at midnight. */
export const HOURS = 24
export const emptyHours = (): number[] => Array(HOURS).fill(0)

/** "23:30" or "23:30:00" → 1410 */
export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number) as [number, number]
  return h * 60 + m
}

/** Minutes asleep per clock hour. Wraps past midnight. Equal times give nothing. */
export function fillHours(sleptAt: string, wokeAt: string): number[] {
  const hours = emptyHours()
  const start = toMinutes(sleptAt)
  let end = toMinutes(wokeAt)
  if (end === start) return hours
  if (end < start) end += 1440
  for (let t = start; t < end; ) {
    const next = Math.min(end, (Math.floor(t / 60) + 1) * 60)
    hours[Math.floor(t / 60) % HOURS]! += next - t
    t = next
  }
  return hours
}

/** A part-filled or empty hour becomes full, a full one empties. */
export function toggleHour(hours: number[], hour: number): number[] {
  return hours.map((m, i) => (i === hour ? (m === 60 ? 0 : 60) : m))
}

export const totalMinutes = (hours: number[]) => hours.reduce((a, b) => a + b, 0)

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} min`
  return m ? `${h} h ${m}` : `${h} h`
}

/** 0 → "12 AM", 13 → "1 PM" */
export function hourLabel(hour: number): string {
  return `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`
}

export function clockLabel(time: string): string {
  const t = toMinutes(time)
  const h = Math.floor(t / 60)
  const m = t % 60
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`
}

/** Where in the hour the sleep sits, for drawing: from the start, or up to the end. */
export function fillSide(hours: number[], hour: number): 'start' | 'end' {
  const next = hours[(hour + 1) % HOURS]!
  const prev = hours[(hour + HOURS - 1) % HOURS]!
  return next > 0 && prev === 0 ? 'end' : 'start'
}

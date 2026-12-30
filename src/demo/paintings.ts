/** Small landscapes drawn from a few numbers, so the demo needs no picture files. */
const PALETTES = [
  [['#c9d3d6', '#f0e2d2'], ['#9aa59a', '#6f7d6c', '#4b5a4e']],
  [['#e9c7a8', '#f3e3cf'], ['#c9a78f', '#b08f78', '#80665a']],
  [['#8b9bb0', '#d9c9c9'], ['#e9ebee', '#cfd6dd', '#aab6c2']],
  [['#d8b4ae', '#f2ddcb'], ['#b3b096', '#8c8f73', '#666b52']],
  [['#b7c4c0', '#e8e4d6'], ['#a3b1ae', '#7c8f8f', '#56696b']],
] as const

/** The path of a picture says everything needed to draw it. */
export const painting = (width: number, height: number, seed: number) => `demo/${width}x${height}/${seed}`

export function paint(path: string): string | null {
  const [, width, height, seed] = (/^demo\/(\d+)x(\d+)\/(\d+)$/.exec(path) ?? []).map(Number)
  if (!width || !height || seed === undefined) return null
  const [sky, land] = PALETTES[seed % PALETTES.length]!
  const hills = land.map((colour, i) => {
    const base = height * (0.52 + i * 0.13)
    const line = Array.from({ length: 41 }, (_, k) => {
      const y = base + Math.sin(k / (3 + i) + seed * (i + 1)) * height * 0.05 + Math.sin(k / 1.7 + seed) * height * 0.012
      return `${Math.round((width * k) / 40)},${Math.round(y)}`
    })
    return `<polygon fill="${colour}" points="0,${height} ${line.join(' ')} ${width},${height}"/>`
  })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
    + `<linearGradient id="s" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>`
    + `<rect width="${width}" height="${height}" fill="url(#s)"/>`
    + `<circle cx="${Math.round(width * (0.25 + (seed % 5) / 9))}" cy="${Math.round(height * 0.28)}" r="${Math.round(Math.min(width, height) * 0.08)}" fill="#fff8eb" fill-opacity=".85"/>${hills.join('')}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

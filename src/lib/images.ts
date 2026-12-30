import { isDemo } from '../demo/mode'
import { BUCKET, supabase } from './supabase'

export type Area = 'vision' | 'memories' | 'covers'
export interface StoredPicture { path: string; width: number; height: number }

const LONGEST_EDGE = 2400
const LIFETIME = 12 * 3600

/** Decodes, resizes and re-encodes a picture so a year of photographs fits the storage plan. */
async function prepare(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    const heic = /hei[cf]$/i.test(file.type) || /\.hei[cf]$/i.test(file.name)
    throw new Error(heic
      ? `${file.name}: this browser cannot open HEIC photographs. Export it as JPEG, or add it from Safari.`
      : `${file.name}: this file could not be opened as a picture.`)
  }
  const scale = Math.min(1, LONGEST_EDGE / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  // These formats may have transparent parts, which JPEG would turn black.
  const type = /png|webp|gif|avif/.test(file.type) ? 'image/webp' : 'image/jpeg'
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.88))
  if (!blob) throw new Error(`${file.name}: this picture is too large to prepare.`)
  return { blob, width, height }
}

const extension = (type: string) => ({ 'image/webp': 'webp', 'image/png': 'png' })[type] ?? 'jpg'

export async function uploadPicture(file: File, area: Area): Promise<StoredPicture> {
  if (isDemo()) {
    const { blob, width, height } = await prepare(file)
    const path = `demo/${crypto.randomUUID()}`
    addresses.set(path, { url: URL.createObjectURL(blob), expires: Infinity })
    return { path, width, height }
  }
  const { data } = await supabase.auth.getSession()
  const user = data.session?.user.id
  if (!user) throw new Error('Please sign in again before adding pictures.')
  const { blob, width, height } = await prepare(file)
  const path = `${user}/${area}/${crypto.randomUUID()}.${extension(blob.type)}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })
  if (error) throw new Error(`${file.name}: could not be uploaded (${error.message}).`)
  addresses.set(path, { url: URL.createObjectURL(blob), expires: Infinity })
  return { path, width, height }
}

/** Removes files after their rows are gone. A leftover file is harmless, so failures are not reported. */
export async function removeFiles(paths: (string | null | undefined)[]) {
  const real = paths.filter((p): p is string => Boolean(p))
  if (real.length && !isDemo()) await supabase.storage.from(BUCKET).remove(real).catch(() => undefined)
}

// ── addresses for private files ──────────────────────────────────────

const addresses = new Map<string, { url: string; expires: number }>()
let waiting = new Map<string, { resolve(url: string): void; reject(e: Error): void }[]>()

async function signWaiting() {
  const batch = waiting
  waiting = new Map()
  const paths = [...batch.keys()]
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, LIFETIME)
  paths.forEach((path, i) => {
    const signed = data?.[i]
    for (const w of batch.get(path)!) {
      if (error || !signed?.signedUrl) w.reject(new Error('This picture could not be found.'))
      else {
        addresses.set(path, { url: signed.signedUrl, expires: Date.now() + (LIFETIME - 600) * 1000 })
        w.resolve(signed.signedUrl)
      }
    }
  })
}

/** A temporary address for a stored picture. Requests made together are signed together. */
export function pictureUrl(path: string, renew = false): Promise<string> {
  const known = addresses.get(path)
  if (known && known.expires > Date.now() && !renew) return Promise.resolve(known.url)
  if (isDemo()) {
    return import('../demo/paintings').then(({ paint }) => {
      const url = paint(path)
      if (!url) throw new Error('This picture could not be found.')
      return url
    })
  }
  return new Promise((resolve, reject) => {
    if (waiting.size === 0) setTimeout(() => void signWaiting(), 10)
    waiting.set(path, [...(waiting.get(path) ?? []), { resolve, reject }])
  })
}

export function forgetImages() {
  for (const { url } of addresses.values()) if (url.startsWith('blob:')) URL.revokeObjectURL(url)
  addresses.clear()
}

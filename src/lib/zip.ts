/** Writing and reading ZIP files without ever holding all of their contents in memory. */
import { inflateSync, strToU8, Zip, ZipDeflate, ZipPassThrough } from 'fflate'

/** A ZIP written piece by piece. Each piece goes into a Blob, which the browser may keep on disk. */
export function zipWriter() {
  const pieces: Blob[] = []
  let problem: Error | null = null
  const zip = new Zip((error, chunk) => {
    if (error) problem = error
    else pieces.push(new Blob([chunk as Uint8Array<ArrayBuffer>]))
  })
  return {
    text(name: string, content: string) {
      const file = new ZipDeflate(name)
      zip.add(file)
      file.push(strToU8(content), true)
    },
    /** For files that are compressed already, such as photographs. */
    file(name: string, content: Uint8Array) {
      const file = new ZipPassThrough(name)
      zip.add(file)
      file.push(content, true)
    },
    finish(): Blob {
      zip.end()
      if (problem) throw problem
      return new Blob(pieces, { type: 'application/zip' })
    },
  }
}

const bytes = async (blob: Blob) => new DataView(await blob.arrayBuffer())
const damaged = () => new Error('This ZIP file is damaged or incomplete.')

/** The files in a ZIP, found through its directory. Photographs stay where they are until they are read. */
export async function readZip(zip: Blob): Promise<Map<string, Blob>> {
  // The directory is announced at the very end, before an optional comment of up to 64 kB.
  const tailStart = Math.max(0, zip.size - 65_557)
  const tail = await bytes(zip.slice(tailStart))
  let end = tail.byteLength - 22
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw damaged()
  const [count, size, offset] = [tail.getUint16(end + 10, true), tail.getUint32(end + 12, true), tail.getUint32(end + 16, true)]
  if (offset + size > zip.size) throw damaged()

  const directory = await bytes(zip.slice(offset, offset + size))
  const files = new Map<string, Blob>()
  for (let i = 0, at = 0; i < count; i++) {
    if (at + 46 > directory.byteLength || directory.getUint32(at, true) !== 0x02014b50) throw damaged()
    const method = directory.getUint16(at + 10, true)
    const length = directory.getUint32(at + 20, true)
    const nameLength = directory.getUint16(at + 28, true)
    const local = directory.getUint32(at + 42, true)
    const name = new TextDecoder().decode(new Uint8Array(directory.buffer, at + 46, nameLength))
    at += 46 + nameLength + directory.getUint16(at + 30, true) + directory.getUint16(at + 32, true)
    if (!length) continue

    const head = await bytes(zip.slice(local, local + 30))
    if (head.byteLength < 30 || head.getUint32(0, true) !== 0x04034b50) throw damaged()
    const start = local + 30 + head.getUint16(26, true) + head.getUint16(28, true)
    const content = zip.slice(start, start + length)
    if (content.size !== length) throw damaged()
    if (method === 0) files.set(name, content)
    else if (method === 8) files.set(name, new Blob([inflateSync(new Uint8Array(await content.arrayBuffer())) as Uint8Array<ArrayBuffer>]))
    else throw damaged()
  }
  return files
}

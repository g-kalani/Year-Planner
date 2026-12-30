import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { readZip, zipWriter } from '../../src/lib/zip'

// Bytes that look like ZIP markers must not confuse the reader.
const photo = new Uint8Array([0x50, 0x4b, 0x07, 0x08, 0x50, 0x4b, 0x01, 0x02, ...Array.from({ length: 5000 }, (_, i) => (i * 7) % 256), 0x50, 0x4b, 0x05, 0x06])
const contents = async (zip: Blob) => Object.fromEntries(await Promise.all([...await readZip(zip)].map(async ([name, b]) => [name, new Uint8Array(await b.arrayBuffer())] as const)))

describe('ZIP files', () => {
  it('come back as they were written, here and in other programs', async () => {
    const zip = zipWriter()
    zip.text('journal.json', '{"title":"Año"}')
    zip.file('pictures/a.jpg', photo)
    zip.file('pictures/b.jpg', photo.slice(0, 9))
    const file = zip.finish()
    const own = await contents(file)
    expect(strFromU8(own['journal.json']!)).toBe('{"title":"Año"}')
    expect(own['pictures/a.jpg']).toEqual(photo)
    expect(own['pictures/b.jpg']).toEqual(photo.slice(0, 9))
    expect(unzipSync(new Uint8Array(await file.arrayBuffer()))['pictures/a.jpg']).toEqual(photo)
  })
  it('made by earlier versions can still be read', async () => {
    const old = zipSync({ 'journal.json': strToU8('{}'.repeat(500)), 'pictures/a.jpg': [photo, { level: 0 }] })
    const files = await contents(new Blob([old as Uint8Array<ArrayBuffer>]))
    expect(strFromU8(files['journal.json']!)).toBe('{}'.repeat(500))
    expect(files['pictures/a.jpg']).toEqual(photo)
  })
  it('that were cut short are refused', async () => {
    const zip = zipSync({ a: photo })
    await expect(readZip(new Blob([zip.slice(0, zip.length - 30) as Uint8Array<ArrayBuffer>]))).rejects.toThrow('damaged')
  })
})

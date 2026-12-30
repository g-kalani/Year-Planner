import { describe, expect, it } from 'vitest'
import type { TableName } from '../../src/data/schema'
import { excerpt, search } from '../../src/lib/search'

const rows: Partial<Record<TableName, unknown[]>> = {
  tasks: [{ id: '1', task_date: '2027-01-15', title: 'Lunch at the Café' }, { id: '2', task_date: '2027-01-16', title: 'cafe again', dropped: true }],
  week_pages: [{ week_start: '2027-01-11', focus: '', notes: 'A new café', remember: '', reflection: '' }],
  month_items: [{ id: '3', month_start: '2027-03-01', kind: 'reminder', text: 'Café voucher' }],
  notes: [{ id: 'n', kind: 'general', title: 'Places', body: 'Cafés by the river' }],
}
const find = (query: string) => search((t) => rows[t] ?? [], query)

describe('search', () => {
  it('ignores capitals and accents, and leads to the right page, newest first', () => {
    expect(find('CAFE').map((e) => e.slug)).toEqual(['march-outlook', 'week-3-weekend', 'week-3-weekend', 'notes-page'])
    expect(find('cafe').at(-1)!.note).toEqual({ kind: 'general', id: 'n' })
  })
  it('wants every word, and nothing for nothing', () => {
    expect(find('river places')).toHaveLength(1)
    expect(find('river lunch')).toEqual([])
    expect(find('  ')).toEqual([])
  })
  it('shows the words around the match', () => {
    const text = `${'before '.repeat(40)}treasure${' after'.repeat(60)}`
    const shown = excerpt(text, 'Treasure')
    expect(shown).toContain('treasure')
    expect(shown.startsWith('… ') && shown.endsWith(' …')).toBe(true)
    expect(shown.length).toBeLessThan(200)
  })
})

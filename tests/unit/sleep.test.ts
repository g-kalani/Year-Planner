import { describe, expect, it } from 'vitest'
import { clockLabel, fillHours, formatDuration, hourLabel, toggleHour, totalMinutes } from '../../src/lib/sleep'

const filled = (hours: number[]) => hours.flatMap((m, i) => (m ? [i] : []))

describe('sleep timeline', () => {
  it('fills 11 PM to 7 AM as eight hours across midnight', () => {
    const hours = fillHours('23:00', '07:00')
    expect(filled(hours)).toEqual([0, 1, 2, 3, 4, 5, 6, 23])
    expect(totalMinutes(hours)).toBe(480)
    expect(formatDuration(480)).toBe('8 h')
  })
  it('handles part hours', () => {
    const hours = fillHours('23:30', '07:15')
    expect(hours[23]).toBe(30)
    expect(hours[7]).toBe(15)
    expect(formatDuration(totalMinutes(hours))).toBe('7 h 45')
  })
  it('handles sleep after midnight, naps, and seconds from the database', () => {
    expect(filled(fillHours('01:00', '08:00'))).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(totalMinutes(fillHours('14:10', '14:50'))).toBe(40)
    expect(totalMinutes(fillHours('23:00:00', '07:00:00'))).toBe(480)
    expect(totalMinutes(fillHours('00:00', '00:00'))).toBe(0)
    expect(totalMinutes(fillHours('08:00', '07:59'))).toBe(1439)
    expect(totalMinutes(fillHours('22:00', '00:00'))).toBe(120)
  })
  it('changes the total when an hour is adjusted', () => {
    const hours = fillHours('23:00', '07:00')
    expect(totalMinutes(toggleHour(hours, 7))).toBe(540)
    expect(totalMinutes(toggleHour(hours, 3))).toBe(420)
    expect(toggleHour(fillHours('23:30', '07:00'), 23)[23]).toBe(60)
  })
  it('names hours', () => {
    expect([0, 1, 12, 13, 23].map(hourLabel)).toEqual(['12 AM', '1 AM', '12 PM', '1 PM', '11 PM'])
    expect(clockLabel('23:30:00')).toBe('11:30 PM')
  })
})

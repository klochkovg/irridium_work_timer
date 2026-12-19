import { describe, expect, it } from 'vitest'
import { formatClock, phaseLabel } from './format'

describe('formatClock', () => {
  it('formats whole minutes', () => {
    expect(formatClock(25 * 60_000)).toBe('25:00')
  })

  it('rounds up partial seconds', () => {
    expect(formatClock(25 * 60_000 - 1)).toBe('25:00')
    expect(formatClock(59_001)).toBe('01:00')
    expect(formatClock(1)).toBe('00:01')
  })

  it('shows 00:00 at zero and never goes negative', () => {
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(-5000)).toBe('00:00')
  })

  it('handles phases over an hour as minutes', () => {
    expect(formatClock(90 * 60_000)).toBe('90:00')
  })
})

describe('phaseLabel', () => {
  it('names each phase', () => {
    expect(phaseLabel('work')).toBe('Work')
    expect(phaseLabel('shortBreak')).toBe('Short break')
    expect(phaseLabel('longBreak')).toBe('Long break')
  })
})

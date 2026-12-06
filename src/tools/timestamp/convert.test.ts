import { describe, expect, it } from 'vitest'
import { allFormats, detectTimestamp, parseInZone } from './convert'

describe('detectTimestamp', () => {
  it('detects seconds', () => {
    expect(detectTimestamp('1700000000')).toEqual({ unit: 's', ms: 1700000000000 })
  })
  it('detects milliseconds', () => {
    expect(detectTimestamp('1700000000123')).toEqual({ unit: 'ms', ms: 1700000000123 })
  })
  it('detects microseconds', () => {
    expect(detectTimestamp('1700000000123456')?.unit).toBe('us')
  })
  it('detects nanoseconds', () => {
    expect(detectTimestamp('1700000000123456789')?.unit).toBe('ns')
  })
  it('rejects non numeric input', () => {
    expect(detectTimestamp('abc')).toBeNull()
    expect(detectTimestamp('')).toBeNull()
  })
})

describe('parseInZone', () => {
  it('interprets naive strings in the given zone', () => {
    expect(parseInZone('2023-11-14 22:13:20', 'UTC')).toBe(1700000000000)
    expect(parseInZone('2023-11-15 06:13:20', 'Asia/Shanghai')).toBe(1700000000000)
  })
  it('respects explicit offsets', () => {
    expect(parseInZone('2023-11-14T22:13:20Z', 'Asia/Shanghai')).toBe(1700000000000)
  })
  it('returns null for empty input', () => {
    expect(parseInZone('', 'UTC')).toBeNull()
  })
})

describe('allFormats', () => {
  it('produces ISO and local strings', () => {
    const f = allFormats(1700000000000, 'UTC')
    expect(f.iso).toBe('2023-11-14T22:13:20.000Z')
    expect(f.local).toBe('2023-11-14 22:13:20.000')
    expect(f.seconds).toBe(1700000000)
  })
})

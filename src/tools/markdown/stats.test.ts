import { describe, expect, it } from 'vitest'
import { stats } from './stats'

describe('stats', () => {
  it('returns zeros for empty text', () => {
    expect(stats('')).toEqual({ words: 0, chars: 0, lines: 0, minutes: 0 })
  })

  it('counts English words', () => {
    const s = stats('Hello brave new world')
    expect(s.words).toBe(4)
    expect(s.lines).toBe(1)
    expect(s.minutes).toBe(1)
  })

  it('counts each CJK character as a word', () => {
    expect(stats('你好世界').words).toBe(4)
  })

  it('counts mixed CJK and Latin text', () => {
    expect(stats('Eva 是一个编辑器').words).toBe(1 + 6)
  })

  it('counts lines', () => {
    expect(stats('a\nb\nc').lines).toBe(3)
  })
})

import { describe, expect, it } from 'vitest'
import { extractOutline } from './outline'

describe('extractOutline', () => {
  it('extracts headings with level and line', () => {
    const o = extractOutline('# A\ntext\n## B ##\n### C')
    expect(o).toEqual([
      { level: 1, text: 'A', line: 1 },
      { level: 2, text: 'B', line: 3 },
      { level: 3, text: 'C', line: 4 },
    ])
  })

  it('ignores headings inside fenced code blocks', () => {
    const o = extractOutline('# Real\n```sh\n# comment\n```\n## Also real')
    expect(o.map((h) => h.text)).toEqual(['Real', 'Also real'])
  })

  it('requires a space after the hashes', () => {
    expect(extractOutline('#nope')).toEqual([])
  })
})

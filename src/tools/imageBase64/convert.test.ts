import { describe, expect, it } from 'vitest'
import { base64ByteLength, parseBase64Image, sizeFormat, sniffMime } from './convert'

describe('imageBase64', () => {
  it('formats sizes', () => {
    expect(sizeFormat(512)).toBe('512 B')
    expect(sizeFormat(2048)).toBe('2.00 KB')
  })
  it('parses data urls', () => {
    expect(parseBase64Image('data:image/jpeg;base64,AAAA')).toEqual({ mime: 'image/jpeg', b64: 'AAAA' })
  })
  it('sniffs raw base64', () => {
    expect(sniffMime('iVBORw0KGgo')).toBe('image/png')
    expect(parseBase64Image('/9j/4AAQ').mime).toBe('image/jpeg')
  })
  it('computes decoded length', () => {
    expect(base64ByteLength('QUJD')).toBe(3)
    expect(base64ByteLength('QUI=')).toBe(2)
  })
})

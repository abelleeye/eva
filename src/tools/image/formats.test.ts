import { describe, expect, it } from 'vitest'
import { FORMATS, fromRgba, toRgba, type RawFormat } from './formats'

function sample(w: number, h: number) {
  const px = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    px[i * 4] = (i * 37) % 256
    px[i * 4 + 1] = (i * 91) % 256
    px[i * 4 + 2] = (i * 53) % 256
    px[i * 4 + 3] = 255
  }
  return px
}

describe('lossless formats round trip', () => {
  const lossless: RawFormat[] = ['rgb_packed', 'bgr_packed', 'rgb_planar', 'bgr_planar', 'rgba', 'bgra']
  for (const f of lossless) {
    it(f, () => {
      const src = sample(8, 6)
      const raw = fromRgba(src, 8, 6, f)
      const back = toRgba(raw, 8, 6, f)!
      expect(Array.from(back)).toEqual(Array.from(src))
    })
  }
})

describe('buffer sizes', () => {
  it('match the declared size for every format', () => {
    for (const f of FORMATS) expect(fromRgba(sample(8, 6), 8, 6, f.id).length).toBe(f.size(8, 6))
  })
  it('gray output is one byte per pixel', () => {
    expect(fromRgba(sample(4, 4), 4, 4, 'gray').length).toBe(16)
  })
  it('returns null for undersized input', () => {
    expect(toRgba(new Uint8Array(10), 8, 6, 'yu12')).toBeNull()
  })
})

describe('yuv', () => {
  it('a flat gray frame decodes to gray', () => {
    const w = 4
    const h = 4
    const raw = new Uint8Array(w * h * 1.5).fill(128)
    const px = toRgba(raw, w, h, 'yu12')!
    expect(px[0]).toBe(128)
    expect(px[1]).toBe(128)
    expect(px[2]).toBe(128)
  })
  it('yu12 round trip stays close for a flat colour', () => {
    const w = 4
    const h = 4
    const src = new Uint8ClampedArray(w * h * 4)
    for (let i = 0; i < w * h; i++) src.set([200, 80, 40, 255], i * 4)
    const back = toRgba(fromRgba(src, w, h, 'yu12'), w, h, 'yu12')!
    expect(Math.abs(back[0] - 200)).toBeLessThanOrEqual(3)
    expect(Math.abs(back[1] - 80)).toBeLessThanOrEqual(3)
    expect(Math.abs(back[2] - 40)).toBeLessThanOrEqual(3)
  })
  it('nv12 and nv21 swap chroma order', () => {
    const w = 2
    const h = 2
    const a = new Uint8Array([100, 100, 100, 100, 60, 200])
    const p12 = toRgba(a, w, h, 'nv12')!
    const p21 = toRgba(a, w, h, 'nv21')!
    expect(p12[0]).not.toBe(p21[0])
  })
})

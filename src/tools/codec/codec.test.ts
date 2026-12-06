import { describe, expect, it } from 'vitest'
import { convert } from './codec'

describe('codec', () => {
  it('base64 round trips unicode', async () => {
    const e = await convert('base64-enc', '你好, Eva')
    expect(e).toBe('5L2g5aW9LCBFdmE=')
    expect(await convert('base64-dec', e)).toBe('你好, Eva')
  })
  it('base64url has no padding or +/', async () => {
    const e = await convert('base64url-enc', '??>>')
    expect(e).not.toMatch(/[+/=]/)
    expect(await convert('base64url-dec', e)).toBe('??>>')
  })
  it('url round trip', async () => {
    const e = await convert('url-enc', 'a b&c=中')
    expect(e).toBe('a%20b%26c%3D%E4%B8%AD')
    expect(await convert('url-dec', e)).toBe('a b&c=中')
  })
  it('hex round trip', async () => {
    expect(await convert('hex-enc', 'Hi')).toBe('4869')
    expect(await convert('hex-dec', '48 69')).toBe('Hi')
  })
  it('hex-dec rejects bad input', async () => {
    await expect(convert('hex-dec', 'zz')).rejects.toThrow()
  })
  it('unicode escape round trip', async () => {
    const e = await convert('unicode-enc', 'a中')
    expect(e).toBe('a\\u4e2d')
    expect(await convert('unicode-dec', e)).toBe('a中')
  })
  it('hashes', async () => {
    expect(await convert('md5', 'abc')).toBe('900150983cd24fb0d6963f7d28e17f72')
    expect(await convert('sha1', 'abc')).toBe('a9993e364706816aba3e25717850c26c9cd0d89d')
    expect(await convert('sha256', 'abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })
})

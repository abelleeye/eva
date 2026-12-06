export type RawFormat =
  | 'yu12'
  | 'yv12'
  | 'nv12'
  | 'nv21'
  | 'yuyv'
  | 'uyvy'
  | 'rgb_packed'
  | 'bgr_packed'
  | 'rgb_planar'
  | 'bgr_planar'
  | 'rgba'
  | 'bgra'
  | 'gray'

export interface FormatInfo {
  id: RawFormat
  label: string
  /** Expected byte size for a frame. */
  size: (w: number, h: number) => number
}

export const FORMATS: FormatInfo[] = [
  { id: 'yu12', label: 'YU12 / I420', size: (w, h) => w * h + 2 * ((w >> 1) * (h >> 1)) },
  { id: 'yv12', label: 'YV12', size: (w, h) => w * h + 2 * ((w >> 1) * (h >> 1)) },
  { id: 'nv12', label: 'NV12', size: (w, h) => w * h + 2 * ((w >> 1) * (h >> 1)) },
  { id: 'nv21', label: 'NV21', size: (w, h) => w * h + 2 * ((w >> 1) * (h >> 1)) },
  { id: 'yuyv', label: 'YUYV (YUY2)', size: (w, h) => w * h * 2 },
  { id: 'uyvy', label: 'UYVY', size: (w, h) => w * h * 2 },
  { id: 'rgb_packed', label: 'RGB packed (rgbrgb)', size: (w, h) => w * h * 3 },
  { id: 'bgr_packed', label: 'BGR packed (bgrbgr)', size: (w, h) => w * h * 3 },
  { id: 'rgb_planar', label: 'RGB planar (rrrgggbbb)', size: (w, h) => w * h * 3 },
  { id: 'bgr_planar', label: 'BGR planar (bbbgggrrr)', size: (w, h) => w * h * 3 },
  { id: 'rgba', label: 'RGBA', size: (w, h) => w * h * 4 },
  { id: 'bgra', label: 'BGRA', size: (w, h) => w * h * 4 },
  { id: 'gray', label: 'Gray (8-bit)', size: (w, h) => w * h },
]

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v | 0)

/** BT.601 full-range YUV to RGB, writing into out at offset o. */
function putYuv(out: Uint8ClampedArray, o: number, y: number, u: number, v: number) {
  const d = u - 128
  const e = v - 128
  out[o] = clamp(y + 1.402 * e)
  out[o + 1] = clamp(y - 0.344136 * d - 0.714136 * e)
  out[o + 2] = clamp(y + 1.772 * d)
  out[o + 3] = 255
}

/** Convert a raw frame to RGBA. Returns null if the buffer is too small. */
export function toRgba(data: Uint8Array, w: number, h: number, fmt: RawFormat): Uint8ClampedArray | null {
  const info = FORMATS.find((f) => f.id === fmt)!
  if (data.length < info.size(w, h)) return null
  const out = new Uint8ClampedArray(w * h * 4)
  const n = w * h
  const cw = w >> 1
  const ch = h >> 1

  switch (fmt) {
    case 'yu12':
    case 'yv12': {
      const first = n
      const second = n + cw * ch
      const uOff = fmt === 'yu12' ? first : second
      const vOff = fmt === 'yu12' ? second : first
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const c = (y >> 1) * cw + (x >> 1)
          putYuv(out, (y * w + x) * 4, data[y * w + x], data[uOff + c], data[vOff + c])
        }
      break
    }
    case 'nv12':
    case 'nv21': {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const c = n + (y >> 1) * w + (x & ~1)
          const a = data[c]
          const b = data[c + 1]
          putYuv(out, (y * w + x) * 4, data[y * w + x], fmt === 'nv12' ? a : b, fmt === 'nv12' ? b : a)
        }
      break
    }
    case 'yuyv':
    case 'uyvy': {
      for (let i = 0; i < n; i++) {
        const p = (i >> 1) * 4
        const yv = fmt === 'yuyv' ? data[p + (i & 1) * 2] : data[p + 1 + (i & 1) * 2]
        const u = fmt === 'yuyv' ? data[p + 1] : data[p]
        const v = fmt === 'yuyv' ? data[p + 3] : data[p + 2]
        putYuv(out, i * 4, yv, u, v)
      }
      break
    }
    case 'rgb_packed':
    case 'bgr_packed': {
      const swap = fmt === 'bgr_packed'
      for (let i = 0; i < n; i++) {
        out[i * 4] = data[i * 3 + (swap ? 2 : 0)]
        out[i * 4 + 1] = data[i * 3 + 1]
        out[i * 4 + 2] = data[i * 3 + (swap ? 0 : 2)]
        out[i * 4 + 3] = 255
      }
      break
    }
    case 'rgb_planar':
    case 'bgr_planar': {
      const swap = fmt === 'bgr_planar'
      for (let i = 0; i < n; i++) {
        out[i * 4] = data[i + (swap ? 2 * n : 0)]
        out[i * 4 + 1] = data[i + n]
        out[i * 4 + 2] = data[i + (swap ? 0 : 2 * n)]
        out[i * 4 + 3] = 255
      }
      break
    }
    case 'rgba':
      out.set(data.subarray(0, n * 4))
      break
    case 'bgra':
      for (let i = 0; i < n; i++) {
        out[i * 4] = data[i * 4 + 2]
        out[i * 4 + 1] = data[i * 4 + 1]
        out[i * 4 + 2] = data[i * 4]
        out[i * 4 + 3] = data[i * 4 + 3]
      }
      break
    case 'gray':
      for (let i = 0; i < n; i++) {
        out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = data[i]
        out[i * 4 + 3] = 255
      }
      break
  }
  return out
}

const rgbToYuv = (r: number, g: number, b: number): [number, number, number] => [
  clamp(0.299 * r + 0.587 * g + 0.114 * b),
  clamp(-0.168736 * r - 0.331264 * g + 0.5 * b + 128),
  clamp(0.5 * r - 0.418688 * g - 0.081312 * b + 128),
]

/** Convert RGBA pixels to a raw frame in the given format. */
export function fromRgba(rgba: Uint8ClampedArray | Uint8Array, w: number, h: number, fmt: RawFormat): Uint8Array {
  const info = FORMATS.find((f) => f.id === fmt)!
  const out = new Uint8Array(info.size(w, h))
  const n = w * h
  const cw = w >> 1
  const ch = h >> 1

  switch (fmt) {
    case 'yu12':
    case 'yv12':
    case 'nv12':
    case 'nv21': {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4
          out[y * w + x] = rgbToYuv(rgba[i], rgba[i + 1], rgba[i + 2])[0]
        }
      for (let cy = 0; cy < ch; cy++)
        for (let cx = 0; cx < cw; cx++) {
          let u = 0
          let v = 0
          for (let dy = 0; dy < 2; dy++)
            for (let dx = 0; dx < 2; dx++) {
              const i = ((cy * 2 + dy) * w + cx * 2 + dx) * 4
              const p = rgbToYuv(rgba[i], rgba[i + 1], rgba[i + 2])
              u += p[1]
              v += p[2]
            }
          u = Math.round(u / 4)
          v = Math.round(v / 4)
          const c = cy * cw + cx
          if (fmt === 'yu12') {
            out[n + c] = u
            out[n + cw * ch + c] = v
          } else if (fmt === 'yv12') {
            out[n + c] = v
            out[n + cw * ch + c] = u
          } else {
            const o = n + cy * w + cx * 2
            out[o] = fmt === 'nv12' ? u : v
            out[o + 1] = fmt === 'nv12' ? v : u
          }
        }
      break
    }
    case 'yuyv':
    case 'uyvy': {
      for (let i = 0; i < n; i += 2) {
        const a = rgbToYuv(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2])
        const j = Math.min(i + 1, n - 1)
        const b = rgbToYuv(rgba[j * 4], rgba[j * 4 + 1], rgba[j * 4 + 2])
        const u = Math.round((a[1] + b[1]) / 2)
        const v = Math.round((a[2] + b[2]) / 2)
        const p = i * 2
        if (fmt === 'yuyv') [out[p], out[p + 1], out[p + 2], out[p + 3]] = [a[0], u, b[0], v]
        else [out[p], out[p + 1], out[p + 2], out[p + 3]] = [u, a[0], v, b[0]]
      }
      break
    }
    case 'rgb_packed':
    case 'bgr_packed': {
      const swap = fmt === 'bgr_packed'
      for (let i = 0; i < n; i++) {
        out[i * 3 + (swap ? 2 : 0)] = rgba[i * 4]
        out[i * 3 + 1] = rgba[i * 4 + 1]
        out[i * 3 + (swap ? 0 : 2)] = rgba[i * 4 + 2]
      }
      break
    }
    case 'rgb_planar':
    case 'bgr_planar': {
      const swap = fmt === 'bgr_planar'
      for (let i = 0; i < n; i++) {
        out[i + (swap ? 2 * n : 0)] = rgba[i * 4]
        out[i + n] = rgba[i * 4 + 1]
        out[i + (swap ? 0 : 2 * n)] = rgba[i * 4 + 2]
      }
      break
    }
    case 'rgba':
      out.set(rgba.subarray(0, n * 4))
      break
    case 'bgra':
      for (let i = 0; i < n; i++) {
        out[i * 4] = rgba[i * 4 + 2]
        out[i * 4 + 1] = rgba[i * 4 + 1]
        out[i * 4 + 2] = rgba[i * 4]
        out[i * 4 + 3] = rgba[i * 4 + 3]
      }
      break
    case 'gray':
      for (let i = 0; i < n; i++) out[i] = rgbToYuv(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2])[0]
      break
  }
  return out
}

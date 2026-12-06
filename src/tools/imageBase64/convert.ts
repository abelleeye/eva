export function sizeFormat(n: number): string {
  if (!Number.isFinite(n)) return '-'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(2)} KB`
  return `${(n / 1024 / 1024).toFixed(2)} MB`
}

/** Split a data URL or raw base64 string into mime and payload. */
export function parseBase64Image(input: string): { mime: string; b64: string } {
  const s = input.trim()
  const m = s.match(/^data:([^;,]+)?(?:;[^,]*)?;base64,([\s\S]*)$/i)
  if (m) return { mime: m[1] || 'image/png', b64: m[2].replace(/\s+/g, '') }
  return { mime: sniffMime(s.replace(/\s+/g, '')), b64: s.replace(/\s+/g, '') }
}

/** Guess the image type from the leading base64 characters. */
export function sniffMime(b64: string): string {
  if (b64.startsWith('/9j/')) return 'image/jpeg'
  if (b64.startsWith('iVBOR')) return 'image/png'
  if (b64.startsWith('R0lGOD')) return 'image/gif'
  if (b64.startsWith('UklGR')) return 'image/webp'
  if (b64.startsWith('PHN2Zy') || b64.startsWith('PD94bW')) return 'image/svg+xml'
  if (b64.startsWith('Qk')) return 'image/bmp'
  return 'image/png'
}

/** Decoded byte length of a base64 payload. */
export function base64ByteLength(b64: string): number {
  const clean = b64.replace(/\s+/g, '')
  const pad = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0
  return Math.floor((clean.length * 3) / 4) - pad
}

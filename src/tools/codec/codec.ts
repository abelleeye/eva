import md5 from 'md5'

export type Mode =
  | 'base64-enc'
  | 'base64-dec'
  | 'base64url-enc'
  | 'base64url-dec'
  | 'url-enc'
  | 'url-dec'
  | 'html-enc'
  | 'html-dec'
  | 'hex-enc'
  | 'hex-dec'
  | 'unicode-enc'
  | 'unicode-dec'
  | 'md5'
  | 'sha1'
  | 'sha256'
  | 'sha512'

export const MODES: { id: Mode; label: string; group: string }[] = [
  { id: 'base64-enc', label: 'Base64 encode', group: 'Base64' },
  { id: 'base64-dec', label: 'Base64 decode', group: 'Base64' },
  { id: 'base64url-enc', label: 'Base64URL encode', group: 'Base64' },
  { id: 'base64url-dec', label: 'Base64URL decode', group: 'Base64' },
  { id: 'url-enc', label: 'URL encode', group: 'URL' },
  { id: 'url-dec', label: 'URL decode', group: 'URL' },
  { id: 'html-enc', label: 'HTML entities encode', group: 'HTML' },
  { id: 'html-dec', label: 'HTML entities decode', group: 'HTML' },
  { id: 'hex-enc', label: 'Hex encode', group: 'Hex' },
  { id: 'hex-dec', label: 'Hex decode', group: 'Hex' },
  { id: 'unicode-enc', label: 'Unicode escape', group: 'Unicode' },
  { id: 'unicode-dec', label: 'Unicode unescape', group: 'Unicode' },
  { id: 'md5', label: 'MD5', group: 'Hash' },
  { id: 'sha1', label: 'SHA-1', group: 'Hash' },
  { id: 'sha256', label: 'SHA-256', group: 'Hash' },
  { id: 'sha512', label: 'SHA-512', group: 'Hash' },
]

const enc = new TextEncoder()
const dec = new TextDecoder('utf-8', { fatal: true })

export function bytesToBase64(bytes: Uint8Array): string {
  let s = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) s += String.fromCharCode(...bytes.subarray(i, i + chunk))
  return btoa(s)
}

export function base64ToBytes(b64: string): Uint8Array {
  const norm = b64.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')
  const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4)
  const bin = atob(padded)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

const toHex = (buf: ArrayBuffer | Uint8Array) =>
  Array.from(new Uint8Array(buf as ArrayBuffer), (b) => b.toString(16).padStart(2, '0')).join('')

async function digest(algo: string, text: string) {
  return toHex(await crypto.subtle.digest(algo, enc.encode(text)))
}

const HTML_ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export async function convert(mode: Mode, input: string): Promise<string> {
  switch (mode) {
    case 'base64-enc':
      return bytesToBase64(enc.encode(input))
    case 'base64-dec':
      return dec.decode(base64ToBytes(input))
    case 'base64url-enc':
      return bytesToBase64(enc.encode(input)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    case 'base64url-dec':
      return dec.decode(base64ToBytes(input))
    case 'url-enc':
      return encodeURIComponent(input)
    case 'url-dec':
      return decodeURIComponent(input.replace(/\+/g, ' '))
    case 'html-enc':
      return input.replace(/[&<>"']/g, (c) => HTML_ESC[c])
    case 'html-dec': {
      const doc = new DOMParser().parseFromString(input, 'text/html')
      return doc.documentElement.textContent ?? ''
    }
    case 'hex-enc':
      return toHex(enc.encode(input))
    case 'hex-dec': {
      const h = input.replace(/\s+|0x/gi, '')
      if (!/^([0-9a-f]{2})*$/i.test(h)) throw new Error('Invalid hex')
      const bytes = new Uint8Array(h.length / 2)
      for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16)
      return dec.decode(bytes)
    }
    case 'unicode-enc':
      return Array.from(input, (c) => {
        const cp = c.codePointAt(0)!
        if (cp < 128) return c
        return cp > 0xffff
          ? c.split('').map((u) => '\\u' + u.charCodeAt(0).toString(16).padStart(4, '0')).join('')
          : '\\u' + cp.toString(16).padStart(4, '0')
      }).join('')
    case 'unicode-dec':
      return input.replace(/\\u\{([0-9a-f]+)\}|\\u([0-9a-f]{4})/gi, (_, a, b) => String.fromCodePoint(parseInt(a ?? b, 16)))
    case 'md5':
      return md5(input)
    case 'sha1':
      return digest('SHA-1', input)
    case 'sha256':
      return digest('SHA-256', input)
    case 'sha512':
      return digest('SHA-512', input)
  }
}

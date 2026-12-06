import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.extend(utc)
dayjs.extend(timezone)
dayjs.extend(relativeTime)

export type Unit = 's' | 'ms' | 'us' | 'ns'

export interface Detected {
  unit: Unit
  ms: number
}

/** Detect seconds / milliseconds / microseconds / nanoseconds by digit count. */
export function detectTimestamp(input: string): Detected | null {
  const s = input.trim()
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null
  const n = Number(s)
  if (!Number.isFinite(n)) return null
  const digits = s.replace(/^-/, '').split('.')[0].length
  if (digits <= 11) return { unit: 's', ms: n * 1000 }
  if (digits <= 14) return { unit: 'ms', ms: n }
  if (digits <= 17) return { unit: 'us', ms: n / 1000 }
  return { unit: 'ns', ms: n / 1e6 }
}

export function formatInZone(ms: number, tz: string, fmt = 'YYYY-MM-DD HH:mm:ss.SSS') {
  return dayjs(ms).tz(tz).format(fmt)
}

export interface Formats {
  local: string
  iso: string
  rfc2822: string
  relative: string
  seconds: number
  millis: number
}

export function allFormats(ms: number, tz: string): Formats {
  const d = dayjs(ms).tz(tz)
  return {
    local: d.format('YYYY-MM-DD HH:mm:ss.SSS'),
    iso: new Date(ms).toISOString(),
    rfc2822: new Date(ms).toUTCString(),
    relative: d.fromNow(),
    seconds: Math.floor(ms / 1000),
    millis: Math.floor(ms),
  }
}

/** Parse a date string interpreted in the given timezone. Returns epoch ms or null. */
export function parseInZone(input: string, tz: string): number | null {
  const s = input.trim()
  if (!s) return null
  // ISO strings carrying an explicit offset or Z are absolute.
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(s)) {
    const t = Date.parse(s)
    return Number.isNaN(t) ? null : t
  }
  const normalized = s.replace('T', ' ').replace(/:(\d{3})$/, '.$1')
  const d = dayjs.tz(normalized, tz)
  return d.isValid() ? d.valueOf() : null
}

export function commonZones(): string[] {
  const local = Intl.DateTimeFormat().resolvedOptions().timeZone
  const base = ['UTC', 'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Singapore', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Australia/Sydney']
  return [local, ...base.filter((z) => z !== local)]
}

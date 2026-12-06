import { useEffect, useMemo, useState } from 'react'
import { useLang } from '@/lib/i18n'
import { allFormats, commonZones, detectTimestamp, formatInZone, parseInZone } from './convert'

const field = 'w-full rounded border border-[color:var(--border)] bg-[color:var(--bg)] px-3 py-2 font-mono text-sm focus:border-[color:var(--accent)] focus:outline-none'
const card = 'rounded-lg border border-[color:var(--border)] bg-[color:var(--bg-soft)] p-4'

function Copyable({ label, value }: { label: string; value: string }) {
  const [ok, setOk] = useState(false)
  return (
    <div className="flex items-center gap-2 py-1 text-sm">
      <span className="w-24 shrink-0 text-[color:var(--fg-muted)]">{label}</span>
      <code className="min-w-0 flex-1 truncate">{value}</code>
      <button
        type="button"
        className="rounded px-2 py-0.5 text-xs hover:bg-[color:var(--border)]"
        onClick={() => {
          void navigator.clipboard.writeText(value)
          setOk(true)
          setTimeout(() => setOk(false), 1000)
        }}
      >
        {ok ? '✓' : 'Copy'}
      </button>
    </div>
  )
}

export default function TimestampTool() {
  const { lang } = useLang()
  const tr = (zh: string, en: string) => (lang === 'zh' ? zh : en)
  const zones = useMemo(commonZones, [])
  const [tz, setTz] = useState(zones[0])
  const [now, setNow] = useState(Date.now())
  const [running, setRunning] = useState(true)
  const [tsInput, setTsInput] = useState('')
  const [dateInput, setDateInput] = useState('')

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [running])

  const detected = detectTimestamp(tsInput)
  const fromTs = detected ? allFormats(detected.ms, tz) : null
  const parsedMs = parseInZone(dateInput, tz)
  const nowF = allFormats(now, tz)

  return (
    <div className="mx-auto h-full max-w-3xl space-y-4 overflow-auto p-6">
      <div className="flex items-center gap-3">
        <label className="text-sm text-[color:var(--fg-muted)]">{tr('时区', 'Time zone')}</label>
        <select value={tz} onChange={(e) => setTz(e.target.value)} className={field + ' max-w-xs'}>
          {zones.map((z) => (
            <option key={z} value={z}>{z}</option>
          ))}
        </select>
      </div>

      <section className={card}>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">{tr('当前时间', 'Now')}</h2>
          <button type="button" className="rounded px-2 py-1 text-sm hover:bg-[color:var(--border)]" onClick={() => setRunning((r) => !r)}>
            {running ? tr('暂停', 'Pause') : tr('继续', 'Resume')}
          </button>
        </div>
        <Copyable label={tr('本地时间', 'Local')} value={formatInZone(now, tz)} />
        <Copyable label={tr('秒', 'Seconds')} value={String(nowF.seconds)} />
        <Copyable label={tr('毫秒', 'Millis')} value={String(nowF.millis)} />
        <Copyable label="ISO 8601" value={nowF.iso} />
      </section>

      <section className={card}>
        <h2 className="mb-2 font-semibold">{tr('时间戳 → 日期', 'Timestamp → Date')}</h2>
        <input className={field} value={tsInput} onChange={(e) => setTsInput(e.target.value)} placeholder={tr('秒 / 毫秒 / 微秒 / 纳秒，自动识别', 'seconds / ms / µs / ns, auto-detected')} />
        {tsInput && !fromTs && <p className="mt-2 text-sm text-red-500">{tr('无法识别的时间戳', 'Unrecognized timestamp')}</p>}
        {fromTs && detected && (
          <div className="mt-2">
            <Copyable label={tr('单位', 'Unit')} value={detected.unit} />
            <Copyable label={tr('本地时间', 'Local')} value={fromTs.local} />
            <Copyable label="ISO 8601" value={fromTs.iso} />
            <Copyable label="RFC 2822" value={fromTs.rfc2822} />
            <Copyable label={tr('相对时间', 'Relative')} value={fromTs.relative} />
          </div>
        )}
      </section>

      <section className={card}>
        <h2 className="mb-2 font-semibold">{tr('日期 → 时间戳', 'Date → Timestamp')}</h2>
        <input className={field} value={dateInput} onChange={(e) => setDateInput(e.target.value)} placeholder="YYYY-MM-DD HH:mm:ss[.SSS]  /  ISO 8601" />
        {dateInput && parsedMs === null && <p className="mt-2 text-sm text-red-500">{tr('无法解析的日期', 'Unparseable date')}</p>}
        {parsedMs !== null && (
          <div className="mt-2">
            <Copyable label={tr('秒', 'Seconds')} value={String(Math.floor(parsedMs / 1000))} />
            <Copyable label={tr('毫秒', 'Millis')} value={String(parsedMs)} />
            <Copyable label="ISO 8601" value={new Date(parsedMs).toISOString()} />
          </div>
        )}
      </section>
    </div>
  )
}

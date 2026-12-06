import { useEffect, useState } from 'react'
import { useLang } from '@/lib/i18n'
import { MODES, convert, type Mode } from './codec'

const area = 'h-full w-full resize-none rounded border border-[color:var(--border)] bg-[color:var(--bg)] p-3 font-mono text-sm focus:border-[color:var(--accent)] focus:outline-none'

export default function CodecTool() {
  const { lang } = useLang()
  const tr = (zh: string, en: string) => (lang === 'zh' ? zh : en)
  const [mode, setMode] = useState<Mode>('base64-enc')
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (!input) {
      setOutput('')
      setError('')
      return
    }
    convert(mode, input).then(
      (r) => {
        if (cancelled) return
        setOutput(r)
        setError('')
      },
      (e: unknown) => {
        if (cancelled) return
        setOutput('')
        setError(e instanceof Error ? e.message : String(e))
      },
    )
    return () => {
      cancelled = true
    }
  }, [mode, input])

  const groups = Array.from(new Set(MODES.map((m) => m.group)))

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value as Mode)}
          className="rounded border border-[color:var(--border)] bg-[color:var(--bg)] px-2 py-1 text-sm"
        >
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {MODES.filter((m) => m.group === g).map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <button
          type="button"
          className="rounded border border-[color:var(--border)] px-3 py-1 text-sm hover:bg-[color:var(--border)]"
          onClick={() => {
            setInput(output)
            setOutput('')
          }}
          disabled={!output}
        >
          {tr('输出作为输入', 'Use output as input')}
        </button>
        <button
          type="button"
          className="rounded border border-[color:var(--border)] px-3 py-1 text-sm hover:bg-[color:var(--border)]"
          disabled={!output}
          onClick={() => {
            void navigator.clipboard.writeText(output)
            setCopied(true)
            setTimeout(() => setCopied(false), 1000)
          }}
        >
          {copied ? '✓' : tr('复制结果', 'Copy result')}
        </button>
        {error && <span className="text-sm text-red-500">{error}</span>}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-2">
        <textarea className={area} value={input} onChange={(e) => setInput(e.target.value)} placeholder={tr('输入文本', 'Input text')} spellCheck={false} />
        <textarea className={area} value={output} readOnly placeholder={tr('结果', 'Result')} spellCheck={false} />
      </div>
    </div>
  )
}

import { useMemo, useState } from 'react'
import { useLang } from '@/lib/i18n'
import { formatJson, jsonToCsv, jsonToXml, jsonToYaml, minifyJson, queryJsonPath, sortJson, yamlToJson } from './convert'

const btn = 'rounded border border-[color:var(--border)] px-3 py-1 text-sm hover:bg-[color:var(--border)] disabled:opacity-40'
const area = 'h-full w-full resize-none rounded border border-[color:var(--border)] bg-[color:var(--bg)] p-3 font-mono text-sm focus:border-[color:var(--accent)] focus:outline-none'

export default function JsonTool() {
  const { lang } = useLang()
  const tr = (zh: string, en: string) => (lang === 'zh' ? zh : en)
  const [input, setInput] = useState('{"name": "Hola Eva!", "items": [{"id": 1}, {"id": 2}]}')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [path, setPath] = useState('$.items[*].id')

  const validity = useMemo(() => {
    if (!input.trim()) return ''
    try {
      JSON.parse(input)
      return 'ok'
    } catch (e) {
      return e instanceof Error ? e.message : String(e)
    }
  }, [input])

  const run = (fn: () => string, intoInput = false) => () => {
    try {
      const r = fn()
      setError('')
      if (intoInput) setInput(r)
      else setOutput(r)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn} onClick={run(() => formatJson(input), true)}>{tr('格式化', 'Format')}</button>
        <button type="button" className={btn} onClick={run(() => minifyJson(input), true)}>{tr('压缩', 'Minify')}</button>
        <button type="button" className={btn} onClick={run(() => sortJson(input), true)}>{tr('键排序', 'Sort keys')}</button>
        <span className="mx-1 h-5 w-px bg-[color:var(--border)]" />
        <button type="button" className={btn} onClick={run(() => jsonToYaml(input))}>JSON → YAML</button>
        <button type="button" className={btn} onClick={run(() => yamlToJson(input))}>YAML → JSON</button>
        <button type="button" className={btn} onClick={run(() => jsonToXml(input))}>JSON → XML</button>
        <button type="button" className={btn} onClick={run(() => jsonToCsv(input))}>JSON → CSV</button>
        <span className="mx-1 h-5 w-px bg-[color:var(--border)]" />
        <input value={path} onChange={(e) => setPath(e.target.value)} className="w-48 rounded border border-[color:var(--border)] bg-[color:var(--bg)] px-2 py-1 font-mono text-sm" aria-label="JSONPath" />
        <button type="button" className={btn} onClick={run(() => queryJsonPath(input, path))}>JSONPath</button>
        <span className={`ml-auto text-sm ${validity === 'ok' ? 'text-green-600' : 'text-red-500'}`}>
          {validity === 'ok' ? tr('✓ 有效 JSON', '✓ Valid JSON') : validity}
        </span>
      </div>
      {error && <div className="text-sm text-red-500">{error}</div>}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-2">
        <textarea className={area} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} placeholder={tr('输入 JSON', 'Input JSON')} />
        <textarea className={area} value={output} readOnly spellCheck={false} placeholder={tr('结果', 'Result')} />
      </div>
    </div>
  )
}

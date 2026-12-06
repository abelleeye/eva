import { dump, load } from 'js-yaml'
import { js2xml } from 'xml-js'
import { JSONPath } from 'jsonpath-plus'

export function formatJson(text: string, indent = 2): string {
  return JSON.stringify(JSON.parse(text), null, indent)
}

export function minifyJson(text: string): string {
  return JSON.stringify(JSON.parse(text))
}

export function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value as Record<string, unknown>)
        .sort()
        .map((k) => [k, sortKeys((value as Record<string, unknown>)[k])]),
    )
  }
  return value
}

export function sortJson(text: string): string {
  return JSON.stringify(sortKeys(JSON.parse(text)), null, 2)
}

export function jsonToYaml(text: string): string {
  return dump(JSON.parse(text))
}

export function yamlToJson(text: string): string {
  return JSON.stringify(load(text), null, 2)
}

export function jsonToXml(text: string): string {
  return js2xml(JSON.parse(text), { compact: true, spaces: 2 })
}

function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function jsonToCsv(text: string): string {
  const data = JSON.parse(text)
  if (!Array.isArray(data)) throw new Error('CSV needs a JSON array')
  const rows: Record<string, unknown>[] = data.map((r: unknown) => (r && typeof r === 'object' && !Array.isArray(r) ? (r as Record<string, unknown>) : { value: r }))
  const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))))
  return [cols.map(csvCell).join(','), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\n')
}

export function queryJsonPath(text: string, path: string): string {
  const result = JSONPath({ path, json: JSON.parse(text), wrap: true })
  return JSON.stringify(result, null, 2)
}

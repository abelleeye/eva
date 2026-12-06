export interface Heading {
  level: number
  text: string
  line: number
}

/** Extract ATX headings, ignoring fenced code blocks. */
export function extractOutline(source: string): Heading[] {
  const out: Heading[] = []
  let fence: string | null = null
  const lines = source.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const f = line.match(/^\s{0,3}(`{3,}|~{3,})/)
    if (f) {
      if (fence === null) fence = f[1][0]
      else if (f[1][0] === fence) fence = null
      continue
    }
    if (fence) continue
    const m = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/)
    if (m) out.push({ level: m[1].length, text: m[2], line: i + 1 })
  }
  return out
}

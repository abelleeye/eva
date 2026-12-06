import { readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import path from 'node:path'

const dir = path.resolve(import.meta.dirname, '../dist/assets')
let removed = 0
let patched = 0

// 1. Strip the ttf/woff fallbacks from every CSS file so no dangling url() remains.
for (const f of readdirSync(dir)) {
  if (!f.endsWith('.css')) continue
  const p = path.join(dir, f)
  const src = readFileSync(p, 'utf8')
  const out = src.replace(/,?\s*url\([^)]*KaTeX_[^)]*\.(?:woff|ttf)\)\s*format\("?(?:woff|truetype)"?\)/g, '')
  if (out !== src) {
    writeFileSync(p, out)
    patched++
  }
}

// 2. Delete the now-unreferenced font files (woff2 is kept; Chrome supports it).
for (const f of readdirSync(dir)) {
  if (/^KaTeX_.*\.(ttf|woff)$/.test(f)) {
    rmSync(path.join(dir, f))
    removed++
  }
}
console.log(`patched ${patched} css file(s), pruned ${removed} legacy KaTeX font files (woff2 kept)`)

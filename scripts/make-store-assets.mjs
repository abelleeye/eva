import { chromium } from 'playwright'
import sharp from 'sharp'
import { mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const out = path.join(root, 'store')
mkdirSync(out, { recursive: true })

const URL = 'http://localhost:4173/index.html'

const doc = [
  '# Project Notes',
  '',
  'Write in Markdown, see the result instantly. Everything stays **offline** in your browser.',
  '',
  '## Why Eva',
  '',
  '- [x] Live preview with synced scrolling',
  '- [x] Math, diagrams and code highlighting',
  '- [x] Export to Markdown, HTML and PDF',
  '',
  '## Math',
  '',
  '$$',
  '\\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}',
  '$$',
  '',
  '## Diagram',
  '',
  '```mermaid',
  'graph LR',
  '  A[Write] --> B[Preview] --> C[Export]',
  '```',
  '',
  '## Code',
  '',
  '```ts',
  'const greet = (name: string) => `Hello, ${name}!`',
  '```',
  '',
  '| Tool | Purpose |',
  '| --- | --- |',
  '| Markdown | Write and export |',
  '| JSON | Format and convert |',
  '| Timestamp | Any time zone |',
  '',
].join('\n')

const browser = await chromium.launch()

async function shot(name, { hash, lang, theme, prep }) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page = await ctx.newPage()
  await page.addInitScript(
    ([l, t, d]) => {
      localStorage.setItem('eva.lang', l)
      localStorage.setItem('eva.theme', t)
      localStorage.setItem('eva.md.docs', JSON.stringify([{ id: 'demo', name: 'notes.md', content: d }]))
      localStorage.setItem('eva.md.active', 'demo')
    },
    [lang, theme, doc],
  )
  await page.goto(`${URL}#${hash}`)
  await page.waitForTimeout(1500)
  if (prep) await prep(page)
  await page.waitForTimeout(1200)
  const png = await page.screenshot({ type: 'png' })
  await sharp(png).flatten({ background: '#ffffff' }).removeAlpha().png().toFile(path.join(out, name))
  console.log('wrote', name)
  await ctx.close()
}

await shot('screenshot-1-markdown.png', { hash: 'markdown', lang: 'en', theme: 'light' })
await shot('screenshot-2-markdown-dark.png', { hash: 'markdown', lang: 'en', theme: 'dark' })
await shot('screenshot-3-json.png', { hash: 'json', lang: 'en', theme: 'light' })
await shot('screenshot-4-timestamp.png', {
  hash: 'timestamp',
  lang: 'en',
  theme: 'light',
  prep: async (p) => {
    await p.fill('input[placeholder^="seconds"]', '1700000000')
  },
})
await shot('screenshot-5-codec.png', {
  hash: 'codec',
  lang: 'en',
  theme: 'dark',
  prep: async (p) => {
    await p.fill('textarea:not([readonly])', 'Hello, Eva!')
  },
})
await browser.close()

// Store icon: 128x128, 24-bit PNG on the logo's own dark circle, flattened onto white
await sharp({ create: { width: 128, height: 128, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: await sharp(readFileSync(path.join(root, 'design/logo.svg')), { density: 384 }).resize(96, 96).png().toBuffer(), left: 16, top: 16 }]).png().toFile(path.join(out, 'store-icon-128.png'))
console.log('wrote store-icon-128.png (transparent corners flattened onto white)')

// Small promo tile 440x280, no alpha
const logo = await sharp(readFileSync(path.join(root, 'design/logo.svg')), { density: 384 }).resize(150, 150).png().toBuffer()
const tile = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="280">
    <rect width="440" height="280" fill="#fafaf9"/>
    <text x="220" y="212" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="700" fill="#1c1917">Eva</text>
    <text x="220" y="246" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="16" fill="#57534e">Markdown editor &amp; dev toolbox</text>
  </svg>`,
)
await sharp(tile)
  .composite([{ input: logo, left: 145, top: 30 }])
  .flatten({ background: '#fafaf9' })
  .removeAlpha()
  .png()
  .toFile(path.join(out, 'promo-tile-440x280.png'))
console.log('wrote promo-tile-440x280.png')

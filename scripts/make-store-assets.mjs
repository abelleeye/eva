import { chromium } from 'playwright'
import sharp from 'sharp'
import { mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const out = path.join(root, 'store')
mkdirSync(out, { recursive: true })

const URL = 'http://localhost:4173/index.html'

const FENCE = '```'

const docs = {
  en: [
    '# Weekly Report',
    '',
    'Highlights from the week. Everything is stored **locally** in the browser.',
    '',
    '## Progress',
    '',
    '- [x] Ship the new editor',
    '- [x] Migrate the toolbox',
    '- [ ] Publish the update',
    '',
    '## Growth',
    '',
    '$$',
    'g = \\frac{v_1 - v_0}{v_0}',
    '$$',
    '',
    '## Workflow',
    '',
    FENCE + 'mermaid',
    'graph LR',
    '  A[Draft] --> B[Review] --> C[Publish]',
    FENCE,
    '',
    '## Snippet',
    '',
    FENCE + 'ts',
    'export const sum = (a: number, b: number) => a + b',
    FENCE,
    '',
    '| Task | Status |',
    '| --- | --- |',
    '| Editor | Done |',
    '| Toolbox | Done |',
    '| Release | In progress |',
    '',
  ].join('\n'),
  zh: [
    '# 周报',
    '',
    '本周要点。所有内容都**保存在本地**浏览器中。',
    '',
    '## 进展',
    '',
    '- [x] 新编辑器上线',
    '- [x] 工具箱迁移完成',
    '- [ ] 发布更新',
    '',
    '## 增长',
    '',
    '$$',
    'g = \\frac{v_1 - v_0}{v_0}',
    '$$',
    '',
    '## 流程',
    '',
    FENCE + 'mermaid',
    'graph LR',
    '  A[起草] --> B[评审] --> C[发布]',
    FENCE,
    '',
    '## 代码',
    '',
    FENCE + 'ts',
    'export const sum = (a: number, b: number) => a + b',
    FENCE,
    '',
    '| 任务 | 状态 |',
    '| --- | --- |',
    '| 编辑器 | 完成 |',
    '| 工具箱 | 完成 |',
    '| 发布 | 进行中 |',
    '',
  ].join('\n'),
}

const browser = await chromium.launch()

async function shot(name, { hash, lang, theme, prep }) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page = await ctx.newPage()
  await page.addInitScript(
    ([l, t, d]) => {
      localStorage.setItem('eva.lang', l)
      localStorage.setItem('eva.theme', t)
      localStorage.setItem('eva.md.docs', JSON.stringify([{ id: 'demo', name: l === 'zh' ? '周报.md' : 'report.md', content: d }]))
      localStorage.setItem('eva.md.active', 'demo')
    },
    [lang, theme, docs[lang]],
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

for (const lang of ['en', 'zh']) {
  const sfx = lang === 'zh' ? '-zh' : ''
  await shot(`screenshot-1-markdown${sfx}.png`, { hash: 'markdown', lang, theme: 'light' })
  await shot(`screenshot-2-markdown-dark${sfx}.png`, { hash: 'markdown', lang, theme: 'dark' })
  await shot(`screenshot-3-json${sfx}.png`, { hash: 'json', lang, theme: 'light' })
  await shot(`screenshot-4-timestamp${sfx}.png`, {
    hash: 'timestamp',
    lang,
    theme: 'light',
    prep: async (p) => {
      await p.locator('section input').first().fill('1700000000')
    },
  })
  await shot(`screenshot-5-codec${sfx}.png`, {
    hash: 'codec',
    lang,
    theme: 'dark',
    prep: async (p) => {
      await p.fill('textarea:not([readonly])', lang === 'zh' ? '你好，Eva！' : 'Hello, Eva!')
    },
  })
}
await browser.close()

// Store icon: 128x128 PNG, transparent background, 16px padding
await sharp({ create: { width: 128, height: 128, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: await sharp(readFileSync(path.join(root, 'design/logo.svg')), { density: 384 }).resize(96, 96).png().toBuffer(), left: 16, top: 16 }])
  .png()
  .toFile(path.join(out, 'store-icon-128.png'))
console.log('wrote store-icon-128.png (transparent)')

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

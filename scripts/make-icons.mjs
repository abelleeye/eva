import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const svg = readFileSync(path.join(root, 'design/logo.svg'))

for (const size of [16, 32, 48, 128]) {
  await sharp(svg, { density: 384 })
    .resize(size, size)
    .png()
    .toFile(path.join(root, `public/icons/eva_${size}.png`))
  console.log('wrote', `public/icons/eva_${size}.png`)
}

// Large preview for the store listing (440x280 promo tile and 512 icon)
await sharp(svg, { density: 384 }).resize(512, 512).png().toFile(path.join(root, 'design/logo_512.png'))
console.log('wrote design/logo_512.png')

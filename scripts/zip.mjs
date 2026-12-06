import { readFileSync, existsSync, rmSync, readdirSync, statSync } from 'node:fs'
import { writeFileSync } from 'node:fs'
import { deflateRawSync } from 'node:zlib'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const dist = path.join(root, 'dist')
const { version } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))
const out = path.join(root, `eva-v${version}.zip`)
if (existsSync(out)) rmSync(out)

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function walk(dir, base = '') {
  const res = []
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name)
    const rel = base ? `${base}/${name}` : name
    if (statSync(full).isDirectory()) res.push(...walk(full, rel))
    else res.push({ full, rel })
  }
  return res
}

const files = walk(dist)
const locals = []
const centrals = []
let offset = 0
for (const { full, rel } of files) {
  const data = readFileSync(full)
  const comp = deflateRawSync(data)
  const name = Buffer.from(rel, 'utf8')
  const crc = crc32(data)
  const lh = Buffer.alloc(30)
  lh.writeUInt32LE(0x04034b50, 0)
  lh.writeUInt16LE(20, 4)
  lh.writeUInt16LE(0x0800, 6)
  lh.writeUInt16LE(8, 8)
  lh.writeUInt32LE(crc, 14)
  lh.writeUInt32LE(comp.length, 18)
  lh.writeUInt32LE(data.length, 22)
  lh.writeUInt16LE(name.length, 26)
  locals.push(lh, name, comp)
  const ch = Buffer.alloc(46)
  ch.writeUInt32LE(0x02014b50, 0)
  ch.writeUInt16LE(20, 4)
  ch.writeUInt16LE(20, 6)
  ch.writeUInt16LE(0x0800, 8)
  ch.writeUInt16LE(8, 10)
  ch.writeUInt32LE(crc, 16)
  ch.writeUInt32LE(comp.length, 20)
  ch.writeUInt32LE(data.length, 24)
  ch.writeUInt16LE(name.length, 28)
  ch.writeUInt32LE(offset, 42)
  centrals.push(ch, name)
  offset += lh.length + name.length + comp.length
}
const cd = Buffer.concat(centrals)
const end = Buffer.alloc(22)
end.writeUInt32LE(0x06054b50, 0)
end.writeUInt16LE(files.length, 8)
end.writeUInt16LE(files.length, 10)
end.writeUInt32LE(cd.length, 12)
end.writeUInt32LE(offset, 16)
writeFileSync(out, Buffer.concat([...locals, cd, end]))
console.log('created', out, `(${files.length} files, forward-slash paths, manifest.json at root)`)

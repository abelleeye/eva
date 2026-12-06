import { execSync } from 'node:child_process'
import { existsSync, rmSync, readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const { version } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))
const out = path.join(root, `eva-v${version}.zip`)
if (existsSync(out)) rmSync(out)
if (process.platform === 'win32') {
  execSync(`powershell -NoProfile -Command "Compress-Archive -Path '${path.join(root, 'dist')}\*' -DestinationPath '${out}'"`, { stdio: 'inherit' })
} else {
  execSync(`cd dist && zip -qr ../eva-v${version}.zip .`, { cwd: root, stdio: 'inherit' })
}
console.log('created', out)

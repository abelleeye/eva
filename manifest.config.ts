import { defineManifest } from '@crxjs/vite-plugin'
import pkg from './package.json' with { type: 'json' }

export default defineManifest({
  manifest_version: 3,
  name: '__MSG_extName__',
  short_name: 'Eva',
  version: pkg.version,
  description: '__MSG_extDescription__',
  default_locale: 'en',
  icons: {
    '16': 'icons/eva_16.png',
    '32': 'icons/eva_32.png',
    '48': 'icons/eva_48.png',
    '128': 'icons/eva_128.png',
  },
  background: { service_worker: 'src/background.ts', type: 'module' },
  action: { default_title: 'Eva' },
  permissions: [],
  content_security_policy: {
    extension_pages: "script-src 'self'; object-src 'self'",
  },
})

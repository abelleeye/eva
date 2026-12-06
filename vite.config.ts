/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { crx } from '@crxjs/vite-plugin'
import path from 'node:path'
import manifest from './manifest.config.ts'

const EMPTY_LAYOUT = '\0eva-empty-layout'
const EMPTY_DIAGRAM = '\0eva-empty-diagram'

// Trim heavy, rarely used Mermaid features (ELK layout, cytoscape-based diagrams, etc.)
const mermaidTrim = (): Plugin => ({
  name: 'eva-mermaid-trim',
  enforce: 'pre',
  resolveId(id, importer) {
    if (!importer || !importer.includes('mermaid')) return null
    if (/(^|\/)(elk|cose-bilkent|cytoscape)[^/]*\.mjs$/.test(id)) return EMPTY_LAYOUT
    if (/(architecture|usecase|swimlanes|ishikawa|venn|wardley|cynefin|railroad|treemap)Diagram[^/]*\.mjs$/.test(id)) return EMPTY_DIAGRAM
    return null
  },
  load(id) {
    if (id === EMPTY_LAYOUT)
      return 'export const render = async () => { throw new Error("This layout engine is not included in Eva") }; export default { render }'
    if (id === EMPTY_DIAGRAM)
      return 'export const diagram = { parser: { parse() { throw new Error("This diagram type is not included in Eva") } }, db: {}, renderer: { draw() {} }, styles: () => "" }'
    return null
  },
})

export default defineConfig({
  plugins: [mermaidTrim(), react(), tailwindcss(), crx({ manifest })],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1500,
    rollupOptions: { input: { index: path.resolve(import.meta.dirname, 'index.html') } },
  },
  server: { port: 5173, strictPort: true, hmr: { port: 5173 } },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})

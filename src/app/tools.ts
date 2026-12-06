import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { Key } from '@/lib/i18n'

export interface Tool {
  id: string
  labelKey: Key
  icon: string
  component: LazyExoticComponent<ComponentType>
}

// Markdown is the flagship tool and always comes first.
export const tools: Tool[] = [
  { id: 'markdown', labelKey: 'nav.markdown', icon: 'M↓', component: lazy(() => import('@/tools/markdown/MarkdownTool')) },
  { id: 'timestamp', labelKey: 'nav.timestamp', icon: '⏱', component: lazy(() => import('@/tools/timestamp/TimestampTool')) },
  { id: 'image-viewer', labelKey: 'nav.imageViewer', icon: '🖼', component: lazy(() => import('@/tools/image/ImageViewerTool')) },
  { id: 'image-base64', labelKey: 'nav.imageBase64', icon: '🔁', component: lazy(() => import('@/tools/imageBase64/ImageBase64Tool')) },
  { id: 'codec', labelKey: 'nav.codec', icon: '🔐', component: lazy(() => import('@/tools/codec/CodecTool')) },
  { id: 'json', labelKey: 'nav.json', icon: '{ }', component: lazy(() => import('@/tools/json/JsonTool')) },
]

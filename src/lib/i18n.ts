import { useSyncExternalStore } from 'react'

export type Lang = 'zh' | 'en'

const dict = {
  zh: {
    'nav.markdown': 'Markdown',
    'nav.timestamp': '时间戳',
    'nav.imageViewer': '图片查看器',
    'nav.imageBase64': '图片 / Base64',
    'nav.codec': '编解码',
    'nav.json': 'JSON',
    'theme.light': '浅色',
    'theme.dark': '深色',
    'lang.switch': 'EN',
    'soon': '即将迁移',
  },
  en: {
    'nav.markdown': 'Markdown',
    'nav.timestamp': 'Timestamp',
    'nav.imageViewer': 'Image Viewer',
    'nav.imageBase64': 'Image / Base64',
    'nav.codec': 'Encode / Decode',
    'nav.json': 'JSON',
    'theme.light': 'Light',
    'theme.dark': 'Dark',
    'lang.switch': '中文',
    'soon': 'Coming soon',
  },
} as const

export type Key = keyof (typeof dict)['zh']

const STORAGE_KEY = 'eva.lang'

function detect(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'zh' || saved === 'en') return saved
  } catch {
    /* ignore */
  }
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

let current: Lang = detect()
const listeners = new Set<() => void>()

export function setLang(lang: Lang) {
  current = lang
  try {
    localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    /* ignore */
  }
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function useLang() {
  const lang = useSyncExternalStore(subscribe, () => current)
  const t = (key: Key): string => dict[lang][key]
  return { lang, t, setLang }
}

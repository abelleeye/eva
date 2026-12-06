import { Suspense, useEffect, useState } from 'react'
import { tools } from './tools'
import { useLang } from '@/lib/i18n'
import { useTheme } from '@/lib/theme'

function currentId(): string {
  const hash = location.hash.replace('#', '')
  return tools.some((t) => t.id === hash) ? hash : tools[0].id
}

export default function App() {
  const { t, lang, setLang } = useLang()
  const { theme, toggle } = useTheme()
  const [active, setActive] = useState(currentId)

  useEffect(() => {
    const onHash = () => setActive(currentId())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const tool = tools.find((x) => x.id === active) ?? tools[0]
  const Tool = tool.component

  return (
    <div className="flex h-full">
      <aside className="flex w-14 flex-col items-center gap-1 border-r border-[color:var(--border)] bg-[color:var(--bg-soft)] py-2 sm:w-48 sm:items-stretch sm:px-2">
        <div className="mb-2 hidden px-2 py-1 text-lg font-semibold sm:block">Eva</div>
        {tools.map((x) => (
          <a
            key={x.id}
            href={`#${x.id}`}
            title={t(x.labelKey)}
            className={`flex items-center gap-2 rounded-md px-2 py-2 text-sm no-underline ${
              x.id === active
                ? 'bg-[color:var(--accent)] text-white'
                : 'text-[color:var(--fg)] hover:bg-[color:var(--border)]'
            }`}
          >
            <span className="w-6 text-center">{x.icon}</span>
            <span className="hidden sm:inline">{t(x.labelKey)}</span>
          </a>
        ))}
        <div className="mt-auto flex flex-col gap-1 sm:flex-row">
          <button
            onClick={toggle}
            className="flex-1 rounded-md px-2 py-1 text-sm hover:bg-[color:var(--border)]"
          >
            {theme === 'dark' ? t('theme.light') : t('theme.dark')}
          </button>
          <button
            onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}
            className="flex-1 rounded-md px-2 py-1 text-sm hover:bg-[color:var(--border)]"
          >
            {t('lang.switch')}
          </button>
        </div>
      </aside>
      <main className="h-full min-w-0 flex-1 overflow-hidden">
        <Suspense fallback={null}>
          <Tool />
        </Suspense>
      </main>
    </div>
  )
}

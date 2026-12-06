import { useLang } from '@/lib/i18n'

export default function Placeholder() {
  const { t } = useLang()
  return (
    <div className="flex h-full items-center justify-center text-[color:var(--fg-muted)]">
      {t('soon')}
    </div>
  )
}

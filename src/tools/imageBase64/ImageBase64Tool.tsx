import { useMemo, useState, type DragEvent } from 'react'
import { useLang } from '@/lib/i18n'
import { base64ByteLength, parseBase64Image, sizeFormat } from './convert'

const btn = 'rounded border border-[color:var(--border)] px-3 py-1 text-sm hover:bg-[color:var(--border)] disabled:opacity-40'

export default function ImageBase64Tool() {
  const { lang } = useLang()
  const tr = (zh: string, en: string) => (lang === 'zh' ? zh : en)
  const [text, setText] = useState('')
  const [fileSize, setFileSize] = useState<number | null>(null)
  const [withPrefix, setWithPrefix] = useState(true)
  const [mime, setMime] = useState('image/png')
  const [copied, setCopied] = useState(false)

  const parsed = useMemo(() => (text.trim() ? parseBase64Image(text) : null), [text])
  const src = parsed ? `data:${parsed.mime};base64,${parsed.b64}` : ''

  const load = (file: File) => {
    const r = new FileReader()
    r.onload = () => {
      const url = String(r.result)
      const p = parseBase64Image(url)
      setMime(p.mime)
      setFileSize(file.size)
      setText(withPrefix ? url : p.b64)
    }
    r.readAsDataURL(file)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    const f = e.dataTransfer.files[0]
    if (f) load(f)
  }

  const onPaste = (e: React.ClipboardEvent) => {
    const f = Array.from(e.clipboardData.files).find((x) => x.type.startsWith('image/'))
    if (f) {
      e.preventDefault()
      load(f)
    }
  }

  const download = () => {
    if (!parsed) return
    const a = document.createElement('a')
    a.href = src
    a.download = `image.${parsed.mime.split('/')[1].replace('svg+xml', 'svg').replace('jpeg', 'jpg')}`
    a.click()
  }

  return (
    <div className="flex h-full flex-col gap-3 p-4" onDragOver={(e) => e.preventDefault()} onDrop={onDrop} onPaste={onPaste}>
      <div className="flex flex-wrap items-center gap-2">
        <label className={btn + ' cursor-pointer'}>
          {tr('选择图片', 'Choose image')}
          <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) load(f); e.target.value = '' }} />
        </label>
        <label className="flex items-center gap-1 text-sm">
          <input type="checkbox" checked={withPrefix} onChange={(e) => setWithPrefix(e.target.checked)} />
          {tr('包含 data: 前缀', 'Include data: prefix')}
        </label>
        <button type="button" className={btn} disabled={!text} onClick={() => { void navigator.clipboard.writeText(withPrefix ? src : parsed?.b64 ?? ''); setCopied(true); setTimeout(() => setCopied(false), 1000) }}>
          {copied ? '✓' : tr('复制', 'Copy')}
        </button>
        <button type="button" className={btn} disabled={!parsed} onClick={download}>{tr('下载图片', 'Download image')}</button>
        <button type="button" className={btn} disabled={!text} onClick={() => { setText(''); setFileSize(null) }}>{tr('清空', 'Clear')}</button>
        {parsed && (
          <span className="text-sm text-[color:var(--fg-muted)]">
            {parsed.mime} · {tr('图片', 'Image')} {sizeFormat(fileSize ?? base64ByteLength(parsed.b64))} · Base64 {sizeFormat(parsed.b64.length)}
          </span>
        )}
        <span className="hidden">{mime}</span>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-2">
        <textarea
          className="h-full w-full resize-none break-all rounded border border-[color:var(--border)] bg-[color:var(--bg)] p-3 font-mono text-xs focus:border-[color:var(--accent)] focus:outline-none"
          value={text}
          onChange={(e) => { setText(e.target.value); setFileSize(null) }}
          placeholder={tr('粘贴 Base64 / data URL，或拖入、粘贴图片', 'Paste Base64 / data URL, or drop / paste an image')}
          spellCheck={false}
        />
        <div className="flex min-h-0 items-center justify-center overflow-auto rounded border border-[color:var(--border)] bg-[color:var(--bg-soft)] p-2">
          {src ? <img src={src} alt="preview" className="max-h-full max-w-full" /> : <span className="text-[color:var(--fg-muted)]">{tr('预览', 'Preview')}</span>}
        </div>
      </div>
    </div>
  )
}

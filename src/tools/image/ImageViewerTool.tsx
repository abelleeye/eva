import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { useLang } from '@/lib/i18n'
import { FORMATS, fromRgba, toRgba, type RawFormat } from './formats'

const field = 'rounded border border-[color:var(--border)] bg-[color:var(--bg)] px-2 py-1 text-sm focus:border-[color:var(--accent)] focus:outline-none'
const btn = 'rounded border border-[color:var(--border)] px-3 py-1 text-sm hover:bg-[color:var(--border)] disabled:opacity-40'

type Source =
  | { kind: 'raw'; data: Uint8Array; name: string }
  | { kind: 'image'; bitmap: ImageBitmap; name: string }

function save(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function ImageViewerTool() {
  const { lang } = useLang()
  const tr = (zh: string, en: string) => (lang === 'zh' ? zh : en)

  const [source, setSource] = useState<Source | null>(null)
  const [format, setFormat] = useState<RawFormat>('yu12')
  const [width, setWidth] = useState(1920)
  const [height, setHeight] = useState(1080)
  const [exportFmt, setExportFmt] = useState<RawFormat | 'png' | 'jpeg'>('png')
  const [zoom, setZoom] = useState(1)
  const [error, setError] = useState('')
  const [pixel, setPixel] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)
  const rgbaRef = useRef<Uint8ClampedArray | null>(null)

  const dims = useMemo(() => {
    if (source?.kind === 'image') return { w: source.bitmap.width, h: source.bitmap.height }
    return { w: width, h: height }
  }, [source, width, height])

  const expected = FORMATS.find((f) => f.id === format)!.size(width, height)

  useEffect(() => {
    const c = canvas.current
    if (!c || !source) return
    const ctx = c.getContext('2d')!
    setError('')
    if (source.kind === 'image') {
      c.width = source.bitmap.width
      c.height = source.bitmap.height
      ctx.drawImage(source.bitmap, 0, 0)
      rgbaRef.current = ctx.getImageData(0, 0, c.width, c.height).data
      return
    }
    if (width < 1 || height < 1) return
    const rgba = toRgba(source.data, width, height, format)
    if (!rgba) {
      setError(tr(`数据不足：需要 ${expected} 字节，实际 ${source.data.length} 字节`, `Not enough data: need ${expected} bytes, got ${source.data.length}`))
      return
    }
    c.width = width
    c.height = height
    ctx.putImageData(new ImageData(rgba as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0)
    rgbaRef.current = rgba
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, format, width, height])

  const load = async (file: File) => {
    const isRaw = !file.type.startsWith('image/')
    if (isRaw) {
      setSource({ kind: 'raw', data: new Uint8Array(await file.arrayBuffer()), name: file.name })
    } else {
      setSource({ kind: 'image', bitmap: await createImageBitmap(file), name: file.name })
    }
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    const f = e.dataTransfer.files[0]
    if (f) void load(f)
  }

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) void load(f)
    e.target.value = ''
  }

  const base = source?.name.replace(/\.[^.]+$/, '') ?? 'image'

  const exportIt = () => {
    const c = canvas.current
    const rgba = rgbaRef.current
    if (!c || !rgba || !source) return
    if (exportFmt === 'png' || exportFmt === 'jpeg') {
      c.toBlob((b) => b && save(`${base}.${exportFmt === 'jpeg' ? 'jpg' : 'png'}`, b, b.type), `image/${exportFmt}`, 0.95)
      return
    }
    save(`${base}_${c.width}x${c.height}.${exportFmt}`, fromRgba(rgba, c.width, c.height, exportFmt) as Uint8Array<ArrayBuffer>, 'application/octet-stream')
  }

  const onMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = canvas.current
    const rgba = rgbaRef.current
    if (!c || !rgba) return
    const r = c.getBoundingClientRect()
    const x = Math.floor(((e.clientX - r.left) / r.width) * c.width)
    const y = Math.floor(((e.clientY - r.top) / r.height) * c.height)
    if (x < 0 || y < 0 || x >= c.width || y >= c.height) return
    const i = (y * c.width + x) * 4
    setPixel(`(${x}, ${y})  RGB ${rgba[i]}, ${rgba[i + 1]}, ${rgba[i + 2]}  #${[rgba[i], rgba[i + 1], rgba[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`)
  }

  return (
    <div className="flex h-full flex-col" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      <div className="flex flex-wrap items-center gap-2 border-b border-[color:var(--border)] bg-[color:var(--bg-soft)] p-2">
        <label className={btn + ' cursor-pointer'}>
          {tr('打开文件', 'Open file')}
          <input type="file" hidden onChange={onFile} />
        </label>
        <select className={field} value={format} onChange={(e) => setFormat(e.target.value as RawFormat)} disabled={source?.kind === 'image'}>
          {FORMATS.map((f) => (
            <option key={f.id} value={f.id}>{f.label}</option>
          ))}
        </select>
        <input className={field + ' w-20'} type="number" min={1} value={dims.w} disabled={source?.kind === 'image'} onChange={(e) => setWidth(Number(e.target.value))} />
        <span>×</span>
        <input className={field + ' w-20'} type="number" min={1} value={dims.h} disabled={source?.kind === 'image'} onChange={(e) => setHeight(Number(e.target.value))} />
        {source?.kind === 'raw' && (
          <span className="text-xs text-[color:var(--fg-muted)]">{source.data.length} / {expected} B</span>
        )}
        <span className="mx-1 h-5 w-px bg-[color:var(--border)]" />
        <select className={field} value={exportFmt} onChange={(e) => setExportFmt(e.target.value as RawFormat | 'png' | 'jpeg')}>
          <option value="png">PNG</option>
          <option value="jpeg">JPEG</option>
          {FORMATS.map((f) => (
            <option key={f.id} value={f.id}>{f.label}</option>
          ))}
        </select>
        <button type="button" className={btn} disabled={!source || !!error} onClick={exportIt}>
          {tr('导出', 'Export')}
        </button>
        <div className="ml-auto flex items-center gap-1">
          <button type="button" className={btn} onClick={() => setZoom((z) => Math.max(0.1, z / 1.25))}>−</button>
          <button type="button" className={btn} onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
          <button type="button" className={btn} onClick={() => setZoom((z) => Math.min(16, z * 1.25))}>+</button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto bg-[color:var(--bg-soft)] p-4">
        {!source && (
          <div className="flex h-full items-center justify-center text-[color:var(--fg-muted)]">
            {tr('拖入或打开 YUV / RGB / Gray 原始文件，或 PNG / JPEG 等图片', 'Drop or open a raw YUV / RGB / Gray file, or a PNG / JPEG image')}
          </div>
        )}
        {error && <p className="mb-2 text-sm text-red-500">{error}</p>}
        <canvas
          ref={canvas}
          onMouseMove={onMove}
          style={{ width: dims.w * zoom, height: dims.h * zoom, imageRendering: zoom > 2 ? 'pixelated' : 'auto', display: source && !error ? 'block' : 'none' }}
        />
      </div>
      <div className="border-t border-[color:var(--border)] bg-[color:var(--bg-soft)] px-3 py-1 font-mono text-xs text-[color:var(--fg-muted)]">
        {pixel || tr('移动鼠标查看像素值', 'Hover to inspect pixel values')}
      </div>
    </div>
  )
}

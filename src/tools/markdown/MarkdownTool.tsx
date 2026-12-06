import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import type { EditorView } from '@codemirror/view'
import { useLang } from '@/lib/i18n'
import Editor from './Editor'
import Preview from './Preview'
import { insertBlock, link, prefixLines, wrap } from './commands'
import { buildHtml, download, printHtml } from './exporter'
import { stats } from './stats'
import { defaultDoc } from './defaultDoc'

type Mode = 'edit' | 'split' | 'preview'

const DOC_KEY = 'eva.md.doc'
const MODE_KEY = 'eva.md.mode'
const NAME_KEY = 'eva.md.name'

function load(key: string, fallback: string) {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage unavailable */
  }
}

const btn = 'rounded px-2 py-1 text-sm hover:bg-[color:var(--border)] disabled:opacity-40'

export default function MarkdownTool() {
  const { lang } = useLang()
  const tr = (zh: string, en: string) => (lang === 'zh' ? zh : en)

  const [doc, setDoc] = useState(() => load(DOC_KEY, defaultDoc))
  const [mode, setMode] = useState<Mode>(() => (load(MODE_KEY, 'split') as Mode))
  const [fileName, setFileName] = useState(() => load(NAME_KEY, 'untitled.md'))
  const [dragging, setDragging] = useState(false)

  const viewRef = useRef<EditorView | null>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  // Autosave (debounced)
  useEffect(() => {
    const id = setTimeout(() => save(DOC_KEY, doc), 400)
    return () => clearTimeout(id)
  }, [doc])
  useEffect(() => save(MODE_KEY, mode), [mode])
  useEffect(() => save(NAME_KEY, fileName), [fileName])

  const info = useMemo(() => stats(doc), [doc])

  const saveFile = () => download(fileName.endsWith('.md') ? fileName : fileName + '.md', doc)

  // Ctrl/Cmd+S saves the document as a .md file
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        saveFile()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Proportional scroll sync between editor and preview
  useEffect(() => {
    const view = viewRef.current
    const pv = previewRef.current
    if (!view || !pv) return
    const ed = view.scrollDOM
    let lock: 'ed' | 'pv' | null = null
    let timer = 0
    const sync = (from: HTMLElement, to: HTMLElement, who: 'ed' | 'pv') => () => {
      if (lock && lock !== who) return
      lock = who
      clearTimeout(timer)
      timer = window.setTimeout(() => (lock = null), 80)
      const max = from.scrollHeight - from.clientHeight
      to.scrollTop = (max > 0 ? from.scrollTop / max : 0) * (to.scrollHeight - to.clientHeight)
    }
    const a = sync(ed, pv, 'ed')
    const b = sync(pv, ed, 'pv')
    ed.addEventListener('scroll', a)
    pv.addEventListener('scroll', b)
    return () => {
      clearTimeout(timer)
      ed.removeEventListener('scroll', a)
      pv.removeEventListener('scroll', b)
    }
  }, [mode])

  const withView = (fn: (v: EditorView) => void) => () => {
    if (viewRef.current) fn(viewRef.current)
  }

  const title = () => doc.match(/^#\s+(.+)$/m)?.[1] ?? fileName.replace(/\.md$/, '')

  const bodyHtml = () => {
    if (mode === 'edit') return null
    return previewRef.current?.querySelector('.markdown-body')?.innerHTML ?? null
  }

  const withPreview = (fn: (html: string) => void) => async () => {
    if (mode === 'edit') {
      setMode('split')
      await new Promise((r) => setTimeout(r, 600))
    }
    const body = bodyHtml() ?? previewRef.current?.querySelector('.markdown-body')?.innerHTML
    if (body) fn(buildHtml(body, title()))
  }

  const openFile = async (file: File) => {
    setDoc(await file.text())
    setFileName(file.name)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) void openFile(file)
  }

  const tools: { label: string; title: string; run: () => void }[] = [
    { label: 'B', title: tr('加粗 (Ctrl+B)', 'Bold (Ctrl+B)'), run: withView((v) => wrap(v, '**', '**', 'bold')) },
    { label: 'I', title: tr('斜体 (Ctrl+I)', 'Italic (Ctrl+I)'), run: withView((v) => wrap(v, '*', '*', 'italic')) },
    { label: 'S', title: tr('删除线', 'Strikethrough'), run: withView((v) => wrap(v, '~~', '~~', 'text')) },
    { label: '</>', title: tr('行内代码', 'Inline code'), run: withView((v) => wrap(v, '`', '`', 'code')) },
    { label: 'H1', title: tr('一级标题', 'Heading 1'), run: withView((v) => prefixLines(v, '# ')) },
    { label: 'H2', title: tr('二级标题', 'Heading 2'), run: withView((v) => prefixLines(v, '## ')) },
    { label: 'H3', title: tr('三级标题', 'Heading 3'), run: withView((v) => prefixLines(v, '### ')) },
    { label: '❝', title: tr('引用', 'Quote'), run: withView((v) => prefixLines(v, '> ')) },
    { label: '•', title: tr('无序列表', 'Bullet list'), run: withView((v) => prefixLines(v, '- ')) },
    { label: '1.', title: tr('有序列表', 'Numbered list'), run: withView((v) => prefixLines(v, (i) => `${i + 1}. `)) },
    { label: '☑', title: tr('任务列表', 'Task list'), run: withView((v) => prefixLines(v, '- [ ] ')) },
    { label: '🔗', title: tr('链接 (Ctrl+K)', 'Link (Ctrl+K)'), run: withView(link) },
    { label: '🖼', title: tr('图片', 'Image'), run: withView((v) => wrap(v, '![', '](https://)', 'alt')) },
    { label: '{ }', title: tr('代码块', 'Code block'), run: withView((v) => insertBlock(v, '```js\n\n```')) },
    { label: '▦', title: tr('表格', 'Table'), run: withView((v) => insertBlock(v, '| Column 1 | Column 2 | Column 3 |\n| --- | --- | --- |\n|  |  |  |')) },
    { label: '∑', title: tr('数学公式', 'Math block'), run: withView((v) => insertBlock(v, '$$\n\n$$')) },
    { label: '◇', title: tr('Mermaid 图表', 'Mermaid diagram'), run: withView((v) => insertBlock(v, '```mermaid\ngraph TD\n  A --> B\n```')) },
    { label: '—', title: tr('分隔线', 'Horizontal rule'), run: withView((v) => insertBlock(v, '---')) },
  ]

  const modes: [Mode, string][] = [
    ['edit', tr('编辑', 'Edit')],
    ['split', tr('分栏', 'Split')],
    ['preview', tr('预览', 'Preview')],
  ]

  return (
    <div
      className="relative flex h-full flex-col"
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <div className="flex flex-wrap items-center gap-1 border-b border-[color:var(--border)] bg-[color:var(--bg-soft)] px-2 py-1">
        <input
          value={fileName}
          onChange={(e) => setFileName(e.target.value)}
          aria-label="file name"
          className="mr-2 w-40 rounded border border-transparent bg-transparent px-2 py-1 text-sm hover:border-[color:var(--border)] focus:border-[color:var(--accent)] focus:outline-none"
        />
        {tools.map((x) => (
          <button key={x.title} type="button" title={x.title} onClick={x.run} disabled={mode === 'preview'} className={btn}>
            {x.label}
          </button>
        ))}
        <span className="mx-1 h-5 w-px bg-[color:var(--border)]" />
        <button type="button" className={btn} onClick={() => fileInput.current?.click()}>
          {tr('打开', 'Open')}
        </button>
        <button type="button" className={btn} onClick={saveFile}>
          {tr('保存 .md', 'Save .md')}
        </button>
        <button type="button" className={btn} onClick={withPreview((h) => download(fileName.replace(/\.md$/, '') + '.html', h, 'text/html;charset=utf-8'))}>
          HTML
        </button>
        <button type="button" className={btn} onClick={withPreview(printHtml)}>
          PDF
        </button>
        <button type="button" className={btn} onClick={withPreview((h) => navigator.clipboard.writeText(h))}>
          {tr('复制 HTML', 'Copy HTML')}
        </button>
        <div className="ml-auto flex overflow-hidden rounded border border-[color:var(--border)]">
          {modes.map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-3 py-1 text-sm ${mode === m ? 'bg-[color:var(--accent)] text-white' : 'hover:bg-[color:var(--border)]'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept=".md,.markdown,.txt,text/markdown,text/plain"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void openFile(f)
            e.target.value = ''
          }}
        />
      </div>

      <div className="flex min-h-0 flex-1">
        {mode !== 'preview' && (
          <div className={`min-w-0 flex-1 overflow-hidden ${mode === 'split' ? 'border-r border-[color:var(--border)]' : ''}`}>
            <Editor value={doc} onChange={setDoc} viewRef={viewRef} />
          </div>
        )}
        {mode !== 'edit' && (
          <div className="min-w-0 flex-1 overflow-hidden">
            <Preview source={doc} ref={previewRef} />
          </div>
        )}
      </div>

      <div className="flex gap-4 border-t border-[color:var(--border)] bg-[color:var(--bg-soft)] px-3 py-1 text-xs text-[color:var(--fg-muted)]">
        <span>{tr('字数', 'Words')}: {info.words}</span>
        <span>{tr('字符', 'Characters')}: {info.chars}</span>
        <span>{tr('行', 'Lines')}: {info.lines}</span>
        <span>{tr('阅读', 'Read')}: ~{info.minutes} {tr('分钟', 'min')}</span>
        <span className="ml-auto">{tr('已自动保存到本地', 'Autosaved locally')}</span>
      </div>

      {dragging && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[color:var(--bg)]/80 text-lg text-[color:var(--accent)] outline-2 -outline-offset-8 outline-dashed outline-[color:var(--accent)]">
          {tr('拖放 .md 文件到此处打开', 'Drop a .md file to open it')}
        </div>
      )}
    </div>
  )
}

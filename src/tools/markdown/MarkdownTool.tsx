import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import type { EditorView } from '@codemirror/view'
import { openSearchPanel } from '@codemirror/search'
import { useLang } from '@/lib/i18n'
import Editor from './Editor'
import Preview from './Preview'
import { insertBlock, link, prefixLines, wrap } from './commands'
import { buildHtml, download, printHtml } from './exporter'
import { stats } from './stats'
import { defaultDoc } from './defaultDoc'
import { loadActive, loadDocs, newId, saveActive, saveDocs, type Doc } from './docs'
import { extractOutline } from './outline'

type Mode = 'edit' | 'split' | 'preview'

const MODE_KEY = 'eva.md.mode'
const OUTLINE_KEY = 'eva.md.outline'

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

  const [docs, setDocs] = useState<Doc[]>(() => loadDocs(defaultDoc))
  const [activeId, setActiveId] = useState(() => loadActive(docs))
  const [mode, setMode] = useState<Mode>(() => load(MODE_KEY, 'split') as Mode)
  const [showOutline, setShowOutline] = useState(() => load(OUTLINE_KEY, '1') === '1')
  const [dragging, setDragging] = useState(false)

  const viewRef = useRef<EditorView | null>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const active = docs.find((d) => d.id === activeId) ?? docs[0]
  const doc = active.content
  const fileName = active.name

  const updateActive = (patch: Partial<Doc>) =>
    setDocs((ds) => ds.map((d) => (d.id === active.id ? { ...d, ...patch } : d)))
  const setDoc = (content: string) => updateActive({ content })
  const setFileName = (name: string) => updateActive({ name })

  // Autosave (debounced)
  useEffect(() => {
    const id = setTimeout(() => saveDocs(docs), 400)
    return () => clearTimeout(id)
  }, [docs])
  useEffect(() => saveActive(active.id), [active.id])
  useEffect(() => save(MODE_KEY, mode), [mode])
  useEffect(() => save(OUTLINE_KEY, showOutline ? '1' : '0'), [showOutline])

  const info = useMemo(() => stats(doc), [doc])
  const outline = useMemo(() => extractOutline(doc), [doc])

  const saveFile = () => download(fileName.endsWith('.md') ? fileName : fileName + '.md', doc)

  const addDoc = (name = 'untitled.md', content = '') => {
    const d: Doc = { id: newId(), name, content }
    setDocs((ds) => [...ds, d])
    setActiveId(d.id)
  }

  const closeDoc = (id: string) => {
    if (docs.length === 1) {
      setDocs([{ id: newId(), name: 'untitled.md', content: '' }])
      setActiveId('')
      return
    }
    const idx = docs.findIndex((d) => d.id === id)
    const next = docs.filter((d) => d.id !== id)
    setDocs(next)
    if (id === active.id) setActiveId(next[Math.max(0, idx - 1)].id)
  }

  // Ctrl/Cmd+S saves, Ctrl/Cmd+F opens find/replace in the editor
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
  }, [mode, active.id])

  const withView = (fn: (v: EditorView) => void) => () => {
    if (viewRef.current) fn(viewRef.current)
  }

  const title = () => doc.match(/^#\s+(.+)$/m)?.[1] ?? fileName.replace(/\.md$/, '')

  const withPreview = (fn: (html: string) => void) => async () => {
    if (mode === 'edit') {
      setMode('split')
      await new Promise((r) => setTimeout(r, 600))
    }
    const body = previewRef.current?.querySelector('.markdown-body')?.innerHTML
    if (body) fn(buildHtml(body, title()))
  }

  const openFile = async (file: File) => {
    addDoc(file.name, await file.text())
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    for (const file of Array.from(e.dataTransfer.files)) void openFile(file)
  }

  const jumpTo = (line: number) => {
    const v = viewRef.current
    if (v && mode !== 'preview') {
      const pos = v.state.doc.line(Math.min(line, v.state.doc.lines)).from
      v.dispatch({ selection: { anchor: pos }, scrollIntoView: true })
      v.focus()
    } else {
      const h = outline.find((o) => o.line === line)
      const els = previewRef.current?.querySelectorAll('h1,h2,h3,h4,h5,h6')
      const idx = outline.findIndex((o) => o.line === line)
      if (h && els?.[idx]) els[idx].scrollIntoView({ behavior: 'smooth' })
    }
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
    { label: '🔍', title: tr('查找/替换 (Ctrl+F)', 'Find / Replace (Ctrl+F)'), run: withView((v) => { openSearchPanel(v) }) },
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
      {/* Document tabs */}
      <div className="flex items-center overflow-x-auto border-b border-[color:var(--border)] bg-[color:var(--bg-soft)]">
        {docs.map((d) => (
          <div
            key={d.id}
            className={`group flex shrink-0 items-center gap-1 border-r border-[color:var(--border)] px-3 py-1.5 text-sm ${
              d.id === active.id ? 'bg-[color:var(--bg)] font-medium' : 'text-[color:var(--fg-muted)] hover:bg-[color:var(--border)]'
            }`}
          >
            <button type="button" onClick={() => setActiveId(d.id)} className="max-w-40 truncate">
              {d.name}
            </button>
            <button
              type="button"
              title={tr('关闭', 'Close')}
              onClick={() => closeDoc(d.id)}
              className="rounded px-1 opacity-50 hover:bg-[color:var(--border)] hover:opacity-100"
            >
              ×
            </button>
          </div>
        ))}
        <button type="button" title={tr('新建文档', 'New document')} onClick={() => addDoc()} className="shrink-0 px-3 py-1.5 text-sm hover:bg-[color:var(--border)]">
          +
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1 border-b border-[color:var(--border)] bg-[color:var(--bg-soft)] px-2 py-1">
        <input
          value={fileName}
          onChange={(e) => setFileName(e.target.value)}
          aria-label="file name"
          className="mr-2 w-40 rounded border border-transparent bg-transparent px-2 py-1 text-sm hover:border-[color:var(--border)] focus:border-[color:var(--accent)] focus:outline-none"
        />
        <button type="button" title={tr('大纲', 'Outline')} className={btn} onClick={() => setShowOutline((s) => !s)}>
          ☰
        </button>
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
          multiple
          accept=".md,.markdown,.txt,text/markdown,text/plain"
          hidden
          onChange={(e) => {
            for (const f of Array.from(e.target.files ?? [])) void openFile(f)
            e.target.value = ''
          }}
        />
      </div>

      <div className="flex min-h-0 flex-1">
        {showOutline && (
          <nav className="hidden w-52 shrink-0 overflow-y-auto border-r border-[color:var(--border)] bg-[color:var(--bg-soft)] p-2 text-sm md:block">
            <div className="mb-1 px-1 text-xs uppercase tracking-wide text-[color:var(--fg-muted)]">{tr('大纲', 'Outline')}</div>
            {outline.length === 0 && <div className="px-1 text-[color:var(--fg-muted)]">{tr('暂无标题', 'No headings')}</div>}
            {outline.map((h) => (
              <button
                key={h.line}
                type="button"
                onClick={() => jumpTo(h.line)}
                style={{ paddingLeft: (h.level - 1) * 12 + 4 }}
                className="block w-full truncate rounded py-1 pr-1 text-left hover:bg-[color:var(--border)]"
              >
                {h.text}
              </button>
            ))}
          </nav>
        )}
        {mode !== 'preview' && (
          <div className={`min-w-0 flex-1 overflow-hidden ${mode === 'split' ? 'border-r border-[color:var(--border)]' : ''}`}>
            <Editor key={active.id} value={doc} onChange={setDoc} viewRef={viewRef} />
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
          {tr('拖放 .md 文件到此处打开', 'Drop .md files to open them')}
        </div>
      )}
    </div>
  )
}

import css from './markdown.css?inline'

export function download(name: string, content: string, type = 'text/markdown;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function buildHtml(body: string, title: string) {
  const esc = title.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)
  return [
    '<!doctype html><html><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc}</title>`,
    '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">',
    `<style>:root{--bg:#fff;--bg-soft:#f6f8fa;--fg:#1f2328;--fg-muted:#59636e;--border:#d1d9e0;--accent:#0969da}`,
    `body{margin:0;background:var(--bg);color:var(--fg);font-family:system-ui,-apple-system,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif}`,
    `.copy-btn{display:none}@media print{pre{white-space:pre-wrap}}${css}</style>`,
    `</head><body><article class="markdown-body">${body}</article></body></html>`,
  ].join('')
}

export function printHtml(html: string) {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  frame.srcdoc = html
  frame.onload = () => {
    const win = frame.contentWindow
    if (!win) return
    setTimeout(() => {
      win.focus()
      win.print()
      setTimeout(() => frame.remove(), 1000)
    }, 300)
  }
  document.body.appendChild(frame)
}

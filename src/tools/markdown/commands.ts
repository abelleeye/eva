import type { EditorView } from '@codemirror/view'

export function wrap(view: EditorView, before: string, after = before, placeholder = '') {
  const { from, to } = view.state.selection.main
  const sel = view.state.sliceDoc(from, to) || placeholder
  view.dispatch({
    changes: { from, to, insert: before + sel + after },
    selection: { anchor: from + before.length, head: from + before.length + sel.length },
  })
  view.focus()
}

export function prefixLines(view: EditorView, prefix: string | ((i: number) => string)) {
  const { from, to } = view.state.selection.main
  const doc = view.state.doc
  const first = doc.lineAt(from).number
  const last = doc.lineAt(to).number
  const changes: { from: number; insert: string }[] = []
  for (let n = first; n <= last; n++) {
    const p = typeof prefix === 'function' ? prefix(n - first) : prefix
    changes.push({ from: doc.line(n).from, insert: p })
  }
  view.dispatch({ changes })
  view.focus()
}

export function insertBlock(view: EditorView, text: string) {
  const { to } = view.state.selection.main
  const line = view.state.doc.lineAt(to)
  const insert = '\n\n' + text + '\n'
  view.dispatch({
    changes: { from: line.to, insert },
    selection: { anchor: line.to + insert.length },
  })
  view.focus()
}

export const link = (v: EditorView) => wrap(v, '[', '](https://)', 'text')

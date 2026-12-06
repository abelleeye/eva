export interface Doc {
  id: string
  name: string
  content: string
}

const KEY = 'eva.md.docs'
const ACTIVE_KEY = 'eva.md.active'

export function newId() {
  return Math.random().toString(36).slice(2, 10)
}

export function loadDocs(fallbackContent: string): Doc[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Doc[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
    // migrate the single-document format used by the first v5 checkpoint
    const legacy = localStorage.getItem('eva.md.doc')
    if (legacy !== null) {
      return [{ id: newId(), name: localStorage.getItem('eva.md.name') ?? 'untitled.md', content: legacy }]
    }
  } catch {
    /* ignore */
  }
  return [{ id: newId(), name: 'untitled.md', content: fallbackContent }]
}

export function saveDocs(docs: Doc[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(docs))
  } catch {
    /* storage full or unavailable */
  }
}

export function loadActive(docs: Doc[]): string {
  try {
    const id = localStorage.getItem(ACTIVE_KEY)
    if (id && docs.some((d) => d.id === id)) return id
  } catch {
    /* ignore */
  }
  return docs[0].id
}

export function saveActive(id: string) {
  try {
    localStorage.setItem(ACTIVE_KEY, id)
  } catch {
    /* ignore */
  }
}

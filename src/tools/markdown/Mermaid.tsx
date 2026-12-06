import { useEffect, useState } from 'react'
import { useTheme } from '@/lib/theme'

let seq = 0

export default function Mermaid({ code }: { code: string }) {
  const { theme } = useTheme()
  const [svg, setSvg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const id = `mmd-${++seq}`
    ;(async () => {
      try {
        const mermaid = (await import('mermaid')).default
        mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', layout: 'dagre', theme: theme === 'dark' ? 'dark' : 'default' })
        const out = await mermaid.render(id, code)
        if (!cancelled) {
          setSvg(out.svg)
          setError('')
        }
      } catch (e) {
        document.getElementById('d' + id)?.remove()
        if (!cancelled) setError(e instanceof Error ? e.message : String(e))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [code, theme])

  if (error) return <pre className="mermaid-error">{error}</pre>
  return <div className="mermaid-box" dangerouslySetInnerHTML={{ __html: svg }} />
}

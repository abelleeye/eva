import { Children, Suspense, isValidElement, lazy, useDeferredValue, useState, type ReactNode, type Ref } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkFrontmatter from 'remark-frontmatter'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema, type Options as SanitizeOptions } from 'rehype-sanitize'
import rehypeSlug from 'rehype-slug'
import rehypeKatex from 'rehype-katex'
import rehypeHighlight from 'rehype-highlight'
import 'katex/dist/katex.min.css'
import './markdown.css'

const Mermaid = lazy(() => import('./Mermaid'))

const schema: SanitizeOptions = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    span: [...(defaultSchema.attributes?.span ?? []), ['className', 'math-inline', 'math-display']] as never,
    div: [...(defaultSchema.attributes?.div ?? []), ['className', 'math', 'math-display']] as never,
    code: [...(defaultSchema.attributes?.code ?? []), ['className', /^language-./, 'math-inline', 'math-display']] as never,
  },
}

const remarkPlugins = [remarkGfm, remarkMath, remarkFrontmatter]
const rehypePlugins = [
  rehypeRaw,
  [rehypeSanitize, schema],
  rehypeSlug,
  rehypeKatex,
  [rehypeHighlight, { detect: false, plainText: ['mermaid'] }],
] as never

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children)
  return ''
}

function CodeBlock({ children }: { children?: ReactNode }) {
  const [copied, setCopied] = useState(false)
  return (
    <pre>
      <button
        type="button"
        className="copy-btn"
        onClick={() => {
          navigator.clipboard.writeText(textOf(children).replace(/\n$/, ''))
          setCopied(true)
          setTimeout(() => setCopied(false), 1200)
        }}
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
      {children}
    </pre>
  )
}

function PreBlock({ children }: { children?: ReactNode }) {
  const child = Children.toArray(children)[0]
  if (isValidElement<{ className?: string; children?: ReactNode }>(child) && /language-mermaid/.test(child.props.className ?? '')) {
    return (
      <Suspense fallback={null}>
        <Mermaid code={textOf(child.props.children).trim()} />
      </Suspense>
    )
  }
  return <CodeBlock>{children}</CodeBlock>
}

const components: Components = {
  a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
  pre: PreBlock,
}

export default function Preview({ source, ref }: { source: string; ref?: Ref<HTMLDivElement> }) {
  const deferred = useDeferredValue(source)
  return (
    <div ref={ref} className="md-preview h-full overflow-auto">
      <article className="markdown-body">
        <ReactMarkdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={components}>
          {deferred}
        </ReactMarkdown>
      </article>
    </div>
  )
}

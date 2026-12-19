import Image from 'next/image'
import { Fragment } from 'react'
import type { ArticleBlock, ArticleCalloutTone } from '@/types/codelphi'

export function renderRichInline(text: string) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g)
  return parts.map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={index}
          className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[0.9em] text-indigo-200"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={index} className="italic text-slate-200">
          {part.slice(1, -1)}
        </em>
      )
    }
    return <Fragment key={index}>{part}</Fragment>
  })
}

function calloutClasses(tone: ArticleCalloutTone): string {
  if (tone === 'insight') return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
  if (tone === 'pitfall') return 'border-red-500/30 bg-red-500/10 text-red-100'
  return 'border-sky-500/30 bg-sky-500/10 text-sky-100'
}

/**
 * Renders an individual Codelphi ArticleBlock across articles, previews, and the authoring guide.
 */
export function BlockRenderer({ block }: { block: ArticleBlock }) {
  switch (block.type) {
    case 'paragraph':
      return <p className="text-sm leading-7 text-slate-300">{renderRichInline(block.text)}</p>

    case 'heading':
      return <h3 className="pt-2 text-lg font-semibold text-white">{block.text}</h3>

    case 'list':
      return block.ordered ? (
        <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-6 text-slate-300">
          {block.items.map((item, idx) => (
            <li key={idx}>{renderRichInline(item)}</li>
          ))}
        </ol>
      ) : (
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6 text-slate-300">
          {block.items.map((item, idx) => (
            <li key={idx}>{renderRichInline(item)}</li>
          ))}
        </ul>
      )

    case 'callout':
      return (
        <div className={`rounded-xl border p-4 ${calloutClasses(block.tone)}`}>
          {block.title ? (
            <p className="mb-1 text-xs font-bold uppercase tracking-wider">{block.title}</p>
          ) : null}
          <p className="text-sm leading-6">{renderRichInline(block.text)}</p>
        </div>
      )

    case 'steps':
      return (
        <ol className="space-y-3">
          {block.items.map((step, idx) => (
            <li
              key={idx}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm"
            >
              <p className="font-semibold text-white">
                {idx + 1}. {step.title}
              </p>
              <p className="mt-1 leading-6 text-slate-300">{renderRichInline(step.detail)}</p>
            </li>
          ))}
        </ol>
      )

    case 'table':
      return (
        <figure className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                {block.headers.map((header, idx) => (
                  <th key={idx} className="px-3 py-2 font-semibold">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-300">
              {block.rows.map((row, rowIdx) => (
                <tr key={rowIdx}>
                  {row.map((cell, cellIdx) => (
                    <td key={cellIdx} className="px-3 py-2">
                      {renderRichInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {block.caption ? (
            <figcaption className="mt-2 text-xs text-slate-400">{block.caption}</figcaption>
          ) : null}
        </figure>
      )

    case 'code':
      return (
        <figure className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
          {block.title || block.language ? (
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/80 px-4 py-2 text-xs text-slate-400">
              <span className="font-medium text-slate-200">{block.title ?? 'Code'}</span>
              {block.language ? <span className="font-mono">{block.language}</span> : null}
            </div>
          ) : null}
          <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-slate-200">
            <code>{block.code}</code>
          </pre>
          {block.caption ? (
            <figcaption className="border-t border-slate-800 px-4 py-2 text-xs text-slate-400">
              {block.caption}
            </figcaption>
          ) : null}
        </figure>
      )

    case 'figure':
      return (
        <figure className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs text-slate-300">
          <p className="font-mono text-indigo-300">Figure: {block.figure.id}</p>
          <p className="mt-1 text-slate-400">{block.figure.alt}</p>
          {block.figure.caption ? (
            <figcaption className="mt-2 text-slate-400">{block.figure.caption}</figcaption>
          ) : null}
        </figure>
      )

    case 'image':
      return (
        <figure className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          {block.url ? (
            <Image
              src={block.url}
              alt={block.alt || 'Article diagram'}
              width={1200}
              height={675}
              unoptimized
              className="h-auto w-full rounded-lg object-contain"
            />
          ) : (
            <p className="py-6 text-center text-xs text-slate-500">No image uploaded yet.</p>
          )}
          {block.caption ? (
            <figcaption className="text-center text-xs text-slate-400">{block.caption}</figcaption>
          ) : null}
        </figure>
      )

    case 'quote':
      return (
        <blockquote className="border-l-2 border-indigo-400 pl-4 text-sm italic text-slate-300">
          <p>{renderRichInline(block.text)}</p>
          {block.attribution ? (
            <footer className="mt-1 text-xs not-italic text-slate-400">
              — {block.attribution}
            </footer>
          ) : null}
        </blockquote>
      )
  }
}

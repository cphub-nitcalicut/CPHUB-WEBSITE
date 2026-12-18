import Image from 'next/image'
import Link from 'next/link'
import { Fragment } from 'react'
import { AppNav } from '@/components/app-nav'
import type { UserRole } from '@/types/auth'
import type {
  ArticleBlock,
  ArticleCalloutTone,
  CodelphiArticle,
  CodelphiNeighbours,
} from '@/types/codelphi'

interface CodelphiArticleViewProps {
  role: UserRole | null
  article: CodelphiArticle
  neighbours: CodelphiNeighbours
}

function renderRichInline(text: string) {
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

function BlockRenderer({ block }: { block: ArticleBlock }) {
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
          <Image
            src={block.url}
            alt={block.alt}
            width={1200}
            height={675}
            unoptimized
            className="h-auto w-full rounded-lg object-contain"
          />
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

/**
 * Full reading view for /codelphi/[slug].
 */
export function CodelphiArticleView({ role, article, neighbours }: CodelphiArticleViewProps) {
  const isStaff = role === 'member' || role === 'lead'

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {role ? (
        <AppNav activeTab="codelphi" role={role} />
      ) : (
        <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5">
            <Link href="/" className="text-base font-bold tracking-tight text-white">
              CP-HUB
            </Link>
            <Link
              href={`/login?next=${encodeURIComponent(`/codelphi/${article.slug}`)}`}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              Sign in
            </Link>
          </div>
        </header>
      )}

      <main className="mx-auto max-w-4xl space-y-8 px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/codelphi" className="text-sm font-medium text-slate-400 hover:text-white">
            ← Back to Codelphi
          </Link>

          {isStaff ? (
            <Link
              href="/admin"
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
            >
              Manage in Admin →
            </Link>
          ) : null}
        </div>

        {article.status === 'draft' ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-200">
            Draft Preview — only CP-HUB members and leads can view this article before it is
            published.
          </div>
        ) : null}

        <article className="space-y-8 rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-xl">
          <header className="space-y-4 border-b border-slate-800 pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              {article.issueNumber !== null ? (
                <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-0.5 font-mono font-semibold text-indigo-300">
                  Issue {String(article.issueNumber).padStart(2, '0')}
                </span>
              ) : null}
              <span>{article.readingMinutes} min read</span>
              {article.topics.map((topic) => (
                <span
                  key={topic}
                  className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-slate-300"
                >
                  {topic}
                </span>
              ))}
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white">{article.title}</h1>

            {article.dek ? (
              <p className="text-base leading-relaxed text-slate-300">{article.dek}</p>
            ) : null}

            {article.prerequisites ? (
              <p className="text-xs text-slate-400">
                <strong className="text-slate-200">Prerequisites:</strong> {article.prerequisites}
              </p>
            ) : null}
          </header>

          {article.tldr.length > 0 ? (
            <section className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                TL;DR
              </h2>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-slate-200">
                {article.tldr.map((bullet, idx) => (
                  <li key={idx}>{renderRichInline(bullet)}</li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="space-y-8">
            {article.sections.map((section) => (
              <section key={section.id} id={section.id} className="space-y-4">
                <h2 className="text-xl font-bold text-white">{section.title}</h2>
                <div className="space-y-4">
                  {section.blocks.map((block, idx) => (
                    <BlockRenderer key={idx} block={block} />
                  ))}
                </div>
              </section>
            ))}
          </div>

          {article.practice.length > 0 ? (
            <section className="space-y-3 border-t border-slate-800 pt-6">
              <h2 className="text-lg font-semibold text-white">Practice Problems</h2>
              <ul className="space-y-2">
                {article.practice.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-sm"
                  >
                    <div>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-indigo-400 hover:underline"
                      >
                        {item.title} ↗
                      </a>
                      {item.note ? <p className="text-xs text-slate-400">{item.note}</p> : null}
                    </div>
                    {item.difficulty ? (
                      <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 font-mono text-xs text-slate-300">
                        {item.difficulty}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {article.references.length > 0 ? (
            <section className="space-y-3 border-t border-slate-800 pt-6">
              <h2 className="text-lg font-semibold text-white">References</h2>
              <ul className="space-y-2 text-sm">
                {article.references.map((ref, idx) => (
                  <li key={idx}>
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-indigo-400 hover:underline"
                    >
                      {ref.title} ↗
                    </a>
                    {ref.note ? <span className="text-xs text-slate-400"> — {ref.note}</span> : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {article.closing ? (
            <p className="border-t border-slate-800 pt-6 text-sm leading-7 text-slate-300">
              {renderRichInline(article.closing)}
            </p>
          ) : null}
        </article>

        {neighbours.previous || neighbours.next ? (
          <nav className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {neighbours.previous ? (
              <Link
                href={`/codelphi/${encodeURIComponent(neighbours.previous.slug)}`}
                className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 transition hover:border-slate-700"
              >
                <span className="text-xs text-slate-400">← Newer Issue</span>
                <p className="mt-1 text-sm font-semibold text-white">
                  {neighbours.previous.title}
                </p>
              </Link>
            ) : (
              <div />
            )}

            {neighbours.next ? (
              <Link
                href={`/codelphi/${encodeURIComponent(neighbours.next.slug)}`}
                className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 text-right transition hover:border-slate-700"
              >
                <span className="text-xs text-slate-400">Older Issue →</span>
                <p className="mt-1 text-sm font-semibold text-white">{neighbours.next.title}</p>
              </Link>
            ) : null}
          </nav>
        ) : null}
      </main>
    </div>
  )
}

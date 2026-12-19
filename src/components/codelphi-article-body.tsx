import { BlockRenderer, renderRichInline } from '@/components/codelphi-block-renderer'
import type {
  ArticlePractice,
  ArticleReference,
  ArticleSection,
} from '@/types/codelphi'

export interface CodelphiArticleBodyData {
  issueNumber: number | null
  readingMinutes: number
  topics: string[]
  title: string
  dek: string | null
  prerequisites: string | null
  tldr: string[]
  sections: ArticleSection[]
  practice: ArticlePractice[]
  references: ArticleReference[]
  closing: string | null
}

/**
 * Shared Codelphi article renderer used by both /codelphi/[slug] and the admin live preview.
 */
export function CodelphiArticleBody({ article }: { article: CodelphiArticleBodyData }) {
  return (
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

        <h1 className="text-3xl font-bold tracking-tight text-white">
          {article.title || 'Untitled Codelphi Issue'}
        </h1>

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
          <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-300">TL;DR</h2>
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
                    href={item.url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-indigo-400 hover:underline"
                  >
                    {item.title || 'Practice problem'} ↗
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
                  href={ref.url || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-indigo-400 hover:underline"
                >
                  {ref.title || 'Reference'} ↗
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
  )
}

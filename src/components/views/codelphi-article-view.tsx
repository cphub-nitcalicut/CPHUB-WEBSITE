import Link from 'next/link'
import { AppNav } from '@/components/app-nav'
import { CodelphiArticleBody } from '@/components/codelphi-article-body'
import type { UserRole } from '@/types/auth'
import type { CodelphiArticle, CodelphiNeighbours } from '@/types/codelphi'

interface CodelphiArticleViewProps {
  role: UserRole | null
  article: CodelphiArticle
  neighbours: CodelphiNeighbours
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

        <CodelphiArticleBody article={article} />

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

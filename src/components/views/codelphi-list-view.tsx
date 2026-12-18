import Link from 'next/link'
import { AppNav } from '@/components/app-nav'
import { CodelphiExplorer } from '@/components/codelphi-explorer'
import type { UserRole } from '@/types/auth'
import type { CodelphiIssueSummary } from '@/types/codelphi'

interface CodelphiListViewProps {
  role: UserRole | null
  issues: CodelphiIssueSummary[]
}

/**
 * Frontend presentation for /codelphi archive page.
 */
export function CodelphiListView({ role, issues }: CodelphiListViewProps) {
  const isStaff = role === 'member' || role === 'lead'

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {role ? (
        <AppNav activeTab="codelphi" role={role} />
      ) : (
        <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
            <Link href="/" className="text-base font-bold tracking-tight text-white">
              CP-HUB
            </Link>
            <Link
              href="/login?next=/codelphi"
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              Sign in
            </Link>
          </div>
        </header>
      )}

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
              Codelphi Editorial
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-white">Codelphi Archive</h1>
            <p className="max-w-2xl text-sm text-slate-400">
              Deep-dive competitive programming notes, algorithms, and editorial issues from CP-HUB
              NITC.
            </p>
          </div>

          {isStaff ? (
            <Link
              href="/admin"
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              Manage Articles in Admin →
            </Link>
          ) : null}
        </div>

        <CodelphiExplorer issues={issues} />
      </main>
    </div>
  )
}

import Link from 'next/link'
import { AppNav } from '@/frontend/components/app-nav'
import type { UserRole } from '@/types/auth'

interface NoCurrentSeasonViewProps {
  activeTab: 'codyssey' | 'leaderboard'
  role: UserRole
}

/**
 * Fallback view when no event is currently marked as the active season.
 */
export function NoCurrentSeasonView({ activeTab, role }: NoCurrentSeasonViewProps) {
  const isLead = role === 'lead'

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <AppNav activeTab={activeTab} role={role} />

      <main className="mx-auto flex max-w-4xl items-center justify-center px-4 py-16">
        <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900/80 p-8 text-center shadow-xl">
          <h1 className="text-2xl font-bold text-white">No Current Season Set</h1>
          <p className="mt-2 text-sm text-slate-400">
            A CP-HUB lead has not marked an active season yet.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/events"
              className="rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400"
            >
              Browse All Events
            </Link>

            {isLead ? (
              <Link
                href="/admin"
                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-700"
              >
                Set Current Season in Admin
              </Link>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  )
}

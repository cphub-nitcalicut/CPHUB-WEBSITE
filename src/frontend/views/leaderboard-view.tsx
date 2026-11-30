import Link from 'next/link'
import { AppNav } from '@/frontend/components/app-nav'
import { EventLeaderboard } from '@/frontend/components/event-leaderboard'
import type { UserRole } from '@/types/auth'
import type { EventSummary, LeaderboardEntry } from '@/types/events'

interface LeaderboardViewProps {
  role: UserRole
  currentUserId: string
  event: Omit<EventSummary, 'registrationStatus'>
  entries: LeaderboardEntry[]
}

/**
 * Dedicated /leaderboard view for the active current season event.
 */
export function LeaderboardView({
  role,
  currentUserId,
  event,
  entries,
}: LeaderboardViewProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <AppNav activeTab="leaderboard" role={role} />

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
              Current Season Leaderboard
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-white">{event.title}</h1>
            {event.description ? (
              <p className="max-w-2xl text-sm text-slate-400">{event.description}</p>
            ) : null}
          </div>

          <Link
            href={`/events/${encodeURIComponent(event.slug)}`}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
          >
            Go to {event.title} →
          </Link>
        </div>

        <EventLeaderboard entries={entries} currentUserId={currentUserId} />
      </main>
    </div>
  )
}

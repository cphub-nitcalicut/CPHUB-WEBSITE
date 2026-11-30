import Image from 'next/image'
import type { LeaderboardEntry } from '@/types/events'

interface EventLeaderboardProps {
  entries: LeaderboardEntry[]
  currentUserId: string
}

function getRankBadgeClass(rank: number): string {
  if (rank === 1) return 'border-amber-400/40 bg-amber-400/15 text-amber-300'
  if (rank === 2) return 'border-slate-300/40 bg-slate-300/15 text-slate-200'
  if (rank === 3) return 'border-orange-400/40 bg-orange-400/15 text-orange-300'
  return 'border-slate-700 bg-slate-800/80 text-slate-300'
}

/**
 * Displays the materialized leaderboard for an event to all authenticated viewers.
 */
export function EventLeaderboard({ entries, currentUserId }: EventLeaderboardProps) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-white">Leaderboard</h2>
          <p className="text-xs text-slate-400">
            Standings across scored contests for registered participants.
          </p>
        </div>

        <span className="text-xs font-medium text-slate-400">
          {entries.length} {entries.length === 1 ? 'participant' : 'participants'}
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">
          No leaderboard standings yet. Standings appear once participants register and contest
          ranklists are uploaded.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-medium uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-3">Rank</th>
                <th className="px-3 py-3">Participant</th>
                <th className="px-3 py-3">CF Handle</th>
                <th className="px-3 py-3 text-right">Contests</th>
                <th className="py-3 pl-3 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {entries.map((entry) => {
                const isSelf = entry.userId === currentUserId
                const displayName = entry.name ?? entry.cfHandle ?? 'Participant'

                return (
                  <tr
                    key={entry.userId}
                    className={isSelf ? 'bg-indigo-500/10' : 'hover:bg-slate-800/30'}
                  >
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-flex min-w-8 items-center justify-center rounded-lg border px-2 py-0.5 font-mono text-xs font-semibold ${getRankBadgeClass(entry.rank)}`}
                      >
                        #{entry.rank}
                      </span>
                    </td>

                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        {entry.avatarUrl ? (
                          <Image
                            src={entry.avatarUrl}
                            alt={displayName}
                            width={32}
                            height={32}
                            className="h-8 w-8 rounded-full border border-slate-700 object-cover"
                          />
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-xs font-bold text-slate-300">
                            {displayName.charAt(0).toUpperCase()}
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-medium text-white">{displayName}</span>
                            {isSelf ? (
                              <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                                You
                              </span>
                            ) : null}
                          </div>
                          {entry.batchCode || entry.branch ? (
                            <p className="font-mono text-[11px] uppercase text-slate-400">
                              {[entry.batchCode, entry.branch].filter(Boolean).join(' · ')}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3 font-mono text-xs">
                      {entry.cfHandle ? (
                        <a
                          href={`https://codeforces.com/profile/${encodeURIComponent(entry.cfHandle)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-400 hover:underline"
                        >
                          {entry.cfHandle}
                        </a>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>

                    <td className="px-3 py-3 text-right font-mono text-xs text-slate-300">
                      {entry.contestsPlayed}
                    </td>

                    <td className="py-3 pl-3 text-right font-mono text-sm font-bold text-emerald-300">
                      {entry.totalPoints}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

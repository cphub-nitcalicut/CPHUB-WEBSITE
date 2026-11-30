'use client'

import Image from 'next/image'
import { useMemo, useState } from 'react'
import type { LeaderboardEntry } from '@/types/events'

type MemberFilterMode = 'split' | 'non_members' | 'members_only' | 'all'

interface RankedRow extends LeaderboardEntry {
  displayRank: number
}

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
 * Computes tie-aware competition ranks (1, 2, 2, 4) for a sorted slice of entries.
 */
function assignDisplayRanks(entries: LeaderboardEntry[]): RankedRow[] {
  const sorted = [...entries].sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints
    return (a.name ?? a.cfHandle ?? '').localeCompare(b.name ?? b.cfHandle ?? '')
  })

  let currentRank = 0
  let previousPoints: number | null = null

  return sorted.map((entry, index) => {
    if (previousPoints === null || entry.totalPoints !== previousPoints) {
      currentRank = index + 1
      previousPoints = entry.totalPoints
    }
    return {
      ...entry,
      displayRank: currentRank,
    }
  })
}

function LeaderboardTable({
  title,
  subtitle,
  rows,
  currentUserId,
  emptyMessage,
}: {
  title: string
  subtitle?: string
  rows: RankedRow[]
  currentUserId: string
  emptyMessage: string
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          {subtitle ? <p className="text-xs text-slate-400">{subtitle}</p> : null}
        </div>
        <span className="text-xs font-medium text-slate-400">
          {rows.length} {rows.length === 1 ? 'participant' : 'participants'}
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">{emptyMessage}</p>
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
              {rows.map((entry) => {
                const isSelf = entry.userId === currentUserId
                const displayName = entry.name ?? entry.cfHandle ?? 'Participant'

                return (
                  <tr
                    key={entry.userId}
                    className={isSelf ? 'bg-indigo-500/10' : 'hover:bg-slate-800/30'}
                  >
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-flex min-w-8 items-center justify-center rounded-lg border px-2 py-0.5 font-mono text-xs font-semibold ${getRankBadgeClass(entry.displayRank)}`}
                      >
                        #{entry.displayRank}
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
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate font-medium text-white">{displayName}</span>
                            {isSelf ? (
                              <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                                You
                              </span>
                            ) : null}
                            {entry.isMember ? (
                              <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                                Member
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
    </div>
  )
}

/**
 * Displays the event leaderboard with Batch, Branch, and CP-HUB Member filters/split.
 */
export function EventLeaderboard({ entries, currentUserId }: EventLeaderboardProps) {
  const [batchFilter, setBatchFilter] = useState('all')
  const [branchFilter, setBranchFilter] = useState('all')
  const [memberMode, setMemberMode] = useState<MemberFilterMode>('split')

  const availableBatches = useMemo(() => {
    const set = new Set<string>()
    for (const entry of entries) {
      if (entry.batchCode) set.add(entry.batchCode.toLowerCase())
    }
    return Array.from(set).sort()
  }, [entries])

  const availableBranches = useMemo(() => {
    const set = new Set<string>()
    for (const entry of entries) {
      if (entry.branch) set.add(entry.branch.toLowerCase())
    }
    return Array.from(set).sort()
  }, [entries])

  const filteredEntries = useMemo(
    () =>
      entries.filter((entry) => {
        if (batchFilter !== 'all' && entry.batchCode?.toLowerCase() !== batchFilter) {
          return false
        }
        if (branchFilter !== 'all' && entry.branch?.toLowerCase() !== branchFilter) {
          return false
        }
        return true
      }),
    [entries, batchFilter, branchFilter]
  )

  const participantRows = useMemo(
    () => assignDisplayRanks(filteredEntries.filter((entry) => !entry.isMember)),
    [filteredEntries]
  )

  const memberRows = useMemo(
    () => assignDisplayRanks(filteredEntries.filter((entry) => entry.isMember)),
    [filteredEntries]
  )

  const combinedRows = useMemo(() => assignDisplayRanks(filteredEntries), [filteredEntries])

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Leaderboard Filters</h2>
            <p className="text-xs text-slate-400">
              Filter by batch, branch, or switch between separate and combined CP-HUB member
              standings.
            </p>
          </div>

          {batchFilter !== 'all' || branchFilter !== 'all' || memberMode !== 'split' ? (
            <button
              type="button"
              onClick={() => {
                setBatchFilter('all')
                setBranchFilter('all')
                setMemberMode('split')
              }}
              className="cursor-pointer rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              Reset filters
            </button>
          ) : null}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="lb-batch" className="block text-[11px] font-medium text-slate-400">
              Batch
            </label>
            <select
              id="lb-batch"
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs uppercase text-slate-200 focus:border-indigo-400 focus:outline-none"
            >
              <option value="all">ALL BATCHES</option>
              {availableBatches.map((batch) => (
                <option key={batch} value={batch}>
                  {batch.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="lb-branch" className="block text-[11px] font-medium text-slate-400">
              Branch
            </label>
            <select
              id="lb-branch"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs uppercase text-slate-200 focus:border-indigo-400 focus:outline-none"
            >
              <option value="all">ALL BRANCHES</option>
              {availableBranches.map((branch) => (
                <option key={branch} value={branch}>
                  {branch.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="lb-member" className="block text-[11px] font-medium text-slate-400">
              CP-HUB Member
            </label>
            <select
              id="lb-member"
              value={memberMode}
              onChange={(e) => setMemberMode(e.target.value as MemberFilterMode)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-indigo-400 focus:outline-none"
            >
              <option value="split">Separate Ranklists (Default)</option>
              <option value="non_members">Participants Only (Non-Members)</option>
              <option value="members_only">CP-HUB Members Only</option>
              <option value="all">Combined Ranklist</option>
            </select>
          </div>
        </div>
      </div>

      {memberMode === 'split' ? (
        <div className="space-y-6">
          <LeaderboardTable
            title="Participants Leaderboard"
            subtitle="Registered students outside CP-HUB membership."
            rows={participantRows}
            currentUserId={currentUserId}
            emptyMessage="No non-member participants match the selected filters."
          />

          <LeaderboardTable
            title="CP-HUB Members Leaderboard"
            subtitle="Separate standings for CP-HUB members."
            rows={memberRows}
            currentUserId={currentUserId}
            emptyMessage="No CP-HUB members match the selected filters."
          />
        </div>
      ) : memberMode === 'non_members' ? (
        <LeaderboardTable
          title="Participants Leaderboard"
          rows={participantRows}
          currentUserId={currentUserId}
          emptyMessage="No non-member participants match the selected filters."
        />
      ) : memberMode === 'members_only' ? (
        <LeaderboardTable
          title="CP-HUB Members Leaderboard"
          subtitle="Standings for CP-HUB members."
          rows={memberRows}
          currentUserId={currentUserId}
          emptyMessage="No CP-HUB members match the selected filters."
        />
      ) : (
        <LeaderboardTable
          title="Combined Leaderboard"
          subtitle="All registered participants and CP-HUB members."
          rows={combinedRows}
          currentUserId={currentUserId}
          emptyMessage="No participants match the selected filters."
        />
      )}
    </section>
  )
}

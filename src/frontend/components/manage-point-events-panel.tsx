'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { formatContestDateTime } from '@/frontend/lib/format'
import type {
  AdminContestRecord,
  EventSummary,
  PointEventRecord,
  PointEventSort,
  RegisteredParticipant,
} from '@/types/events'

interface ManagePointEventsPanelProps {
  events: EventSummary[]
  contests: AdminContestRecord[]
  pointEvents: PointEventRecord[]
  participantsByEvent: Record<string, RegisteredParticipant[]>
}

/**
 * Lead-only panel to filter, sort, manually award, void/restore, and delete point_events.
 */
export function ManagePointEventsPanel({
  events,
  contests,
  pointEvents,
  participantsByEvent,
}: ManagePointEventsPanelProps) {
  const router = useRouter()

  // Manual award form state
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id ?? '')
  const [selectedContestId, setSelectedContestId] = useState('')
  const [selectedUserId, setSelectedUserId] = useState(() => {
    const firstEventId = events[0]?.id ?? ''
    return participantsByEvent[firstEventId]?.[0]?.userId ?? ''
  })
  const [pointsInput, setPointsInput] = useState('')
  const [remarkInput, setRemarkInput] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [formSuccess, setFormSuccess] = useState<string | null>(null)

  // List filter & sort state
  const [filterEventId, setFilterEventId] = useState('all')
  const [filterContestId, setFilterContestId] = useState('all')
  const [sortBy, setSortBy] = useState<PointEventSort>('newest')
  const [searchQuery, setSearchQuery] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const formContests = useMemo(
    () => contests.filter((contest) => contest.event_id === selectedEventId),
    [contests, selectedEventId]
  )

  const formParticipants = useMemo(
    () => participantsByEvent[selectedEventId] ?? [],
    [participantsByEvent, selectedEventId]
  )

  const filterContests = useMemo(
    () =>
      filterEventId === 'all'
        ? contests
        : contests.filter((contest) => contest.event_id === filterEventId),
    [contests, filterEventId]
  )

  const filteredAndSorted = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    const filtered = pointEvents.filter((row) => {
      if (filterEventId !== 'all' && row.eventId !== filterEventId) {
        return false
      }
      if (filterContestId === 'none' && row.contestId !== null) {
        return false
      }
      if (
        filterContestId !== 'all' &&
        filterContestId !== 'none' &&
        row.contestId !== filterContestId
      ) {
        return false
      }
      if (query) {
        const haystack = [row.userName, row.cfHandle, row.remark, row.eventTitle, row.contestTitle]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(query)) {
          return false
        }
      }
      return true
    })

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        case 'points_desc':
          return b.points - a.points
        case 'points_asc':
          return a.points - b.points
        case 'contest': {
          const eventCmp = a.eventTitle.localeCompare(b.eventTitle)
          if (eventCmp !== 0) return eventCmp
          const contestCmp = (a.contestTitle ?? '').localeCompare(b.contestTitle ?? '')
          if (contestCmp !== 0) return contestCmp
          return (a.rank ?? 999999) - (b.rank ?? 999999)
        }
        case 'newest':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      }
    })
  }, [pointEvents, filterEventId, filterContestId, sortBy, searchQuery])

  const handleEventSelectChange = (nextEventId: string) => {
    setSelectedEventId(nextEventId)
    setSelectedContestId('')
    setSelectedUserId(participantsByEvent[nextEventId]?.[0]?.userId ?? '')
    setFormError(null)
    setFormSuccess(null)
  }

  const handleAddManualPoints = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitting(true)
    setFormError(null)
    setFormSuccess(null)

    try {
      const response = await fetch('/api/point-events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: selectedEventId,
          contestId: selectedContestId || null,
          userId: selectedUserId,
          points: Number(pointsInput),
          remark: remarkInput,
        }),
      })

      const data = (await response.json()) as { error?: string }
      if (!response.ok) {
        setFormError(data.error ?? 'Failed to add point event.')
        return
      }

      setPointsInput('')
      setRemarkInput('')
      setFormSuccess('Point event saved and leaderboard recomputed.')
      router.refresh()
    } catch {
      setFormError('Network error while adding point event.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleToggleVoid = async (row: PointEventRecord) => {
    setBusyId(row.id)
    setActionError(null)

    try {
      const response = await fetch(`/api/point-events/${encodeURIComponent(row.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVoided: !row.isVoided }),
      })

      const data = (await response.json()) as { error?: string }
      if (!response.ok) {
        setActionError(data.error ?? 'Failed to update point event.')
        return
      }

      router.refresh()
    } catch {
      setActionError('Network error while updating point event.')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (rowId: string) => {
    setBusyId(rowId)
    setActionError(null)

    try {
      const response = await fetch(`/api/point-events/${encodeURIComponent(rowId)}`, {
        method: 'DELETE',
      })

      const data = (await response.json()) as { error?: string }
      if (!response.ok) {
        setActionError(data.error ?? 'Failed to delete point event.')
        return
      }

      setConfirmDeleteId(null)
      router.refresh()
    } catch {
      setActionError('Network error while deleting point event.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="space-y-5 rounded-2xl border border-amber-500/25 bg-slate-900/80 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Manage Point Events</h2>
          <p className="text-xs text-slate-400">
            Lead-only ledger: filter by event/contest, add manual bonuses (e.g. hosting), or
            void/delete entries.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsAddOpen((prev) => !prev)
            setFormError(null)
            setFormSuccess(null)
          }}
          className="cursor-pointer rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
        >
          {isAddOpen ? 'Close Form' : '+ Add Manual Points'}
        </button>
      </div>

      {isAddOpen ? (
        <form
          onSubmit={handleAddManualPoints}
          className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/70 p-4"
        >
          {formError ? (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              {formError}
            </div>
          ) : null}

          {formSuccess ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
              {formSuccess}
            </div>
          ) : null}

          {events.length === 0 ? (
            <p className="text-sm text-slate-400">Create an event first before awarding points.</p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pe-event" className="block text-xs font-medium text-slate-300">
                    Event *
                  </label>
                  <select
                    id="pe-event"
                    required
                    value={selectedEventId}
                    onChange={(e) => handleEventSelectChange(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
                  >
                    {events.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="pe-contest" className="block text-xs font-medium text-slate-300">
                    Contest (Optional)
                  </label>
                  <select
                    id="pe-contest"
                    value={selectedContestId}
                    onChange={(e) => setSelectedContestId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
                  >
                    <option value="">None (Event-wide bonus / adjustment)</option>
                    {formContests.map((contest) => (
                      <option key={contest.id} value={contest.id}>
                        {contest.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="pe-user" className="block text-xs font-medium text-slate-300">
                    Registered Participant *
                  </label>
                  <select
                    id="pe-user"
                    required
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    disabled={formParticipants.length === 0}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none disabled:opacity-60"
                  >
                    {formParticipants.length === 0 ? (
                      <option value="">No registered participants</option>
                    ) : (
                      formParticipants.map((participant) => (
                        <option key={participant.userId} value={participant.userId}>
                          {participant.name ?? 'User'} (
                          {participant.cfHandle ?? 'no handle'})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label htmlFor="pe-points" className="block text-xs font-medium text-slate-300">
                    Points (can be negative) *
                  </label>
                  <input
                    id="pe-points"
                    type="number"
                    step="any"
                    required
                    placeholder="e.g. 20 or -10"
                    value={pointsInput}
                    onChange={(e) => setPointsInput(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="pe-remark" className="block text-xs font-medium text-slate-300">
                    Remark (Optional)
                  </label>
                  <input
                    id="pe-remark"
                    type="text"
                    maxLength={240}
                    placeholder="e.g. Hosted Round 2"
                    value={remarkInput}
                    onChange={(e) => setRemarkInput(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting || formParticipants.length === 0}
                  className="cursor-pointer rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? 'Saving...' : 'Award / Save Points'}
                </button>
              </div>
            </>
          )}
        </form>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select
          aria-label="Filter by event"
          value={filterEventId}
          onChange={(e) => {
            setFilterEventId(e.target.value)
            setFilterContestId('all')
          }}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-indigo-400 focus:outline-none"
        >
          <option value="all">All Events</option>
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.title}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by contest"
          value={filterContestId}
          onChange={(e) => setFilterContestId(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-indigo-400 focus:outline-none"
        >
          <option value="all">All Contests & Manual</option>
          <option value="none">Manual / Event-wide Only</option>
          {filterContests.map((contest) => (
            <option key={contest.id} value={contest.id}>
              {contest.title}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort point events"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as PointEventSort)}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-indigo-400 focus:outline-none"
        >
          <option value="newest">Sort: Newest first</option>
          <option value="oldest">Sort: Oldest first</option>
          <option value="points_desc">Sort: Highest points</option>
          <option value="points_asc">Sort: Lowest points</option>
          <option value="contest">Sort: Event & Contest</option>
        </select>

        <input
          type="search"
          placeholder="Search handle, name, remark..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
        />
      </div>

      {actionError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {actionError}
        </div>
      ) : null}

      {filteredAndSorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center text-sm text-slate-400">
          No matching point events found.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-3">Participant</th>
                <th className="px-3 py-2.5">Event / Contest</th>
                <th className="px-3 py-2.5">Remark / Rank</th>
                <th className="px-3 py-2.5 text-right">Points</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="py-2.5 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredAndSorted.map((row) => {
                const isBusy = busyId === row.id
                const isConfirmingDelete = confirmDeleteId === row.id

                return (
                  <tr
                    key={row.id}
                    className={row.isVoided ? 'bg-slate-950/50 opacity-60' : 'hover:bg-slate-800/25'}
                  >
                    <td className="py-3 pr-3">
                      <p className="font-medium text-white">{row.userName ?? 'Participant'}</p>
                      <p className="font-mono text-[11px] text-indigo-300">
                        {row.cfHandle ?? '—'}
                      </p>
                    </td>

                    <td className="px-3 py-3">
                      <p className="font-medium text-slate-200">{row.eventTitle}</p>
                      <p className="text-[11px] text-slate-400">
                        {row.contestTitle ?? 'Manual / Event-wide'}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {formatContestDateTime(row.createdAt)}
                      </p>
                    </td>

                    <td className="px-3 py-3 text-slate-300">
                      {row.remark ? <p>{row.remark}</p> : null}
                      {row.rank !== null ? (
                        <span className="font-mono text-[11px] text-slate-400">
                          Rank #{row.rank}
                        </span>
                      ) : !row.remark ? (
                        <span className="text-slate-500">—</span>
                      ) : null}
                    </td>

                    <td className="px-3 py-3 text-right font-mono text-sm font-bold">
                      <span className={row.points >= 0 ? 'text-emerald-300' : 'text-red-300'}>
                        {row.points > 0 ? `+${row.points}` : row.points}
                      </span>
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          row.isVoided
                            ? 'border-red-500/30 bg-red-500/10 text-red-300'
                            : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        }`}
                      >
                        {row.isVoided ? 'Voided' : 'Active'}
                      </span>
                    </td>

                    <td className="py-3 pl-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleVoid(row)}
                          className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
                        >
                          {row.isVoided ? 'Restore' : 'Void'}
                        </button>

                        {isConfirmingDelete ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDelete(row.id)}
                              className="cursor-pointer rounded-lg bg-red-500 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-red-400 disabled:opacity-50"
                            >
                              {isBusy ? '...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="cursor-pointer rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-400 hover:text-white"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(row.id)}
                            className="cursor-pointer rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        )}
                      </div>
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

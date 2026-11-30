'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface RecomputeLeaderboardButtonProps {
  slug: string
}

/**
 * Staff button to manually recompute an event's materialized leaderboard.
 */
export function RecomputeLeaderboardButton({ slug }: RecomputeLeaderboardButtonProps) {
  const router = useRouter()
  const [isRecomputing, setIsRecomputing] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleRecompute = async () => {
    setIsRecomputing(true)
    setStatusMessage(null)
    setError(null)

    try {
      const response = await fetch(`/api/events/${encodeURIComponent(slug)}/recompute`, {
        method: 'POST',
      })
      const data = (await response.json()) as { ok?: boolean; count?: number; error?: string }

      if (!response.ok) {
        setError(data.error ?? 'Failed to recompute leaderboard.')
        return
      }

      const count = data.count ?? 0
      setStatusMessage(`Updated (${count} ranked)`)
      router.refresh()
    } catch {
      setError('Network error while recomputing.')
    } finally {
      setIsRecomputing(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleRecompute}
        disabled={isRecomputing}
        className="cursor-pointer rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isRecomputing ? 'Recomputing...' : 'Recompute Leaderboard'}
      </button>

      {statusMessage ? (
        <span className="text-[11px] font-medium text-emerald-300">{statusMessage}</span>
      ) : null}
      {error ? (
        <span role="alert" className="text-[11px] text-red-300">
          {error}
        </span>
      ) : null}
    </div>
  )
}

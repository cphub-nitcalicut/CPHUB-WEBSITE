'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { ContestStatus } from '@/types/events'

interface ContestStatusControlProps {
  contestId: string
  status: ContestStatus
}

/**
 * Allows members and leads to change a contest status between upcoming, past, and cancelled.
 */
export function ContestStatusControl({ contestId, status }: ContestStatusControlProps) {
  const router = useRouter()
  const [isUpdating, setIsUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleChange = async (nextStatus: ContestStatus) => {
    setIsUpdating(true)
    setError(null)

    try {
      const response = await fetch(`/api/contests/${encodeURIComponent(contestId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })
      const data = (await response.json()) as { error?: string }

      if (!response.ok) {
        setError(data.error ?? 'Failed to update status.')
        return
      }

      router.refresh()
    } catch {
      setError('Network error.')
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div className="space-y-1">
      <select
        aria-label="Contest status"
        value={status}
        disabled={isUpdating}
        onChange={(e) => handleChange(e.target.value as ContestStatus)}
        className="cursor-pointer rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 focus:border-indigo-400 focus:outline-none disabled:opacity-60"
      >
        <option value="upcoming">Upcoming</option>
        <option value="past">Past</option>
        <option value="cancelled">Cancelled</option>
      </select>

      {error ? (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  )
}

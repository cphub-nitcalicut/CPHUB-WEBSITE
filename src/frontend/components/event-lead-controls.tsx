'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface EventLeadControlsProps {
  slug: string
  isRegistrationOpen: boolean
  isCurrentSeason: boolean
}

/**
 * Lead-only buttons to close/reopen registrations and set the active current season.
 */
export function EventLeadControls({
  slug,
  isRegistrationOpen,
  isCurrentSeason,
}: EventLeadControlsProps) {
  const router = useRouter()
  const [busyAction, setBusyAction] = useState<'reg' | 'season' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const sendPatch = async (
    action: 'reg' | 'season',
    payload: { isRegistrationOpen?: boolean; isCurrentSeason?: boolean }
  ) => {
    setBusyAction(action)
    setError(null)

    try {
      const response = await fetch(`/api/events/${encodeURIComponent(slug)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = (await response.json()) as { error?: string }

      if (!response.ok) {
        setError(data.error ?? 'Failed to update event.')
        return
      }

      router.refresh()
    } catch {
      setError('Network error while updating event.')
    } finally {
      setBusyAction(null)
    }
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => sendPatch('season', { isCurrentSeason: !isCurrentSeason })}
          disabled={busyAction !== null}
          className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
            isCurrentSeason
              ? 'border-sky-500/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
              : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          {busyAction === 'season'
            ? 'Updating...'
            : isCurrentSeason
              ? 'Unset Current Season'
              : 'Set Current Season'}
        </button>

        <button
          type="button"
          onClick={() => sendPatch('reg', { isRegistrationOpen: !isRegistrationOpen })}
          disabled={busyAction !== null}
          className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
            isRegistrationOpen
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
          }`}
        >
          {busyAction === 'reg'
            ? 'Updating...'
            : isRegistrationOpen
              ? 'Close Registrations'
              : 'Reopen Registrations'}
        </button>
      </div>

      {error ? (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  )
}

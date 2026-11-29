'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface EventLeadControlsProps {
  slug: string
  isRegistrationOpen: boolean
}

/**
 * Lead-only button to close or reopen registrations for an event.
 */
export function EventLeadControls({ slug, isRegistrationOpen }: EventLeadControlsProps) {
  const router = useRouter()
  const [isUpdating, setIsUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleToggle = async () => {
    setIsUpdating(true)
    setError(null)

    try {
      const response = await fetch(`/api/events/${encodeURIComponent(slug)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isRegistrationOpen: !isRegistrationOpen }),
      })

      const data = (await response.json()) as { error?: string }

      if (!response.ok) {
        setError(data.error ?? 'Failed to update registration status.')
        return
      }

      router.refresh()
    } catch {
      setError('Network error while updating event.')
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleToggle}
        disabled={isUpdating}
        className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
          isRegistrationOpen
            ? 'border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
            : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
        }`}
      >
        {isUpdating
          ? 'Updating...'
          : isRegistrationOpen
            ? 'Close Registrations'
            : 'Reopen Registrations'}
      </button>

      {error ? (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  )
}

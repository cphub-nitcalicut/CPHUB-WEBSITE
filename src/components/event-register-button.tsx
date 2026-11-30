'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface EventRegisterButtonProps {
  slug: string
}

/**
 * Registers the current user for an event and refreshes the page to unlock invite links.
 */
export function EventRegisterButton({ slug }: EventRegisterButtonProps) {
  const router = useRouter()
  const [isRegistering, setIsRegistering] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleRegister = async () => {
    setIsRegistering(true)
    setError(null)

    try {
      const response = await fetch(`/api/events/${encodeURIComponent(slug)}/register`, {
        method: 'POST',
      })
      const data = (await response.json()) as { error?: string }

      if (!response.ok) {
        setError(data.error ?? 'Could not complete registration.')
        return
      }

      router.refresh()
    } catch {
      setError('Network error while registering. Please try again.')
    } finally {
      setIsRegistering(false)
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleRegister}
        disabled={isRegistering}
        className="cursor-pointer rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isRegistering ? 'Registering...' : 'Register for Event'}
      </button>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}

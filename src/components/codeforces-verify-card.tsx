'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export interface PendingVerificationState {
  handle: string
  token: string
  expiresAt: string
}

interface CodeforcesVerifyCardProps {
  displayName: string
  userEmail: string
  initialPending: PendingVerificationState | null
  setupError?: string | null
}

/**
 * Interactive two-step onboarding card for linking and verifying a Codeforces handle.
 */
export function CodeforcesVerifyCard({
  displayName,
  userEmail,
  initialPending,
  setupError,
}: CodeforcesVerifyCardProps) {
  const router = useRouter()
  const [handleInput, setHandleInput] = useState(initialPending?.handle ?? '')
  const [pending, setPending] = useState<PendingVerificationState | null>(initialPending)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(setupError ?? null)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)

  useEffect(() => {
    if (!pending) {
      return
    }

    const updateRemaining = () => {
      const remaining = Math.max(
        0,
        Math.floor((new Date(pending.expiresAt).getTime() - Date.now()) / 1000)
      )
      setSecondsLeft(remaining)
    }

    const initialTimer = window.setTimeout(updateRemaining, 0)
    const interval = window.setInterval(updateRemaining, 1000)

    return () => {
      window.clearTimeout(initialTimer)
      window.clearInterval(interval)
    }
  }, [pending])

  const handleStart = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/codeforces/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handle: handleInput.trim() }),
      })

      const data = (await response.json()) as Partial<PendingVerificationState> & { error?: string }

      if (!response.ok || !data.handle || !data.token || !data.expiresAt) {
        setError(data.error ?? 'Failed to start Codeforces verification.')
        return
      }

      setPending({
        handle: data.handle,
        token: data.token,
        expiresAt: data.expiresAt,
      })
      setHandleInput(data.handle)
    } catch {
      setError('Network error while contacting the server. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleVerify = async () => {
    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/codeforces/verify', {
        method: 'POST',
      })
      const data = (await response.json()) as { handle?: string; error?: string }

      if (!response.ok) {
        setError(data.error ?? 'Could not verify your Codeforces handle.')
        return
      }

      router.push('/dashboard')
      router.refresh()
    } catch {
      setError('Network error while verifying your handle. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReset = async () => {
    setIsSubmitting(true)
    setError(null)

    try {
      await fetch('/api/codeforces/start', { method: 'DELETE' })
      setPending(null)
      setSecondsLeft(null)
      setCopied(false)
    } catch {
      setError('Could not reset pending verification.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCopyToken = async () => {
    if (!pending) return
    try {
      await navigator.clipboard.writeText(pending.token)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const activeSecondsLeft = pending ? secondsLeft : null
  const formattedCountdown =
    activeSecondsLeft !== null
      ? `${Math.floor(activeSecondsLeft / 60)}:${String(activeSecondsLeft % 60).padStart(2, '0')}`
      : null

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl backdrop-blur">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
              Step 2 of 2 · Codeforces Verification
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Link your Codeforces handle
            </h1>
            <p className="text-sm text-slate-400">
              Signed in as <span className="font-medium text-slate-200">{displayName}</span> (
              {userEmail})
            </p>
          </div>

          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-700"
            >
              Sign out
            </button>
          </form>
        </div>

        {error ? (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            {error}
          </div>
        ) : null}

        {!pending ? (
          <form onSubmit={handleStart} className="space-y-4">
            <div>
              <label htmlFor="cf-handle" className="block text-sm font-medium text-slate-200">
                Codeforces Handle
              </label>
              <input
                id="cf-handle"
                name="handle"
                type="text"
                required
                autoComplete="off"
                placeholder="e.g. tourist"
                value={handleInput}
                onChange={(e) => setHandleInput(e.target.value)}
                disabled={isSubmitting || Boolean(setupError)}
                className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30 disabled:opacity-60"
              />
              <p className="mt-2 text-xs text-slate-400">
                We will generate a one-time token for you to place temporarily in your Codeforces
                profile.
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || Boolean(setupError) || !handleInput.trim()}
              className="w-full cursor-pointer rounded-xl bg-indigo-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Checking Codeforces handle...' : 'Generate Verification Token'}
            </button>
          </form>
        ) : (
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>
                  Target handle:{' '}
                  <strong className="font-semibold text-white">{pending.handle}</strong>
                </span>
                {formattedCountdown !== null ? (
                  <span
                    className={
                      activeSecondsLeft === 0
                        ? 'font-medium text-red-400'
                        : 'font-mono text-slate-300'
                    }
                  >
                    {activeSecondsLeft === 0 ? 'Expired' : `Expires in ${formattedCountdown}`}
                  </span>
                ) : null}
              </div>

              <ol className="list-decimal space-y-2 pl-4 text-sm text-slate-300">
                <li>
                  Open{' '}
                  <a
                    href="https://codeforces.com/settings/social"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-indigo-400 underline underline-offset-2 hover:text-indigo-300"
                  >
                    Codeforces Social Settings
                  </a>
                  .
                </li>
                <li>
                  Set <strong className="text-white">First name (in English)</strong> to this exact
                  token and save:
                </li>
              </ol>

              <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5">
                <code className="font-mono text-sm font-semibold text-emerald-300">
                  {pending.token}
                </code>
                <button
                  type="button"
                  onClick={handleCopyToken}
                  className="cursor-pointer rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>

              <p className="text-xs text-slate-400">
                You can change your First Name back immediately after verification succeeds.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleVerify}
                disabled={isSubmitting || activeSecondsLeft === 0}
                className="flex-1 cursor-pointer rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Verifying with Codeforces...' : 'Verify Handle'}
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={isSubmitting}
                className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-60"
              >
                Change handle
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}

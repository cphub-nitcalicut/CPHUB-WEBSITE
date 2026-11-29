'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { ContestStatus } from '@/lib/events'

interface EventOption {
  id: string
  title: string
  slug: string
}

interface CreateContestPanelProps {
  events: EventOption[]
}

/**
 * Form allowing members and leads to create a contest inside an event with date & time selection.
 */
export function CreateContestPanel({ events }: CreateContestPanelProps) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(true)
  const [eventId, setEventId] = useState(events[0]?.id ?? '')
  const [title, setTitle] = useState('')
  const [contestUrl, setContestUrl] = useState('')
  const [description, setDescription] = useState('')
  const [startDate, setStartDate] = useState('')
  const [startTime, setStartTime] = useState('20:00')
  const [status, setStatus] = useState<ContestStatus>('upcoming')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitting(true)
    setError(null)
    setSuccess(null)

    if (!startDate || !startTime) {
      setError('Select both a start date and a start time.')
      setIsSubmitting(false)
      return
    }

    const localDateTime = new Date(`${startDate}T${startTime}`)
    if (Number.isNaN(localDateTime.getTime())) {
      setError('Selected date or time is invalid.')
      setIsSubmitting(false)
      return
    }

    try {
      const response = await fetch('/api/contests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId,
          title,
          contestUrl,
          description,
          startsAt: localDateTime.toISOString(),
          status,
        }),
      })

      const data = (await response.json()) as { error?: string }

      if (!response.ok) {
        setError(data.error ?? 'Could not create contest.')
        return
      }

      setTitle('')
      setContestUrl('')
      setDescription('')
      setStartDate('')
      setStartTime('20:00')
      setStatus('upcoming')
      setSuccess('Contest created successfully.')
      router.refresh()
    } catch {
      setError('Network error while creating contest.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="rounded-2xl border border-indigo-500/25 bg-slate-900/80 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white">Create Contest</h2>
          <p className="text-xs text-slate-400">
            Schedule an upcoming or past contest inside any CP-HUB event.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsOpen((prev) => !prev)
            setError(null)
            setSuccess(null)
          }}
          className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
        >
          {isOpen ? 'Collapse' : '+ New Contest'}
        </button>
      </div>

      {isOpen ? (
        events.length === 0 ? (
          <p className="mt-4 border-t border-slate-800 pt-4 text-sm text-slate-400">
            Create an event first before adding contests.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4 border-t border-slate-800 pt-5">
            {error ? (
              <div
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
              >
                {error}
              </div>
            ) : null}

            {success ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                {success}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="contest-event" className="block text-xs font-medium text-slate-300">
                  Event *
                </label>
                <select
                  id="contest-event"
                  required
                  value={eventId}
                  onChange={(e) => setEventId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-400 focus:outline-none"
                >
                  {events.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="contest-status" className="block text-xs font-medium text-slate-300">
                  Status *
                </label>
                <select
                  id="contest-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ContestStatus)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-400 focus:outline-none"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="past">Past</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="contest-title" className="block text-xs font-medium text-slate-300">
                  Contest Title *
                </label>
                <input
                  id="contest-title"
                  type="text"
                  required
                  placeholder="Codyssey S2 · Round 1"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="contest-url" className="block text-xs font-medium text-slate-300">
                  Contest URL
                </label>
                <input
                  id="contest-url"
                  type="url"
                  placeholder="https://codeforces.com/group/.../contest/..."
                  value={contestUrl}
                  onChange={(e) => setContestUrl(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="contest-date" className="block text-xs font-medium text-slate-300">
                  Start Date *
                </label>
                <input
                  id="contest-date"
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white [color-scheme:dark] focus:border-indigo-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="contest-time" className="block text-xs font-medium text-slate-300">
                  Start Time (Local) *
                </label>
                <input
                  id="contest-time"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white [color-scheme:dark] focus:border-indigo-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="contest-description"
                className="block text-xs font-medium text-slate-300"
              >
                Description
              </label>
              <textarea
                id="contest-description"
                rows={2}
                placeholder="Div 3/4 style problems, 2 hours duration..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="cursor-pointer rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Creating...' : 'Create Contest'}
              </button>
            </div>
          </form>
        )
      ) : null}
    </section>
  )
}

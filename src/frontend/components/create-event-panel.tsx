'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { normalizeSlug } from '@/shared/slug'

/**
 * Collapsible form allowing club leads to create a new event from /admin.
 */
export function CreateEventPanel() {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [description, setDescription] = useState('')
  const [cfGroupUrl, setCfGroupUrl] = useState('')
  const [whatsappGroupUrl, setWhatsappGroupUrl] = useState('')
  const [isRegistrationOpen, setIsRegistrationOpen] = useState(true)
  const [isCurrentSeason, setIsCurrentSeason] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleTitleChange = (value: string) => {
    setTitle(value)
    if (!slugEdited) {
      setSlug(normalizeSlug(value))
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          slug,
          description,
          cfGroupUrl,
          whatsappGroupUrl,
          isRegistrationOpen,
          isCurrentSeason,
        }),
      })

      const data = (await response.json()) as { error?: string }

      if (!response.ok) {
        setError(data.error ?? 'Could not create event.')
        return
      }

      setTitle('')
      setSlug('')
      setSlugEdited(false)
      setDescription('')
      setCfGroupUrl('')
      setWhatsappGroupUrl('')
      setIsRegistrationOpen(true)
      setIsCurrentSeason(false)
      setIsOpen(false)
      router.refresh()
    } catch {
      setError('Network error while creating event.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="rounded-2xl border border-amber-500/25 bg-slate-900/80 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white">Lead Controls</h2>
          <p className="text-xs text-slate-400">
            Create new events and manage registration status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsOpen((prev) => !prev)
            setError(null)
          }}
          className="cursor-pointer rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400"
        >
          {isOpen ? 'Cancel' : '+ Create Event'}
        </button>
      </div>

      {isOpen ? (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4 border-t border-slate-800 pt-5">
          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              {error}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-title" className="block text-xs font-medium text-slate-300">
                Event Title *
              </label>
              <input
                id="event-title"
                type="text"
                required
                placeholder="Codyssey Season 2"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="event-slug" className="block text-xs font-medium text-slate-300">
                URL Slug *
              </label>
              <input
                id="event-slug"
                type="text"
                required
                placeholder="codyssey-season-2"
                value={slug}
                onChange={(e) => {
                  setSlugEdited(true)
                  setSlug(e.target.value)
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="event-description" className="block text-xs font-medium text-slate-300">
              Description
            </label>
            <textarea
              id="event-description"
              rows={3}
              placeholder="Seasonal competitive programming league for NITC students..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-cf-url" className="block text-xs font-medium text-slate-300">
                Codeforces Group URL
              </label>
              <input
                id="event-cf-url"
                type="url"
                placeholder="https://codeforces.com/group/..."
                value={cfGroupUrl}
                onChange={(e) => setCfGroupUrl(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="event-wa-url" className="block text-xs font-medium text-slate-300">
                WhatsApp Group URL
              </label>
              <input
                id="event-wa-url"
                type="url"
                placeholder="https://chat.whatsapp.com/..."
                value={whatsappGroupUrl}
                onChange={(e) => setWhatsappGroupUrl(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={isRegistrationOpen}
                onChange={(e) => setIsRegistrationOpen(e.target.checked)}
                className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-indigo-500 focus:ring-indigo-400"
              />
              <span>Open registrations immediately</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={isCurrentSeason}
                onChange={(e) => setIsCurrentSeason(e.target.checked)}
                className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-indigo-500 focus:ring-indigo-400"
              />
              <span>Set as current season (/codyssey &amp; /leaderboard)</span>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Creating...' : 'Create Event'}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  )
}

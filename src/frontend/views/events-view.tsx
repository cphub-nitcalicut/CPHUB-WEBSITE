import Link from 'next/link'
import { AppNav } from '@/frontend/components/app-nav'
import type { UserRole } from '@/types/auth'
import type { EventSummary } from '@/types/events'

interface EventsViewProps {
  role: UserRole
  events: EventSummary[]
}

function EventCard({ event }: { event: EventSummary }) {
  return (
    <Link
      href={`/events/${encodeURIComponent(event.slug)}`}
      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-6 transition hover:border-slate-700"
    >
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
              event.is_registration_open
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-700 bg-slate-800 text-slate-400'
            }`}
          >
            {event.is_registration_open ? 'Registrations Open' : 'Registrations Closed'}
          </span>

          {event.is_current_season ? (
            <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-300">
              Current Season
            </span>
          ) : null}

          {event.registrationStatus === 'registered' ? (
            <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
              Registered
            </span>
          ) : null}
        </div>

        <h3 className="text-lg font-bold text-white">{event.title}</h3>

        {event.description ? (
          <p className="line-clamp-2 text-sm text-slate-400">{event.description}</p>
        ) : (
          <p className="text-sm italic text-slate-500">No description provided.</p>
        )}
      </div>

      <span className="border-t border-slate-800/80 pt-4 text-sm font-medium text-indigo-400">
        View event →
      </span>
    </Link>
  )
}

/**
 * Frontend presentation for /events.
 */
export function EventsView({ role, events }: EventsViewProps) {
  const isStaff = role === 'member' || role === 'lead'
  const currentEvents = events.filter((event) => event.is_registration_open)
  const pastEvents = events.filter((event) => !event.is_registration_open)

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <AppNav activeTab="events" role={role} />

      <main className="mx-auto max-w-4xl space-y-10 px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-bold tracking-tight text-white">Events</h1>
            <p className="text-sm text-slate-400">
              Register for active CP-HUB events to unlock group links and contest schedules.
            </p>
          </div>

          {isStaff ? (
            <Link
              href="/admin"
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              Manage in Admin →
            </Link>
          ) : null}
        </div>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-white">Current Events</h2>
            <span className="text-xs font-medium text-slate-400">
              {currentEvents.length} {currentEvents.length === 1 ? 'event' : 'events'}
            </span>
          </div>

          {currentEvents.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {currentEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center text-sm text-slate-400">
              No events are currently open for registration.
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-white">Past Events</h2>
            <span className="text-xs font-medium text-slate-400">
              {pastEvents.length} {pastEvents.length === 1 ? 'event' : 'events'}
            </span>
          </div>

          {pastEvents.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {pastEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center text-sm text-slate-400">
              No past events yet.
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

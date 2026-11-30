import Link from 'next/link'
import { AppNav } from '@/frontend/components/app-nav'
import { EventLeaderboard } from '@/frontend/components/event-leaderboard'
import { EventRegisterButton } from '@/frontend/components/event-register-button'
import { formatContestDateTime } from '@/frontend/lib/format'
import type { UserRole } from '@/types/auth'
import type { ContestRecord, EventDetail } from '@/types/events'

interface EventDetailViewProps {
  role: UserRole
  currentUserId: string
  event: EventDetail
}

function ContestList({
  contests,
  emptyMessage,
}: {
  contests: ContestRecord[]
  emptyMessage: string
}) {
  if (contests.length === 0) {
    return <p className="mt-3 text-sm text-slate-400">{emptyMessage}</p>
  }

  return (
    <ul className="mt-4 space-y-3">
      {contests.map((contest) => (
        <li
          key={contest.id}
          className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">{contest.title}</h3>
            <span className="text-xs font-medium text-slate-400">
              {formatContestDateTime(contest.starts_at)}
            </span>
          </div>

          {contest.description ? (
            <p className="text-xs leading-relaxed text-slate-400">{contest.description}</p>
          ) : null}

          {contest.contest_url ? (
            <a
              href={contest.contest_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 underline underline-offset-4 hover:text-indigo-300"
            >
              Open Contest ↗
            </a>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

/**
 * Frontend presentation for /events/[slug].
 */
export function EventDetailView({ role, currentUserId, event }: EventDetailViewProps) {
  const isStaff = role === 'member' || role === 'lead'
  const isRegistered = event.registrationStatus === 'registered'
  const isBanned = event.registrationStatus === 'banned'

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <AppNav activeTab="events" role={role} />

      <main className="mx-auto max-w-4xl space-y-8 px-4 py-10">
        <div className="flex items-center justify-between gap-4">
          <Link href="/events" className="text-sm font-medium text-slate-400 hover:text-white">
            ← Back to Events
          </Link>

          {isStaff ? (
            <Link
              href="/admin"
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
            >
              Manage in Admin →
            </Link>
          ) : null}
        </div>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-xl">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-3 py-1 text-xs font-medium ${
                  event.is_registration_open
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-slate-700 bg-slate-800 text-slate-400'
                }`}
              >
                {event.is_registration_open ? 'Registrations Open' : 'Registrations Closed'}
              </span>

              {event.is_current_season ? (
                <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
                  Current Season
                </span>
              ) : null}

              {isRegistered ? (
                <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
                  Registered
                </span>
              ) : null}
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white">{event.title}</h1>

            {event.description ? (
              <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
                {event.description}
              </p>
            ) : null}
          </div>

          {!isRegistered ? (
            <div className="mt-8 border-t border-slate-800 pt-6">
              {isBanned ? (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
                >
                  Your registration for this event has been suspended.
                </div>
              ) : event.is_registration_open ? (
                <div className="space-y-3">
                  <p className="text-sm text-slate-400">
                    Register to unlock the Codeforces group link, WhatsApp group invite, and
                    contest schedule.
                  </p>
                  <EventRegisterButton slug={event.slug} />
                </div>
              ) : (
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-sm text-slate-400">
                  Registrations for this event are closed.
                </div>
              )}
            </div>
          ) : null}
        </section>

        {isRegistered ? (
          <>
            <section className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6">
              <h2 className="text-lg font-semibold text-white">Event Group Links</h2>
              <p className="mt-1 text-xs text-slate-400">
                Available to registered participants only.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Codeforces Group
                  </p>
                  {event.cf_group_url ? (
                    <a
                      href={event.cf_group_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-400 underline underline-offset-4 hover:text-indigo-300"
                    >
                      Open Codeforces Group ↗
                    </a>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">Not added yet.</p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    WhatsApp Group
                  </p>
                  {event.whatsapp_group_url ? (
                    <a
                      href={event.whatsapp_group_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 underline underline-offset-4 hover:text-emerald-300"
                    >
                      Join WhatsApp Group ↗
                    </a>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">Not added yet.</p>
                  )}
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
                <h2 className="text-lg font-semibold text-white">Upcoming Contests</h2>
                <ContestList
                  contests={event.upcomingContests}
                  emptyMessage="No upcoming contests scheduled yet."
                />
              </section>

              <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
                <h2 className="text-lg font-semibold text-white">Past Contests</h2>
                <ContestList
                  contests={event.pastContests}
                  emptyMessage="No past contests recorded yet."
                />
              </section>
            </div>
          </>
        ) : null}

        <EventLeaderboard entries={event.leaderboard} currentUserId={currentUserId} />
      </main>
    </div>
  )
}

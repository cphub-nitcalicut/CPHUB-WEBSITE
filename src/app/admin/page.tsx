import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AppNav } from '@/components/app-nav'
import { ContestStatusControl } from '@/components/contest-status-control'
import { CreateContestPanel } from '@/components/create-contest-panel'
import { CreateEventPanel } from '@/components/create-event-panel'
import { EventLeadControls } from '@/components/event-lead-controls'
import {
  formatContestDateTime,
  getContestsForAdmin,
  getEventsForUser,
} from '@/lib/events'
import { getAuthenticatedProfile } from '@/lib/users'

export default async function AdminPage() {
  const auth = await getAuthenticatedProfile()

  if (!auth) {
    redirect('/login?next=/admin')
  }

  if (!auth.profile?.cf_handle) {
    redirect('/verify')
  }

  if (auth.profile.role !== 'member' && auth.profile.role !== 'lead') {
    redirect('/dashboard')
  }

  const isLead = auth.profile.role === 'lead'
  const events = await getEventsForUser(auth.user.id)
  const contests = await getContestsForAdmin(events)

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <AppNav activeTab="admin" role={auth.profile.role} />

      <main className="mx-auto max-w-4xl space-y-10 px-4 py-10">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-bold tracking-tight text-white">Admin</h1>
          <p className="text-sm text-slate-400">
            {isLead
              ? 'Create events, manage event registrations, and schedule contests.'
              : 'Create and manage contests for CP-HUB events.'}
          </p>
        </div>

        {isLead ? <CreateEventPanel /> : null}

        <CreateContestPanel
          events={events.map((event) => ({
            id: event.id,
            title: event.title,
            slug: event.slug,
          }))}
        />

        {isLead ? (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-white">Manage Events</h2>

            {events.length > 0 ? (
              <div className="space-y-3">
                {events.map((event) => (
                  <div
                    key={event.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <Link
                          href={`/events/${encodeURIComponent(event.slug)}`}
                          className="text-base font-semibold text-white hover:text-indigo-300"
                        >
                          {event.title}
                        </Link>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                            event.is_registration_open
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                              : 'border-slate-700 bg-slate-800 text-slate-400'
                          }`}
                        >
                          {event.is_registration_open ? 'Open' : 'Closed'}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-slate-500">/events/{event.slug}</p>
                    </div>

                    <EventLeadControls
                      slug={event.slug}
                      isRegistrationOpen={event.is_registration_open}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-sm text-slate-400">
                No events created yet.
              </div>
            )}
          </section>
        ) : null}

        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-white">Manage Contests</h2>

          {contests.length > 0 ? (
            <div className="space-y-3">
              {contests.map((contest) => (
                <div
                  key={contest.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-white">{contest.title}</h3>
                      <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                        {contest.eventTitle}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400">
                      Starts: {formatContestDateTime(contest.starts_at)}
                    </p>

                    {contest.contest_url ? (
                      <a
                        href={contest.contest_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block text-xs font-medium text-indigo-400 hover:underline"
                      >
                        {contest.contest_url} ↗
                      </a>
                    ) : null}
                  </div>

                  <ContestStatusControl contestId={contest.id} status={contest.status} />
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-sm text-slate-400">
              No contests scheduled yet.
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

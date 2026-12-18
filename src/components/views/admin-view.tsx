import Link from 'next/link'
import { AdminContestCard } from '@/components/admin-contest-card'
import { AppNav } from '@/components/app-nav'
import { CreateContestPanel } from '@/components/create-contest-panel'
import { CreateEventPanel } from '@/components/create-event-panel'
import { EventLeadControls } from '@/components/event-lead-controls'
import { ManageCodelphiPanel } from '@/components/manage-codelphi-panel'
import { ManagePointEventsPanel } from '@/components/manage-point-events-panel'
import { ManageUsersPanel } from '@/components/manage-users-panel'
import { RecomputeLeaderboardButton } from '@/components/recompute-leaderboard-button'
import type { UserProfile, UserRole } from '@/types/auth'
import type { CodelphiIssueSummary } from '@/types/codelphi'
import type {
  AdminContestRecord,
  EventSummary,
  PointEventRecord,
  RegisteredParticipant,
} from '@/types/events'

interface AdminViewProps {
  role: UserRole
  currentUserId: string
  events: EventSummary[]
  contests: AdminContestRecord[]
  codelphiIssues: CodelphiIssueSummary[]
  pointEvents: PointEventRecord[]
  participantsByEvent: Record<string, RegisteredParticipant[]>
  users: UserProfile[]
}

/**
 * Frontend presentation for /admin.
 */
export function AdminView({
  role,
  currentUserId,
  events,
  contests,
  codelphiIssues,
  pointEvents,
  participantsByEvent,
  users,
}: AdminViewProps) {
  const isLead = role === 'lead'

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <AppNav activeTab="admin" role={role} />

      <main className="mx-auto max-w-5xl space-y-10 px-4 py-10">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-bold tracking-tight text-white">Admin</h1>
          <p className="text-sm text-slate-400">
            {isLead
              ? 'Create events, manage registrations, schedule contests, upload ranklists, and manage individual point events.'
              : 'Create contests, upload contest ranklists, and recompute event leaderboards.'}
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

        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-white">Manage Events & Leaderboards</h2>

          {events.length > 0 ? (
            <div className="space-y-3">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5"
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
                      {event.is_current_season ? (
                        <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-300">
                          Current Season
                        </span>
                      ) : null}
                    </div>
                    <p className="font-mono text-xs text-slate-500">/events/{event.slug}</p>
                  </div>

                  <div className="flex flex-wrap items-start gap-2.5">
                    <RecomputeLeaderboardButton slug={event.slug} />

                    {isLead ? (
                      <EventLeadControls
                        slug={event.slug}
                        isRegistrationOpen={event.is_registration_open}
                        isCurrentSeason={event.is_current_season}
                      />
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-sm text-slate-400">
              No events created yet.
            </div>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-white">Manage Contests</h2>

          {contests.length > 0 ? (
            <div className="space-y-3">
              {contests.map((contest) => (
                <AdminContestCard key={contest.id} contest={contest} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-sm text-slate-400">
              No contests scheduled yet.
            </div>
          )}
        </section>

        <ManageCodelphiPanel issues={codelphiIssues} />

        {isLead ? (
          <>
            <ManagePointEventsPanel
              events={events}
              contests={contests}
              pointEvents={pointEvents}
              participantsByEvent={participantsByEvent}
            />

            <ManageUsersPanel currentUserId={currentUserId} users={users} />
          </>
        ) : null}
      </main>
    </div>
  )
}

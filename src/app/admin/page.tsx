import { redirect } from 'next/navigation'
import { AdminView } from '@/components/views/admin-view'
import { getAllCodelphiIssuesForAdmin } from '@/lib/services/codelphi'
import { getContestsForAdmin, getEventsForUser } from '@/lib/services/events'
import {
  getPointEventsForAdmin,
  getRegisteredParticipantsByEvent,
} from '@/lib/services/point-events'
import { getAllUsersForAdmin, getAuthenticatedProfile } from '@/lib/services/users'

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

  const [events, codelphiIssues] = await Promise.all([
    getEventsForUser(auth.user.id),
    getAllCodelphiIssuesForAdmin(),
  ])
  const contests = await getContestsForAdmin(events)

  const isLead = auth.profile.role === 'lead'
  const [pointEvents, participantsByEvent, users] = isLead
    ? await Promise.all([
        getPointEventsForAdmin(events, contests),
        getRegisteredParticipantsByEvent(),
        getAllUsersForAdmin(),
      ])
    : [[], {}, []]

  return (
    <AdminView
      role={auth.profile.role}
      currentUserId={auth.user.id}
      events={events}
      contests={contests}
      codelphiIssues={codelphiIssues}
      pointEvents={pointEvents}
      participantsByEvent={participantsByEvent}
      users={users}
    />
  )
}

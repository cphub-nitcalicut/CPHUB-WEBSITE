import { redirect } from 'next/navigation'
import { getContestsForAdmin, getEventsForUser } from '@/backend/services/events'
import {
  getPointEventsForAdmin,
  getRegisteredParticipantsByEvent,
} from '@/backend/services/point-events'
import { getAuthenticatedProfile } from '@/backend/services/users'
import { AdminView } from '@/frontend/views/admin-view'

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

  const events = await getEventsForUser(auth.user.id)
  const contests = await getContestsForAdmin(events)

  const isLead = auth.profile.role === 'lead'
  const [pointEvents, participantsByEvent] = isLead
    ? await Promise.all([
        getPointEventsForAdmin(events, contests),
        getRegisteredParticipantsByEvent(),
      ])
    : [[], {}]

  return (
    <AdminView
      role={auth.profile.role}
      events={events}
      contests={contests}
      pointEvents={pointEvents}
      participantsByEvent={participantsByEvent}
    />
  )
}

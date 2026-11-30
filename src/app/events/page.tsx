import { redirect } from 'next/navigation'
import { getEventsForUser } from '@/lib/services/events'
import { getAuthenticatedProfile } from '@/lib/services/users'
import { EventsView } from '@/components/views/events-view'

export default async function EventsPage() {
  const auth = await getAuthenticatedProfile()

  if (!auth) {
    redirect('/login?next=/events')
  }

  if (!auth.profile?.cf_handle) {
    redirect('/verify')
  }

  const events = await getEventsForUser(auth.user.id)

  return <EventsView role={auth.profile.role} events={events} />
}

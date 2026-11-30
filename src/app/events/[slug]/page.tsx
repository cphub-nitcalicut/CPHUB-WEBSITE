import { notFound, redirect } from 'next/navigation'
import { getEventDetailForUser } from '@/backend/services/events'
import { getAuthenticatedProfile } from '@/backend/services/users'
import { EventDetailView } from '@/frontend/views/event-detail-view'

interface EventDetailPageProps {
  params: Promise<{ slug: string }>
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const { slug } = await params
  const auth = await getAuthenticatedProfile()

  if (!auth) {
    redirect(`/login?next=${encodeURIComponent(`/events/${slug}`)}`)
  }

  if (!auth.profile?.cf_handle) {
    redirect('/verify')
  }

  const event = await getEventDetailForUser(slug, auth.user.id)

  if (!event) {
    notFound()
  }

  return <EventDetailView role={auth.profile.role} currentUserId={auth.user.id} event={event} />
}

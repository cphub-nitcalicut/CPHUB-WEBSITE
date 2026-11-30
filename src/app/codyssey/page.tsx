import { redirect } from 'next/navigation'
import { getCurrentSeasonEvent } from '@/lib/services/events'
import { getAuthenticatedProfile } from '@/lib/services/users'
import { NoCurrentSeasonView } from '@/components/views/no-current-season-view'

export default async function CodysseyPage() {
  const auth = await getAuthenticatedProfile()

  if (!auth) {
    redirect('/login?next=/codyssey')
  }

  if (!auth.profile?.cf_handle) {
    redirect('/verify')
  }

  const currentSeason = await getCurrentSeasonEvent()

  if (currentSeason) {
    redirect(`/events/${encodeURIComponent(currentSeason.slug)}`)
  }

  return <NoCurrentSeasonView activeTab="codyssey" role={auth.profile.role} />
}

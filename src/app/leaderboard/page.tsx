import { redirect } from 'next/navigation'
import { getCurrentSeasonEvent } from '@/lib/services/events'
import { getEventLeaderboard } from '@/lib/services/leaderboard'
import { getAuthenticatedProfile } from '@/lib/services/users'
import { LeaderboardView } from '@/components/views/leaderboard-view'
import { NoCurrentSeasonView } from '@/components/views/no-current-season-view'

export default async function LeaderboardPage() {
  const auth = await getAuthenticatedProfile()

  if (!auth) {
    redirect('/login?next=/leaderboard')
  }

  if (!auth.profile?.cf_handle) {
    redirect('/verify')
  }

  const currentSeason = await getCurrentSeasonEvent()

  if (!currentSeason) {
    return <NoCurrentSeasonView activeTab="leaderboard" role={auth.profile.role} />
  }

  const entries = await getEventLeaderboard(currentSeason.id)

  return (
    <LeaderboardView
      role={auth.profile.role}
      currentUserId={auth.user.id}
      event={currentSeason}
      entries={entries}
    />
  )
}

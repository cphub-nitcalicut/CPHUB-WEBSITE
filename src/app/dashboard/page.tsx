import { redirect } from 'next/navigation'
import { fetchCodeforcesUser } from '@/backend/services/codeforces'
import { getAuthenticatedProfile } from '@/backend/services/users'
import { DashboardView } from '@/frontend/views/dashboard-view'

export default async function DashboardPage() {
  const auth = await getAuthenticatedProfile()

  if (!auth) {
    redirect('/login')
  }

  const { user, profile } = auth

  if (!profile?.cf_handle) {
    redirect('/verify')
  }

  let cfUser = null
  try {
    cfUser = await fetchCodeforcesUser(profile.cf_handle)
  } catch {
    // Render dashboard even if Codeforces API is momentarily slow or unavailable.
  }

  const fullName =
    profile.name ??
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.name as string | undefined) ??
    'Signed-in User'
  const avatarUrl =
    profile.avatar_url ??
    (user.user_metadata?.avatar_url as string | undefined) ??
    (user.user_metadata?.picture as string | undefined)

  return (
    <DashboardView
      email={user.email ?? ''}
      fullName={fullName}
      avatarUrl={avatarUrl}
      profile={{ ...profile, cf_handle: profile.cf_handle }}
      cfUser={cfUser}
    />
  )
}

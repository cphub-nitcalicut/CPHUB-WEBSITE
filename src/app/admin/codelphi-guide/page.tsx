import { redirect } from 'next/navigation'
import { CodelphiGuideView } from '@/components/views/codelphi-guide-view'
import { getAuthenticatedProfile } from '@/lib/services/users'

export default async function CodelphiGuidePage() {
  const auth = await getAuthenticatedProfile()
  if (!auth) {
    redirect('/login?next=/admin/codelphi-guide')
  }

  if (!auth.profile?.cf_handle) {
    redirect('/verify')
  }

  if (auth.profile.role !== 'member' && auth.profile.role !== 'lead') {
    redirect('/dashboard')
  }

  return <CodelphiGuideView role={auth.profile.role} />
}

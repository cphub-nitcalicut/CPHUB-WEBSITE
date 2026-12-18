import { CodelphiListView } from '@/components/views/codelphi-list-view'
import { getPublishedCodelphiIssues } from '@/lib/services/codelphi'
import { getAuthenticatedProfile } from '@/lib/services/users'

export default async function CodelphiPage() {
  const [auth, issues] = await Promise.all([
    getAuthenticatedProfile(),
    getPublishedCodelphiIssues(),
  ])

  return <CodelphiListView role={auth?.profile?.role ?? null} issues={issues} />
}

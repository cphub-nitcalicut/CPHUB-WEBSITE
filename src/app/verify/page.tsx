import { redirect } from 'next/navigation'
import {
  CodeforcesVerifyCard,
  type PendingVerificationState,
} from '@/components/codeforces-verify-card'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/users'

export default async function VerifyPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const profile = await getUserProfile(user.id)

  if (profile?.cf_handle) {
    redirect('/dashboard')
  }

  const displayName =
    profile?.name ??
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.name as string | undefined) ??
    'Member'

  let initialPending: PendingVerificationState | null = null
  let setupError: string | null = null

  if (!profile) {
    setupError =
      'Your account record was not found in public.users. Verify your Supabase handle_new_user trigger is attached to auth.users.'
  } else {
    try {
      const admin = createAdminClient()
      const { data } = await admin
        .from('cf_verifications')
        .select('handle, token, expires_at')
        .eq('user_id', user.id)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (data) {
        initialPending = {
          handle: data.handle,
          token: data.token,
          expiresAt: data.expires_at,
        }
      }
    } catch (err) {
      setupError =
        err instanceof Error ? err.message : 'Unable to initialize server verification client.'
    }
  }

  return (
    <CodeforcesVerifyCard
      displayName={displayName}
      userEmail={user.email ?? ''}
      initialPending={initialPending}
      setupError={setupError}
    />
  )
}

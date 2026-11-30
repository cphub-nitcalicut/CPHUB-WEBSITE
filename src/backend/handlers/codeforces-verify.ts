import { NextResponse } from 'next/server'
import { fetchCodeforcesUser } from '@/backend/services/codeforces'
import { getUserProfile, isHandleClaimedByAnotherUser } from '@/backend/services/users'
import { createAdminClient } from '@/backend/supabase/admin'
import { createClient } from '@/backend/supabase/server'

interface PendingVerification {
  id: string
  handle: string
  token: string
  expires_at: string
}

/**
 * Checks Codeforces user.info for the pending verification token and links cf_handle on match.
 */
export async function POST() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const profile = await getUserProfile(user.id)
    if (!profile) {
      return NextResponse.json(
        { error: 'User profile not found in public.users.' },
        { status: 404 }
      )
    }

    if (profile.cf_handle) {
      return NextResponse.json({ handle: profile.cf_handle })
    }

    const admin = createAdminClient()
    const { data: pending, error: pendingError } = await admin
      .from('cf_verifications')
      .select('id, handle, token, expires_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle<PendingVerification>()

    if (pendingError) {
      return NextResponse.json(
        { error: `Failed to read pending verification: ${pendingError.message}` },
        { status: 500 }
      )
    }

    if (!pending) {
      return NextResponse.json(
        { error: 'No pending verification found. Enter your handle to generate a token first.' },
        { status: 400 }
      )
    }

    if (new Date(pending.expires_at).getTime() <= Date.now()) {
      await admin.from('cf_verifications').delete().eq('user_id', user.id)
      return NextResponse.json(
        { error: 'Your verification token has expired. Generate a new token and try again.' },
        { status: 400 }
      )
    }

    let cfUser
    try {
      cfUser = await fetchCodeforcesUser(pending.handle)
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : 'Codeforces API request failed.' },
        { status: 502 }
      )
    }

    if (!cfUser) {
      return NextResponse.json(
        { error: `Codeforces handle "${pending.handle}" could not be found.` },
        { status: 404 }
      )
    }

    const firstName = cfUser.firstName?.trim() ?? ''
    const lastName = cfUser.lastName?.trim() ?? ''
    const organization = cfUser.organization?.trim() ?? ''

    const hasToken =
      firstName.includes(pending.token) ||
      lastName.includes(pending.token) ||
      organization.includes(pending.token)

    if (!hasToken) {
      console.warn('[codeforces/verify] Token mismatch:', {
        handle: cfUser.handle,
        expected: pending.token,
        firstName: cfUser.firstName ?? null,
        lastName: cfUser.lastName ?? null,
        organization: cfUser.organization ?? null,
      })

      return NextResponse.json(
        {
          error: `Token "${pending.token}" was not found yet for ${cfUser.handle}. Codeforces API currently reports First Name: "${firstName || '(empty)'}", Last Name: "${lastName || '(empty)'}". Make sure you updated the English First Name field at codeforces.com/settings/social, clicked Save, and wait ~30s if Codeforces API is still refreshing.`,
        },
        { status: 400 }
      )
    }

    if (await isHandleClaimedByAnotherUser(admin, cfUser.handle, user.id)) {
      return NextResponse.json(
        { error: `Handle "${cfUser.handle}" is already linked to another CP-HUB account.` },
        { status: 409 }
      )
    }

    const { error: updateError } = await admin
      .from('users')
      .update({ cf_handle: cfUser.handle })
      .eq('id', user.id)
      .is('cf_handle', null)

    if (updateError) {
      const isUniqueConflict = updateError.code === '23505'
      return NextResponse.json(
        {
          error: isUniqueConflict
            ? `Handle "${cfUser.handle}" is already linked to another CP-HUB account.`
            : `Failed to save verified handle: ${updateError.message}`,
        },
        { status: isUniqueConflict ? 409 : 500 }
      )
    }

    await admin.from('cf_verifications').delete().eq('user_id', user.id)

    return NextResponse.json({ handle: cfUser.handle })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { fetchCodeforcesUser, isValidCodeforcesHandle } from '@/backend/services/codeforces'
import { getUserProfile, isHandleClaimedByAnotherUser } from '@/backend/services/users'
import { createAdminClient } from '@/backend/supabase/admin'
import { createClient } from '@/backend/supabase/server'

const TOKEN_TTL_MS = 15 * 60 * 1000

/**
 * Starts Codeforces handle verification by creating a short-lived token in cf_verifications.
 */
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = (await request.json().catch(() => null)) as { handle?: unknown } | null
    const rawHandle = typeof body?.handle === 'string' ? body.handle.trim() : ''

    if (!isValidCodeforcesHandle(rawHandle)) {
      return NextResponse.json(
        {
          error:
            'Enter a valid Codeforces handle (3–24 characters using letters, numbers, "_", "-", or ".").',
        },
        { status: 400 }
      )
    }

    const profile = await getUserProfile(user.id)
    if (!profile) {
      return NextResponse.json(
        { error: 'User profile not found in public.users.' },
        { status: 404 }
      )
    }

    if (profile.cf_handle) {
      return NextResponse.json(
        { error: `Your Codeforces handle (${profile.cf_handle}) is already verified.` },
        { status: 400 }
      )
    }

    let cfUser
    try {
      cfUser = await fetchCodeforcesUser(rawHandle)
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : 'Codeforces API request failed.' },
        { status: 502 }
      )
    }

    if (!cfUser) {
      return NextResponse.json(
        { error: `No Codeforces account found with handle "${rawHandle}".` },
        { status: 404 }
      )
    }

    const admin = createAdminClient()

    if (await isHandleClaimedByAnotherUser(admin, cfUser.handle, user.id)) {
      return NextResponse.json(
        { error: `Handle "${cfUser.handle}" is already linked to another CP-HUB account.` },
        { status: 409 }
      )
    }

    const token = `cphub-${randomBytes(6).toString('hex')}`
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MS).toISOString()

    const { error: deleteError } = await admin
      .from('cf_verifications')
      .delete()
      .eq('user_id', user.id)

    if (deleteError) {
      return NextResponse.json(
        { error: `Failed to clear previous verification attempt: ${deleteError.message}` },
        { status: 500 }
      )
    }

    const { error: insertError } = await admin.from('cf_verifications').insert({
      user_id: user.id,
      handle: cfUser.handle,
      token,
      expires_at: expiresAt,
    })

    if (insertError) {
      return NextResponse.json(
        { error: `Failed to save verification token: ${insertError.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json({
      handle: cfUser.handle,
      token,
      expiresAt,
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

/**
 * Cancels the signed-in user's pending Codeforces verification attempt.
 */
export async function DELETE() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const admin = createAdminClient()
    const { error } = await admin.from('cf_verifications').delete().eq('user_id', user.id)

    if (error) {
      return NextResponse.json(
        { error: `Failed to reset verification: ${error.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

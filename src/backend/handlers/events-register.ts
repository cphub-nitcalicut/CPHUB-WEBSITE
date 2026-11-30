import { NextResponse } from 'next/server'
import { recomputeEventLeaderboard } from '@/backend/services/leaderboard'
import { getAuthenticatedProfile } from '@/backend/services/users'
import { createAdminClient } from '@/backend/supabase/admin'
import type { RegistrationStatus } from '@/types/events'

/**
 * Registers the signed-in, Codeforces-verified user for an open event.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await getAuthenticatedProfile()
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!auth.profile?.cf_handle) {
      return NextResponse.json(
        { error: 'Verify your Codeforces handle before registering for events.' },
        { status: 403 }
      )
    }

    const { slug } = await params
    const admin = createAdminClient()

    const { data: event, error: eventError } = await admin
      .from('events')
      .select('id, is_registration_open')
      .eq('slug', slug)
      .maybeSingle<{ id: string; is_registration_open: boolean }>()

    if (eventError) {
      return NextResponse.json(
        { error: `Failed to load event: ${eventError.message}` },
        { status: 500 }
      )
    }

    if (!event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 })
    }

    const { data: existing, error: existingError } = await admin
      .from('event_registrations')
      .select('status')
      .eq('event_id', event.id)
      .eq('user_id', auth.user.id)
      .maybeSingle<{ status: RegistrationStatus }>()

    if (existingError) {
      return NextResponse.json(
        { error: `Failed to check registration: ${existingError.message}` },
        { status: 500 }
      )
    }

    if (existing?.status === 'registered') {
      return NextResponse.json({ registered: true })
    }

    if (existing?.status === 'banned') {
      return NextResponse.json(
        { error: 'Your registration for this event has been suspended.' },
        { status: 403 }
      )
    }

    if (!event.is_registration_open) {
      return NextResponse.json(
        { error: 'Registrations are closed for this event.' },
        { status: 400 }
      )
    }

    const { error: upsertError } = await admin.from('event_registrations').upsert(
      {
        event_id: event.id,
        user_id: auth.user.id,
        status: 'registered',
        registered_at: new Date().toISOString(),
      },
      { onConflict: 'event_id,user_id' }
    )

    if (upsertError) {
      return NextResponse.json(
        { error: `Failed to register for event: ${upsertError.message}` },
        { status: 500 }
      )
    }

    await recomputeEventLeaderboard(event.id)

    return NextResponse.json({ registered: true })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

import { NextResponse } from 'next/server'
import { recomputeEventLeaderboard } from '@/backend/services/leaderboard'
import { getAuthenticatedProfile } from '@/backend/services/users'
import { createAdminClient } from '@/backend/supabase/admin'

/**
 * Allows members and leads to manually recompute an event's materialized leaderboard.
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

    if (!auth.profile || (auth.profile.role !== 'member' && auth.profile.role !== 'lead')) {
      return NextResponse.json(
        { error: 'Only members and leads can recompute leaderboards.' },
        { status: 403 }
      )
    }

    const { slug } = await params
    const admin = createAdminClient()

    const { data: event, error: eventError } = await admin
      .from('events')
      .select('id')
      .eq('slug', slug)
      .maybeSingle<{ id: string }>()

    if (eventError) {
      return NextResponse.json(
        { error: `Failed to find event: ${eventError.message}` },
        { status: 500 }
      )
    }

    if (!event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 })
    }

    const count = await recomputeEventLeaderboard(event.id)
    return NextResponse.json({ ok: true, count })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

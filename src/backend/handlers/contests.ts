import { NextResponse } from 'next/server'
import { isValidContestStatus, isValidHttpUrl } from '@/backend/services/events'
import { getAuthenticatedProfile } from '@/backend/services/users'
import { createAdminClient } from '@/backend/supabase/admin'

interface CreateContestBody {
  eventId?: unknown
  title?: unknown
  contestUrl?: unknown
  description?: unknown
  startsAt?: unknown
  status?: unknown
}

/**
 * Allows club members and leads to create a contest inside an event.
 */
export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedProfile()
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!auth.profile || (auth.profile.role !== 'member' && auth.profile.role !== 'lead')) {
      return NextResponse.json(
        { error: 'Only members and leads can create contests.' },
        { status: 403 }
      )
    }

    const body = (await request.json().catch(() => null)) as CreateContestBody | null
    const eventId = typeof body?.eventId === 'string' ? body.eventId.trim() : ''
    const title = typeof body?.title === 'string' ? body.title.trim() : ''
    const contestUrl =
      typeof body?.contestUrl === 'string' && body.contestUrl.trim()
        ? body.contestUrl.trim()
        : null
    const description =
      typeof body?.description === 'string' && body.description.trim()
        ? body.description.trim()
        : null
    const startsAtRaw = typeof body?.startsAt === 'string' ? body.startsAt.trim() : ''
    const status = body?.status ?? 'upcoming'

    if (!eventId) {
      return NextResponse.json({ error: 'Select an event for this contest.' }, { status: 400 })
    }

    if (title.length < 3 || title.length > 140) {
      return NextResponse.json(
        { error: 'Contest title must be between 3 and 140 characters.' },
        { status: 400 }
      )
    }

    if (contestUrl && !isValidHttpUrl(contestUrl)) {
      return NextResponse.json(
        { error: 'Contest URL must be a valid http(s) URL.' },
        { status: 400 }
      )
    }

    const parsedStartsAt = new Date(startsAtRaw)
    if (!startsAtRaw || Number.isNaN(parsedStartsAt.getTime())) {
      return NextResponse.json(
        { error: 'Provide a valid contest start date and time.' },
        { status: 400 }
      )
    }

    if (!isValidContestStatus(status)) {
      return NextResponse.json(
        { error: 'Status must be upcoming, past, or cancelled.' },
        { status: 400 }
      )
    }

    const admin = createAdminClient()

    const { data: eventRow, error: eventError } = await admin
      .from('events')
      .select('id')
      .eq('id', eventId)
      .maybeSingle()

    if (eventError) {
      return NextResponse.json(
        { error: `Failed to verify event: ${eventError.message}` },
        { status: 500 }
      )
    }

    if (!eventRow) {
      return NextResponse.json({ error: 'Selected event was not found.' }, { status: 404 })
    }

    const { data, error } = await admin
      .from('contests')
      .insert({
        event_id: eventId,
        contest_url: contestUrl,
        title,
        description,
        starts_at: parsedStartsAt.toISOString(),
        status,
        created_by: auth.user.id,
      })
      .select('id, event_id, contest_url, title, description, starts_at, status')
      .single()

    if (error) {
      return NextResponse.json(
        { error: `Failed to create contest: ${error.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json({ contest: data }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

import { NextResponse } from 'next/server'
import { setCurrentSeasonEvent } from '@/backend/services/events'
import { getAuthenticatedProfile } from '@/backend/services/users'
import { createAdminClient } from '@/backend/supabase/admin'

interface UpdateEventBody {
  isRegistrationOpen?: unknown
  isCurrentSeason?: unknown
}

/**
 * Allows leads to toggle event registrations or set the current active season.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await getAuthenticatedProfile()
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!auth.profile || auth.profile.role !== 'lead') {
      return NextResponse.json(
        { error: 'Only leads can update event settings.' },
        { status: 403 }
      )
    }

    const body = (await request.json().catch(() => null)) as UpdateEventBody | null
    const hasRegUpdate = typeof body?.isRegistrationOpen === 'boolean'
    const hasSeasonUpdate = typeof body?.isCurrentSeason === 'boolean'

    if (!hasRegUpdate && !hasSeasonUpdate) {
      return NextResponse.json(
        { error: 'Provide isRegistrationOpen or isCurrentSeason boolean.' },
        { status: 400 }
      )
    }

    const { slug } = await params
    let updatedEvent: {
      id: string
      slug: string
      is_registration_open?: boolean
      is_current_season?: boolean
    } | null = null

    if (hasRegUpdate) {
      const admin = createAdminClient()
      const { data, error } = await admin
        .from('events')
        .update({ is_registration_open: body.isRegistrationOpen as boolean })
        .eq('slug', slug)
        .select('id, slug, is_registration_open, is_current_season')
        .maybeSingle()

      if (error) {
        return NextResponse.json(
          { error: `Failed to update event: ${error.message}` },
          { status: 500 }
        )
      }
      if (!data) {
        return NextResponse.json({ error: 'Event not found.' }, { status: 404 })
      }
      updatedEvent = data
    }

    if (hasSeasonUpdate) {
      const seasonUpdated = await setCurrentSeasonEvent(slug, body.isCurrentSeason as boolean)
      if (!seasonUpdated) {
        return NextResponse.json({ error: 'Event not found.' }, { status: 404 })
      }
      updatedEvent = {
        ...updatedEvent,
        ...seasonUpdated,
      }
    }

    return NextResponse.json({ event: updatedEvent })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

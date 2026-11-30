import { NextResponse } from 'next/server'
import { getAuthenticatedProfile } from '@/backend/services/users'
import { createAdminClient } from '@/backend/supabase/admin'

interface UpdateEventBody {
  isRegistrationOpen?: unknown
}

/**
 * Allows leads to open or close registrations for an event.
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
        { error: 'Only leads can update event registration settings.' },
        { status: 403 }
      )
    }

    const body = (await request.json().catch(() => null)) as UpdateEventBody | null
    if (typeof body?.isRegistrationOpen !== 'boolean') {
      return NextResponse.json(
        { error: 'isRegistrationOpen boolean is required.' },
        { status: 400 }
      )
    }

    const { slug } = await params
    const admin = createAdminClient()

    const { data, error } = await admin
      .from('events')
      .update({ is_registration_open: body.isRegistrationOpen })
      .eq('slug', slug)
      .select('id, slug, is_registration_open')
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

    return NextResponse.json({ event: data })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

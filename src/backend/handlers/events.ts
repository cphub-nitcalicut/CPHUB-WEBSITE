import { NextResponse } from 'next/server'
import { isValidHttpUrl, isValidSlug } from '@/backend/services/events'
import { getAuthenticatedProfile } from '@/backend/services/users'
import { createAdminClient } from '@/backend/supabase/admin'
import { normalizeSlug } from '@/shared/slug'

interface CreateEventBody {
  title?: unknown
  slug?: unknown
  description?: unknown
  cfGroupUrl?: unknown
  whatsappGroupUrl?: unknown
  isRegistrationOpen?: unknown
  isCurrentSeason?: unknown
}

/**
 * Allows leads to create a new event.
 */
export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedProfile()
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!auth.profile || auth.profile.role !== 'lead') {
      return NextResponse.json({ error: 'Only leads can create events.' }, { status: 403 })
    }

    const body = (await request.json().catch(() => null)) as CreateEventBody | null
    const title = typeof body?.title === 'string' ? body.title.trim() : ''
    const rawSlug = typeof body?.slug === 'string' ? body.slug.trim() : ''
    const slug = normalizeSlug(rawSlug || title)
    const description =
      typeof body?.description === 'string' && body.description.trim()
        ? body.description.trim()
        : null
    const cfGroupUrl =
      typeof body?.cfGroupUrl === 'string' && body.cfGroupUrl.trim()
        ? body.cfGroupUrl.trim()
        : null
    const whatsappGroupUrl =
      typeof body?.whatsappGroupUrl === 'string' && body.whatsappGroupUrl.trim()
        ? body.whatsappGroupUrl.trim()
        : null
    const isRegistrationOpen =
      typeof body?.isRegistrationOpen === 'boolean' ? body.isRegistrationOpen : true
    const isCurrentSeason =
      typeof body?.isCurrentSeason === 'boolean' ? body.isCurrentSeason : false

    if (title.length < 3 || title.length > 120) {
      return NextResponse.json(
        { error: 'Event title must be between 3 and 120 characters.' },
        { status: 400 }
      )
    }

    if (!isValidSlug(slug)) {
      return NextResponse.json(
        {
          error:
            'Slug must be 2–80 characters using lowercase letters, numbers, and hyphens (e.g. codyssey-season-2).',
        },
        { status: 400 }
      )
    }

    if (cfGroupUrl && !isValidHttpUrl(cfGroupUrl)) {
      return NextResponse.json(
        { error: 'Codeforces group URL must be a valid http(s) URL.' },
        { status: 400 }
      )
    }

    if (whatsappGroupUrl && !isValidHttpUrl(whatsappGroupUrl)) {
      return NextResponse.json(
        { error: 'WhatsApp group URL must be a valid http(s) URL.' },
        { status: 400 }
      )
    }

    const admin = createAdminClient()

    if (isCurrentSeason) {
      const { error: clearError } = await admin
        .from('events')
        .update({ is_current_season: false })
        .eq('is_current_season', true)

      if (clearError) {
        return NextResponse.json(
          { error: `Failed to clear previous current season: ${clearError.message}` },
          { status: 500 }
        )
      }
    }

    const { data, error } = await admin
      .from('events')
      .insert({
        slug,
        title,
        description,
        cf_group_url: cfGroupUrl,
        whatsapp_group_url: whatsappGroupUrl,
        is_registration_open: isRegistrationOpen,
        is_current_season: isCurrentSeason,
        created_by: auth.user.id,
      })
      .select(
        'id, slug, title, description, is_registration_open, is_current_season, created_by, created_at'
      )
      .single()

    if (error) {
      const isDuplicate = error.code === '23505'
      return NextResponse.json(
        {
          error: isDuplicate
            ? `An event with slug "${slug}" already exists.`
            : `Failed to create event: ${error.message}`,
        },
        { status: isDuplicate ? 409 : 500 }
      )
    }

    return NextResponse.json({ event: data }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

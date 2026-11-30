import { NextResponse } from 'next/server'
import { createManualPointEvent, PointEventActionError } from '@/backend/services/point-events'
import { getAuthenticatedProfile } from '@/backend/services/users'

interface CreatePointEventBody {
  eventId?: unknown
  contestId?: unknown
  userId?: unknown
  points?: unknown
  remark?: unknown
}

/**
 * Allows leads to manually award or deduct points (e.g. contest hosting bonus).
 */
export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedProfile()
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!auth.profile || auth.profile.role !== 'lead') {
      return NextResponse.json(
        { error: 'Only leads can manually manage point events.' },
        { status: 403 }
      )
    }

    const body = (await request.json().catch(() => null)) as CreatePointEventBody | null
    const eventId = typeof body?.eventId === 'string' ? body.eventId.trim() : ''
    const contestId =
      typeof body?.contestId === 'string' && body.contestId.trim()
        ? body.contestId.trim()
        : null
    const userId = typeof body?.userId === 'string' ? body.userId.trim() : ''
    const points = typeof body?.points === 'number' ? body.points : Number(body?.points)
    const remark =
      typeof body?.remark === 'string' && body.remark.trim() ? body.remark.trim() : null

    if (!eventId) {
      return NextResponse.json({ error: 'Select an event.' }, { status: 400 })
    }

    if (!userId) {
      return NextResponse.json({ error: 'Select a participant.' }, { status: 400 })
    }

    if (!Number.isFinite(points) || points === 0) {
      return NextResponse.json(
        { error: 'Enter a non-zero numeric point value.' },
        { status: 400 }
      )
    }

    if (remark && remark.length > 240) {
      return NextResponse.json(
        { error: 'Remark must be 240 characters or fewer.' },
        { status: 400 }
      )
    }

    const created = await createManualPointEvent({
      eventId,
      contestId,
      userId,
      points: Math.round(points * 100) / 100,
      remark,
    })

    return NextResponse.json({ id: created.id }, { status: 201 })
  } catch (err) {
    if (err instanceof PointEventActionError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

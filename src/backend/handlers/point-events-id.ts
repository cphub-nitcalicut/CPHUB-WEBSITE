import { NextResponse } from 'next/server'
import {
  deletePointEvent,
  PointEventActionError,
  setPointEventVoidStatus,
} from '@/backend/services/point-events'
import { getAuthenticatedProfile } from '@/backend/services/users'

interface UpdatePointEventBody {
  isVoided?: unknown
}

/**
 * Allows leads to void or restore a point_event and recompute the event leaderboard.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedProfile()
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!auth.profile || auth.profile.role !== 'lead') {
      return NextResponse.json(
        { error: 'Only leads can manage point events.' },
        { status: 403 }
      )
    }

    const body = (await request.json().catch(() => null)) as UpdatePointEventBody | null
    if (typeof body?.isVoided !== 'boolean') {
      return NextResponse.json({ error: 'isVoided boolean is required.' }, { status: 400 })
    }

    const { id } = await params
    await setPointEventVoidStatus(id, body.isVoided)
    return NextResponse.json({ ok: true })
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

/**
 * Allows leads to delete an individual point_event and recompute the event leaderboard.
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedProfile()
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!auth.profile || auth.profile.role !== 'lead') {
      return NextResponse.json(
        { error: 'Only leads can delete point events.' },
        { status: 403 }
      )
    }

    const { id } = await params
    await deletePointEvent(id)
    return NextResponse.json({ ok: true })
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

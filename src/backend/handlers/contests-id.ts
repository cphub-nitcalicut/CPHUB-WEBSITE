import { NextResponse } from 'next/server'
import { isValidContestStatus } from '@/backend/services/events'
import { getAuthenticatedProfile } from '@/backend/services/users'
import { createAdminClient } from '@/backend/supabase/admin'

interface UpdateContestBody {
  status?: unknown
}

/**
 * Allows club members and leads to update a contest's status.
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

    if (!auth.profile || (auth.profile.role !== 'member' && auth.profile.role !== 'lead')) {
      return NextResponse.json(
        { error: 'Only members and leads can update contests.' },
        { status: 403 }
      )
    }

    const body = (await request.json().catch(() => null)) as UpdateContestBody | null
    if (!isValidContestStatus(body?.status)) {
      return NextResponse.json(
        { error: 'Status must be upcoming, past, or cancelled.' },
        { status: 400 }
      )
    }

    const { id } = await params
    const admin = createAdminClient()

    const { data, error } = await admin
      .from('contests')
      .update({ status: body.status })
      .eq('id', id)
      .select('id, status')
      .maybeSingle()

    if (error) {
      return NextResponse.json(
        { error: `Failed to update contest: ${error.message}` },
        { status: 500 }
      )
    }

    if (!data) {
      return NextResponse.json({ error: 'Contest not found.' }, { status: 404 })
    }

    return NextResponse.json({ contest: data })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

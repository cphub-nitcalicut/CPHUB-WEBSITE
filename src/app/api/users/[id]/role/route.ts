import { NextResponse } from 'next/server'
import {
  getAuthenticatedProfile,
  isValidUserRole,
  updateUserRole,
} from '@/lib/services/users'

interface UpdateUserRoleBody {
  role?: unknown
}

/**
 * Allows leads to update another user's role (`user`, `member`, or `lead`).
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
        { error: 'Only leads can update user roles.' },
        { status: 403 }
      )
    }

    const body = (await request.json().catch(() => null)) as UpdateUserRoleBody | null
    if (!isValidUserRole(body?.role)) {
      return NextResponse.json(
        { error: 'Role must be user, member, or lead.' },
        { status: 400 }
      )
    }

    const { id: targetUserId } = await params
    if (targetUserId === auth.user.id) {
      return NextResponse.json(
        { error: 'You cannot change your own role.' },
        { status: 400 }
      )
    }

    const updated = await updateUserRole(targetUserId, body.role)
    if (!updated) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 })
    }

    return NextResponse.json({ user: updated })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

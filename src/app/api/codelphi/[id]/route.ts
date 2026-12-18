import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import {
  CodelphiActionError,
  deleteCodelphiArticle,
  getCodelphiArticleById,
  isValidCodelphiStatus,
  setCodelphiStatus,
  updateCodelphiArticle,
  validateCodelphiPayload,
} from '@/lib/services/codelphi'
import { getAuthenticatedProfile } from '@/lib/services/users'

async function requireBlogManager() {
  const auth = await getAuthenticatedProfile()
  if (!auth) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  if (!auth.profile || (auth.profile.role !== 'member' && auth.profile.role !== 'lead')) {
    return {
      error: NextResponse.json(
        { error: 'Only members and leads can manage Codelphi articles.' },
        { status: 403 }
      ),
    }
  }
  return { auth }
}

/**
 * Fetches a full Codelphi article (including drafts) for editing in /admin.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const check = await requireBlogManager()
    if (check.error) return check.error

    const { id } = await params
    const article = await getCodelphiArticleById(id)
    if (!article) {
      return NextResponse.json({ error: 'Codelphi article not found.' }, { status: 404 })
    }

    return NextResponse.json({ article })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

/**
 * Updates a Codelphi article's fields or toggles its status between draft and published.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const check = await requireBlogManager()
    if (check.error) return check.error

    const { id } = await params
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null

    if (!body) {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
    }

    const keys = Object.keys(body)
    if (keys.length === 1 && keys[0] === 'status') {
      if (!isValidCodelphiStatus(body.status)) {
        return NextResponse.json(
          { error: 'Status must be either "draft" or "published".' },
          { status: 400 }
        )
      }

      const article = await setCodelphiStatus(id, body.status, check.auth.user.id)
      revalidatePath('/codelphi')
      revalidatePath(`/codelphi/${article.slug}`)
      return NextResponse.json({ article })
    }

    const input = validateCodelphiPayload(body)
    const { previousSlug, article } = await updateCodelphiArticle(
      id,
      input,
      check.auth.user.id
    )

    revalidatePath('/codelphi')
    revalidatePath(`/codelphi/${previousSlug}`)
    revalidatePath(`/codelphi/${article.slug}`)

    return NextResponse.json({ article })
  } catch (err) {
    if (err instanceof CodelphiActionError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

/**
 * Deletes a Codelphi article.
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const check = await requireBlogManager()
    if (check.error) return check.error

    const { id } = await params
    const { slug } = await deleteCodelphiArticle(id)

    revalidatePath('/codelphi')
    revalidatePath(`/codelphi/${slug}`)

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof CodelphiActionError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

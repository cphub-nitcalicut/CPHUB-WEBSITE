import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import {
  CodelphiActionError,
  createCodelphiArticle,
  getAllCodelphiIssuesForAdmin,
  getPublishedCodelphiIssues,
  validateCodelphiPayload,
} from '@/lib/services/codelphi'
import { getAuthenticatedProfile } from '@/lib/services/users'

/**
 * Lists published Codelphi issues (or all drafts + published issues when scope=admin for staff).
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const scope = searchParams.get('scope')

    if (scope === 'admin') {
      const auth = await getAuthenticatedProfile()
      if (!auth) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      if (!auth.profile || (auth.profile.role !== 'member' && auth.profile.role !== 'lead')) {
        return NextResponse.json(
          { error: 'Only members and leads can view draft Codelphi articles.' },
          { status: 403 }
        )
      }

      const issues = await getAllCodelphiIssuesForAdmin()
      return NextResponse.json({ issues })
    }

    const issues = await getPublishedCodelphiIssues()
    return NextResponse.json({ issues })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

/**
 * Allows members and leads to create a new Codelphi article as draft or published.
 */
export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedProfile()
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!auth.profile || (auth.profile.role !== 'member' && auth.profile.role !== 'lead')) {
      return NextResponse.json(
        { error: 'Only members and leads can create Codelphi articles.' },
        { status: 403 }
      )
    }

    const body = await request.json().catch(() => null)
    const input = validateCodelphiPayload(body)
    const article = await createCodelphiArticle(input, auth.user.id)

    revalidatePath('/codelphi')
    revalidatePath(`/codelphi/${article.slug}`)

    return NextResponse.json({ article }, { status: 201 })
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

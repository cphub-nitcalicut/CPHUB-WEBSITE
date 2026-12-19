import { NextResponse } from 'next/server'
import { CodelphiUploadError, uploadCodelphiImage } from '@/lib/services/codelphi-storage'
import { getAuthenticatedProfile } from '@/lib/services/users'

/**
 * Allows members and leads to upload article images directly to Supabase Storage.
 */
export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedProfile()
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!auth.profile || (auth.profile.role !== 'member' && auth.profile.role !== 'lead')) {
      return NextResponse.json(
        { error: 'Only members and leads can upload Codelphi images.' },
        { status: 403 }
      )
    }

    const formData = await request.formData().catch(() => null)
    if (!formData) {
      return NextResponse.json({ error: 'Invalid multipart form payload.' }, { status: 400 })
    }

    const file = formData.get('file')
    const slugHint = formData.get('slug')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Select an image file to upload.' }, { status: 400 })
    }

    const uploaded = await uploadCodelphiImage(
      file,
      typeof slugHint === 'string' ? slugHint : undefined
    )

    return NextResponse.json(uploaded, { status: 201 })
  } catch (err) {
    if (err instanceof CodelphiUploadError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

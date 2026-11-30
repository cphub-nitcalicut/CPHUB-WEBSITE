import { NextResponse } from 'next/server'
import { compileRankFormula } from '@/backend/services/formula'
import {
  applyContestRanklist,
  parseRanklistSpreadsheet,
  RanklistValidationError,
} from '@/backend/services/ranklist'
import { getAuthenticatedProfile } from '@/backend/services/users'

const MAX_FILE_BYTES = 5 * 1024 * 1024

/**
 * Parses an uploaded Excel/CSV ranklist, evaluates f(x) per row, and stores point_events for registered users.
 */
export async function POST(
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
        { error: 'Only members and leads can upload contest ranklists.' },
        { status: 403 }
      )
    }

    const formData = await request.formData().catch(() => null)
    if (!formData) {
      return NextResponse.json({ error: 'Invalid multipart form payload.' }, { status: 400 })
    }

    const file = formData.get('file')
    const formula = formData.get('formula')

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: 'Select a valid Excel or CSV file.' }, { status: 400 })
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: 'Ranklist file must be 5 MB or smaller.' },
        { status: 400 }
      )
    }

    if (typeof formula !== 'string' || !formula.trim()) {
      return NextResponse.json(
        { error: 'Provide a scoring formula f(x), e.g. max(0, 75-x) + 10.' },
        { status: 400 }
      )
    }

    let evaluateFormula: (x: number) => number
    try {
      evaluateFormula = compileRankFormula(formula)
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : 'Invalid scoring formula.' },
        { status: 400 }
      )
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const { rows, invalidRows } = parseRanklistSpreadsheet(buffer)

    const { id: contestId } = await params
    const result = await applyContestRanklist({
      contestId,
      rows,
      invalidRows,
      evaluateFormula,
    })

    return NextResponse.json(result)
  } catch (err) {
    if (err instanceof RanklistValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }

    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 }
    )
  }
}

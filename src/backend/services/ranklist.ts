import * as XLSX from 'xlsx'
import { recomputeEventLeaderboard } from '@/backend/services/leaderboard'
import { createAdminClient } from '@/backend/supabase/admin'
import type { RanklistUploadResult } from '@/types/events'

export interface ParsedRankRow {
  rank: number
  cfHandle: string
}

export class RanklistValidationError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

function findColumnKey(keys: string[], candidates: string[]): string | undefined {
  const normalized = new Map(keys.map((key) => [key.trim().toLowerCase(), key]))
  for (const candidate of candidates) {
    const match = normalized.get(candidate)
    if (match) return match
  }
  return undefined
}

/**
 * Parses an Excel/CSV buffer with `rank` and `cf_handle` columns into validated rows.
 */
export function parseRanklistSpreadsheet(buffer: Buffer): {
  rows: ParsedRankRow[]
  invalidRows: number
} {
  const workbook = XLSX.read(buffer, { type: 'buffer' })
  const firstSheetName = workbook.SheetNames[0]
  if (!firstSheetName) {
    throw new RanklistValidationError('The uploaded spreadsheet contains no sheets.')
  }

  const sheet = workbook.Sheets[firstSheetName]
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })

  if (rawRows.length === 0) {
    throw new RanklistValidationError('The uploaded spreadsheet is empty.')
  }

  const sampleKeys = Object.keys(rawRows[0])
  const rankKey = findColumnKey(sampleKeys, ['rank'])
  const handleKey = findColumnKey(sampleKeys, ['cf_handle', 'codeforces_handle', 'handle'])

  if (!rankKey || !handleKey) {
    throw new RanklistValidationError(
      'Spreadsheet must have "rank" and "cf_handle" column headers in the first row.'
    )
  }

  const seenHandles = new Set<string>()
  const parsedRows: ParsedRankRow[] = []
  let invalidRows = 0

  for (const rawRow of rawRows) {
    const rawRank = rawRow[rankKey]
    const rawHandle = rawRow[handleKey]

    const rankText = String(rawRank ?? '').trim()
    const handleText = String(rawHandle ?? '').trim()

    if (!rankText && !handleText) {
      continue
    }

    const numericRank = Number(rankText)
    if (!rankText || !Number.isInteger(numericRank) || numericRank < 1 || !handleText) {
      invalidRows++
      continue
    }

    const lowerHandle = handleText.toLowerCase()
    if (seenHandles.has(lowerHandle)) {
      throw new RanklistValidationError(
        `Duplicate cf_handle "${handleText}" found in spreadsheet.`
      )
    }

    seenHandles.add(lowerHandle)
    parsedRows.push({
      rank: numericRank,
      cfHandle: handleText,
    })
  }

  if (parsedRows.length === 0) {
    throw new RanklistValidationError(
      'No valid rows found. Ensure each row has a positive integer rank and non-empty cf_handle.'
    )
  }

  return { rows: parsedRows, invalidRows }
}

/**
 * Computes and stores point_events for registered participants from a parsed contest ranklist.
 */
export async function applyContestRanklist(params: {
  contestId: string
  rows: ParsedRankRow[]
  invalidRows: number
  evaluateFormula: (rank: number) => number
}): Promise<RanklistUploadResult> {
  const { contestId, rows, invalidRows, evaluateFormula } = params
  const admin = createAdminClient()

  const { data: contest, error: contestError } = await admin
    .from('contests')
    .select('id, event_id')
    .eq('id', contestId)
    .maybeSingle<{ id: string; event_id: string }>()

  if (contestError) {
    throw new Error(`Failed to load contest: ${contestError.message}`)
  }

  if (!contest) {
    throw new RanklistValidationError('Contest not found.', 404)
  }

  const { data: registrations, error: regError } = await admin
    .from('event_registrations')
    .select('user_id')
    .eq('event_id', contest.event_id)
    .eq('status', 'registered')

  if (regError) {
    throw new Error(`Failed to load event registrations: ${regError.message}`)
  }

  const registeredUserIds = (registrations ?? []).map((row) => row.user_id as string)
  const userIdByHandle = new Map<string, string>()

  if (registeredUserIds.length > 0) {
    const { data: users, error: usersError } = await admin
      .from('users')
      .select('id, cf_handle')
      .in('id', registeredUserIds)
      .not('cf_handle', 'is', null)

    if (usersError) {
      throw new Error(`Failed to load registered users: ${usersError.message}`)
    }

    for (const user of users ?? []) {
      const handle = user.cf_handle as string | null
      if (handle) {
        userIdByHandle.set(handle.toLowerCase(), user.id as string)
      }
    }
  }

  const skippedHandles: string[] = []
  const pointEventsToInsert: Array<{
    event_id: string
    contest_id: string
    user_id: string
    rank: number
    points: number
    is_voided: boolean
  }> = []

  for (const row of rows) {
    const userId = userIdByHandle.get(row.cfHandle.toLowerCase())
    if (!userId) {
      skippedHandles.push(row.cfHandle)
      continue
    }

    let points: number
    try {
      points = evaluateFormula(row.rank)
    } catch (err) {
      throw new RanklistValidationError(
        err instanceof Error
          ? `Formula failed at rank ${row.rank}: ${err.message}`
          : `Formula failed at rank ${row.rank}.`
      )
    }

    pointEventsToInsert.push({
      event_id: contest.event_id,
      contest_id: contest.id,
      user_id: userId,
      rank: row.rank,
      points,
      is_voided: false,
    })
  }

  // Replace only ranklist-generated point_events so manual bonuses for this contest are preserved.
  const { error: deleteError } = await admin
    .from('point_events')
    .delete()
    .eq('contest_id', contest.id)
    .not('rank', 'is', null)

  if (deleteError) {
    throw new Error(`Failed to clear previous point events: ${deleteError.message}`)
  }

  if (pointEventsToInsert.length > 0) {
    const { error: insertError } = await admin
      .from('point_events')
      .insert(pointEventsToInsert)

    if (insertError) {
      throw new Error(`Failed to insert point events: ${insertError.message}`)
    }
  }

  await recomputeEventLeaderboard(contest.event_id)

  return {
    totalRows: rows.length,
    awardedCount: pointEventsToInsert.length,
    skippedHandles,
    invalidRows,
  }
}

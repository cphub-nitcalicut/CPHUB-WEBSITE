import { recomputeEventLeaderboard } from '@/backend/services/leaderboard'
import { createAdminClient } from '@/backend/supabase/admin'
import type {
  AdminContestRecord,
  EventSummary,
  PointEventRecord,
  RegisteredParticipant,
} from '@/types/events'

interface RawPointEventRow {
  id: string
  event_id: string
  contest_id: string | null
  user_id: string
  rank: number | null
  points: number | string
  remark: string | null
  is_voided: boolean
  created_at: string
}

interface RawUserRow {
  id: string
  name: string | null
  cf_handle: string | null
}

export class PointEventActionError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

/**
 * Loads all point_events enriched with event, contest, and participant metadata for leads.
 */
export async function getPointEventsForAdmin(
  events: EventSummary[],
  contests: AdminContestRecord[]
): Promise<PointEventRecord[]> {
  const admin = createAdminClient()
  const { data: rows, error } = await admin
    .from('point_events')
    .select('id, event_id, contest_id, user_id, rank, points, remark, is_voided, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to load point events: ${error.message}`)
  }

  const typedRows = (rows ?? []) as RawPointEventRow[]
  if (typedRows.length === 0) {
    return []
  }

  const userIds = Array.from(new Set(typedRows.map((row) => row.user_id)))
  const { data: users, error: usersError } = await admin
    .from('users')
    .select('id, name, cf_handle')
    .in('id', userIds)

  if (usersError) {
    throw new Error(`Failed to load participant profiles: ${usersError.message}`)
  }

  const eventById = new Map(events.map((event) => [event.id, event]))
  const contestById = new Map(contests.map((contest) => [contest.id, contest]))
  const userById = new Map(((users ?? []) as RawUserRow[]).map((user) => [user.id, user]))

  return typedRows.map((row) => {
    const event = eventById.get(row.event_id)
    const contest = row.contest_id ? contestById.get(row.contest_id) : undefined
    const user = userById.get(row.user_id)

    return {
      id: row.id,
      eventId: row.event_id,
      eventTitle: event?.title ?? 'Unknown Event',
      contestId: row.contest_id,
      contestTitle: contest?.title ?? null,
      userId: row.user_id,
      userName: user?.name ?? null,
      cfHandle: user?.cf_handle ?? null,
      rank: row.rank,
      points: Number(row.points),
      remark: row.remark,
      isVoided: row.is_voided,
      createdAt: row.created_at,
    }
  })
}

/**
 * Loads registered participants grouped by event ID for manual point awards.
 */
export async function getRegisteredParticipantsByEvent(): Promise<
  Record<string, RegisteredParticipant[]>
> {
  const admin = createAdminClient()

  const { data: registrations, error: regError } = await admin
    .from('event_registrations')
    .select('event_id, user_id')
    .eq('status', 'registered')

  if (regError) {
    throw new Error(`Failed to load event registrations: ${regError.message}`)
  }

  const typedRegs = (registrations ?? []) as Array<{ event_id: string; user_id: string }>
  if (typedRegs.length === 0) {
    return {}
  }

  const userIds = Array.from(new Set(typedRegs.map((row) => row.user_id)))
  const { data: users, error: usersError } = await admin
    .from('users')
    .select('id, name, cf_handle')
    .in('id', userIds)

  if (usersError) {
    throw new Error(`Failed to load user details: ${usersError.message}`)
  }

  const userById = new Map(((users ?? []) as RawUserRow[]).map((user) => [user.id, user]))
  const grouped: Record<string, RegisteredParticipant[]> = {}

  for (const reg of typedRegs) {
    const user = userById.get(reg.user_id)
    if (!grouped[reg.event_id]) {
      grouped[reg.event_id] = []
    }
    grouped[reg.event_id].push({
      userId: reg.user_id,
      name: user?.name ?? null,
      cfHandle: user?.cf_handle ?? null,
    })
  }

  for (const list of Object.values(grouped)) {
    list.sort((a, b) =>
      (a.name ?? a.cfHandle ?? '').localeCompare(b.name ?? b.cfHandle ?? '')
    )
  }

  return grouped
}

/**
 * Creates a manual bonus or adjustment point_event and recomputes the event leaderboard.
 */
export async function createManualPointEvent(params: {
  eventId: string
  contestId: string | null
  userId: string
  points: number
  remark: string | null
}): Promise<{ id: string }> {
  const { eventId, contestId, userId, points, remark } = params
  const admin = createAdminClient()

  const { data: event, error: eventError } = await admin
    .from('events')
    .select('id')
    .eq('id', eventId)
    .maybeSingle()

  if (eventError) {
    throw new Error(`Failed to verify event: ${eventError.message}`)
  }
  if (!event) {
    throw new PointEventActionError('Selected event was not found.', 404)
  }

  if (contestId) {
    const { data: contest, error: contestError } = await admin
      .from('contests')
      .select('id, event_id')
      .eq('id', contestId)
      .maybeSingle<{ id: string; event_id: string }>()

    if (contestError) {
      throw new Error(`Failed to verify contest: ${contestError.message}`)
    }
    if (!contest || contest.event_id !== eventId) {
      throw new PointEventActionError('Selected contest does not belong to this event.', 400)
    }
  }

  const { data: registration, error: regError } = await admin
    .from('event_registrations')
    .select('status')
    .eq('event_id', eventId)
    .eq('user_id', userId)
    .maybeSingle<{ status: string }>()

  if (regError) {
    throw new Error(`Failed to verify registration: ${regError.message}`)
  }
  if (registration?.status !== 'registered') {
    throw new PointEventActionError(
      'Selected user is not an active registered participant for this event.',
      400
    )
  }

  const { data: inserted, error: insertError } = await admin
    .from('point_events')
    .insert({
      event_id: eventId,
      contest_id: contestId,
      user_id: userId,
      rank: null,
      points,
      remark,
      is_voided: false,
    })
    .select('id')
    .single<{ id: string }>()

  if (insertError) {
    throw new Error(`Failed to create point event: ${insertError.message}`)
  }

  await recomputeEventLeaderboard(eventId)
  return inserted
}

/**
 * Updates is_voided on a single point_event and recomputes its event leaderboard.
 */
export async function setPointEventVoidStatus(id: string, isVoided: boolean): Promise<void> {
  const admin = createAdminClient()

  const { data, error } = await admin
    .from('point_events')
    .update({ is_voided: isVoided })
    .eq('id', id)
    .select('id, event_id')
    .maybeSingle<{ id: string; event_id: string }>()

  if (error) {
    throw new Error(`Failed to update point event: ${error.message}`)
  }
  if (!data) {
    throw new PointEventActionError('Point event not found.', 404)
  }

  await recomputeEventLeaderboard(data.event_id)
}

/**
 * Permanently deletes a single point_event and recomputes its event leaderboard.
 */
export async function deletePointEvent(id: string): Promise<void> {
  const admin = createAdminClient()

  const { data, error } = await admin
    .from('point_events')
    .delete()
    .eq('id', id)
    .select('id, event_id')
    .maybeSingle<{ id: string; event_id: string }>()

  if (error) {
    throw new Error(`Failed to delete point event: ${error.message}`)
  }
  if (!data) {
    throw new PointEventActionError('Point event not found.', 404)
  }

  await recomputeEventLeaderboard(data.event_id)
}

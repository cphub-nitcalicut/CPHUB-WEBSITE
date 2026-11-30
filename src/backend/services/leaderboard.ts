import { createAdminClient } from '@/backend/supabase/admin'
import type { UserRole } from '@/types/auth'
import type { LeaderboardEntry } from '@/types/events'

interface LeaderboardRow {
  user_id: string
  total_points: number | string
  rank: number
  contests_played: number
  updated_at: string
}

interface LeaderboardUserRow {
  id: string
  name: string | null
  avatar_url: string | null
  cf_handle: string | null
  batch_code: string | null
  branch: string | null
  role: UserRole
}

/**
 * Recomputes the materialized event_leaderboard rows for a single event via Postgres RPC.
 */
export async function recomputeEventLeaderboard(eventId: string): Promise<number> {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('recompute_event_leaderboard', {
    p_event_id: eventId,
  })

  if (error) {
    throw new Error(`Failed to recompute leaderboard: ${error.message}`)
  }

  return typeof data === 'number' ? data : 0
}

/**
 * Fetches the precomputed leaderboard for an event sorted by rank and total points.
 */
export async function getEventLeaderboard(eventId: string): Promise<LeaderboardEntry[]> {
  const admin = createAdminClient()

  const { data: rows, error: leaderboardError } = await admin
    .from('event_leaderboard')
    .select('user_id, total_points, rank, contests_played, updated_at')
    .eq('event_id', eventId)
    .order('rank', { ascending: true })
    .order('total_points', { ascending: false })

  if (leaderboardError) {
    throw new Error(`Failed to load leaderboard: ${leaderboardError.message}`)
  }

  const typedRows = (rows ?? []) as LeaderboardRow[]
  if (typedRows.length === 0) {
    return []
  }

  const userIds = typedRows.map((row) => row.user_id)
  const { data: users, error: usersError } = await admin
    .from('users')
    .select('id, name, avatar_url, cf_handle, batch_code, branch, role')
    .in('id', userIds)

  if (usersError) {
    throw new Error(`Failed to load leaderboard profiles: ${usersError.message}`)
  }

  const userById = new Map<string, LeaderboardUserRow>(
    ((users ?? []) as LeaderboardUserRow[]).map((user) => [user.id, user])
  )

  return typedRows.map((row) => {
    const profile = userById.get(row.user_id)
    return {
      userId: row.user_id,
      rank: row.rank,
      totalPoints: Number(row.total_points),
      contestsPlayed: row.contests_played,
      name: profile?.name ?? null,
      avatarUrl: profile?.avatar_url ?? null,
      cfHandle: profile?.cf_handle ?? null,
      batchCode: profile?.batch_code ?? null,
      branch: profile?.branch ?? null,
      isMember: (profile?.role ?? 'user') !== 'user',
      updatedAt: row.updated_at,
    }
  })
}

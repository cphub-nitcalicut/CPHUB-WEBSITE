export type RegistrationStatus = 'registered' | 'banned' | 'withdrawn'
export type ContestStatus = 'upcoming' | 'past' | 'cancelled'

export interface ContestRecord {
  id: string
  event_id: string
  contest_url: string | null
  title: string
  description: string | null
  starts_at: string
  status: ContestStatus
}

export interface AdminContestRecord extends ContestRecord {
  eventTitle: string
  eventSlug: string
}

export interface EventOption {
  id: string
  slug: string
  title: string
}

export interface EventSummary {
  id: string
  slug: string
  title: string
  description: string | null
  is_registration_open: boolean
  created_by: string
  created_at: string
  registrationStatus: RegistrationStatus | null
}

export interface LeaderboardEntry {
  userId: string
  rank: number
  totalPoints: number
  contestsPlayed: number
  name: string | null
  avatarUrl: string | null
  cfHandle: string | null
  batchCode: string | null
  branch: string | null
  updatedAt: string
}

export interface EventDetail extends EventSummary {
  cf_group_url: string | null
  whatsapp_group_url: string | null
  upcomingContests: ContestRecord[]
  pastContests: ContestRecord[]
  leaderboard: LeaderboardEntry[]
}

export interface RanklistUploadResult {
  totalRows: number
  awardedCount: number
  skippedHandles: string[]
  invalidRows: number
}

export interface CodeforcesUser {
  handle: string
  firstName?: string
  lastName?: string
  organization?: string
  rating?: number
  maxRating?: number
  rank?: string
  maxRank?: string
  titlePhoto?: string
}

export interface PendingVerificationState {
  handle: string
  token: string
  expiresAt: string
}

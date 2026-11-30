export type UserRole = 'user' | 'member' | 'lead'

export interface UserProfile {
  id: string
  name: string | null
  avatar_url: string | null
  role: UserRole
  cf_handle: string | null
  batch_code: string | null
  branch: string | null
  created_at: string
}

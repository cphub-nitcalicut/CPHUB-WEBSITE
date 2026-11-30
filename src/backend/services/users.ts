import type { SupabaseClient, User } from '@supabase/supabase-js'
import { escapeIlikePattern } from '@/backend/services/codeforces'
import { createClient } from '@/backend/supabase/server'
import type { UserProfile } from '@/types/auth'

/**
 * Loads a user's profile from public.users.
 */
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('users')
    .select('id, name, avatar_url, role, cf_handle, batch_code, branch, created_at')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to load user profile: ${error.message}`)
  }

  return data as UserProfile | null
}

/**
 * Returns the authenticated Supabase user and their public.users profile, or null if signed out.
 */
export async function getAuthenticatedProfile(): Promise<{
  user: User
  profile: UserProfile | null
} | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return null
  }

  const profile = await getUserProfile(user.id)
  return { user, profile }
}

/**
 * Checks whether a Codeforces handle is already claimed by another user (case-insensitive).
 */
export async function isHandleClaimedByAnotherUser(
  admin: SupabaseClient,
  handle: string,
  currentUserId: string
): Promise<boolean> {
  const { data, error } = await admin
    .from('users')
    .select('id')
    .ilike('cf_handle', escapeIlikePattern(handle))
    .neq('id', currentUserId)
    .limit(1)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to check handle availability: ${error.message}`)
  }

  return Boolean(data)
}

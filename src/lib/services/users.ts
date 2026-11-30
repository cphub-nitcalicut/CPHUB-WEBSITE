import type { SupabaseClient, User } from '@supabase/supabase-js'
import { escapeIlikePattern } from '@/lib/services/codeforces'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import type { UserProfile, UserRole } from '@/types/auth'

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

/**
 * Validates that a value is a supported user_role enum value.
 */
export function isValidUserRole(value: unknown): value is UserRole {
  return value === 'user' || value === 'member' || value === 'lead'
}

/**
 * Loads all users for the lead-only role management table in /admin.
 */
export async function getAllUsersForAdmin(): Promise<UserProfile[]> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('users')
    .select('id, name, avatar_url, role, cf_handle, batch_code, branch, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to load users: ${error.message}`)
  }

  return (data ?? []) as UserProfile[]
}

/**
 * Updates another user's role in public.users using the server admin client.
 */
export async function updateUserRole(
  targetUserId: string,
  role: UserRole
): Promise<UserProfile | null> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('users')
    .update({ role })
    .eq('id', targetUserId)
    .select('id, name, avatar_url, role, cf_handle, batch_code, branch, created_at')
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to update user role: ${error.message}`)
  }

  return (data as UserProfile | null) ?? null
}

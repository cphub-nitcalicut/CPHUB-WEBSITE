import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { getSupabaseEnv, getSupabaseServiceRoleKey } from './env'

/**
 * Creates a server-only Supabase client with elevated privileges.
 */
export function createAdminClient() {
  const { url } = getSupabaseEnv()
  const serviceRoleKey = getSupabaseServiceRoleKey()

  return createSupabaseClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

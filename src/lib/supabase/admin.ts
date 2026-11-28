import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { getSupabaseEnv, getSupabaseServiceRoleKey } from './env'

/**
 * Creates a server-only Supabase client with elevated privileges for cf_verifications and cf_handle updates.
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

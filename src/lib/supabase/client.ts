import { createBrowserClient } from '@supabase/ssr'
import { getSupabaseEnv } from './env'

/**
 * Creates a Supabase client for Client Components and browser event handlers.
 */
export function createClient() {
  const { url, anonKey } = getSupabaseEnv()
  return createBrowserClient(url, anonKey)
}

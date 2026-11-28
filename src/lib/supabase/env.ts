/**
 * Reads and validates the public Supabase environment variables.
 */
export function getSupabaseEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    throw new Error(
      'Missing Supabase environment variables. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.'
    )
  }

  const normalizedUrl = url.replace(/\/+$/, '')
  const parsed = new URL(normalizedUrl)
  if (parsed.pathname !== '/' && parsed.pathname !== '') {
    throw new Error(
      `NEXT_PUBLIC_SUPABASE_URL must be the base project URL (${parsed.origin}), without "${parsed.pathname}".`
    )
  }

  return { url: normalizedUrl, anonKey }
}

/**
 * Reads the server-only Supabase service role / secret key.
 */
export function getSupabaseServiceRoleKey(): string {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!serviceRoleKey) {
    throw new Error(
      'Missing SUPABASE_SERVICE_ROLE_KEY in .env.local. Add your Supabase Secret / service_role key to verify Codeforces handles server-side.'
    )
  }

  return serviceRoleKey
}

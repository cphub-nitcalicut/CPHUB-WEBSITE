import { NextResponse } from 'next/server'
import { createClient } from '@/backend/supabase/server'

/**
 * Signs the current user out and redirects back to the login page.
 */
export async function POST(request: Request) {
  const supabase = await createClient()
  await supabase.auth.signOut()

  const { origin } = new URL(request.url)
  return NextResponse.redirect(`${origin}/login`, { status: 303 })
}

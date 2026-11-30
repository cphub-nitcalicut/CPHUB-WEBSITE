import { NextResponse } from 'next/server'
import { getRequestOrigin } from '@/lib/supabase/request-origin'
import { createClient } from '@/lib/supabase/server'

/**
 * Signs the current user out and redirects back to the login page.
 */
export async function POST(request: Request) {
  const supabase = await createClient()
  await supabase.auth.signOut()

  const publicOrigin = getRequestOrigin(request)
  return NextResponse.redirect(`${publicOrigin}/login`, { status: 303 })
}

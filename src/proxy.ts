import type { NextRequest } from 'next/server'
import { updateSession } from '@/backend/supabase/proxy'

/**
 * Next.js 16 request proxy that keeps Supabase auth cookies fresh.
 */
export async function proxy(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|auth/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}

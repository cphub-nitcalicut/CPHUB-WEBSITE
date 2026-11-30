import { NextResponse } from 'next/server'
import { getRequestOrigin } from '@/backend/supabase/request-origin'
import { createClient } from '@/backend/supabase/server'

function getSafeRedirectPath(nextParam: string | null): string {
  if (!nextParam || !nextParam.startsWith('/') || nextParam.startsWith('//')) {
    return '/dashboard'
  }
  return nextParam
}

function buildLoginErrorUrl(origin: string, error: string, description?: string | null): string {
  const url = new URL('/login', origin)
  url.searchParams.set('error', error)
  if (description) {
    url.searchParams.set('error_description', description)
  }
  return url.toString()
}

/**
 * Exchanges the OAuth PKCE code from Supabase/Google for a cookie-backed session.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const publicOrigin = getRequestOrigin(request)
  const code = searchParams.get('code')
  const oauthError = searchParams.get('error')
  const oauthErrorDescription = searchParams.get('error_description')
  const next = getSafeRedirectPath(searchParams.get('next'))

  if (oauthError) {
    console.error('[auth/callback] OAuth error:', oauthError, oauthErrorDescription)
    return NextResponse.redirect(
      buildLoginErrorUrl(publicOrigin, oauthError, oauthErrorDescription)
    )
  }

  if (!code) {
    console.error('[auth/callback] Missing authorization code in callback request.')
    return NextResponse.redirect(
      buildLoginErrorUrl(
        publicOrigin,
        'missing_code',
        'No authorization code was returned in the callback URL.'
      )
    )
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    console.error('[auth/callback] exchangeCodeForSession failed:', error.message)
    return NextResponse.redirect(
      buildLoginErrorUrl(publicOrigin, 'auth_callback_error', error.message)
    )
  }

  return NextResponse.redirect(`${publicOrigin}${next}`)
}

/**
 * Resolves the public origin for redirects behind proxies such as Vercel.
 */
export function getRequestOrigin(request: Request): string {
  const { origin } = new URL(request.url)

  if (process.env.NODE_ENV === 'development') {
    return origin
  }

  const forwardedHost = request.headers.get('x-forwarded-host')
  if (forwardedHost) {
    const proto = request.headers.get('x-forwarded-proto') ?? 'https'
    return `${proto}://${forwardedHost}`
  }

  return origin
}

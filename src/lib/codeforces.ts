export interface CodeforcesUser {
  handle: string
  firstName?: string
  lastName?: string
  organization?: string
  rating?: number
  maxRating?: number
  rank?: string
  maxRank?: string
  titlePhoto?: string
}

interface CodeforcesApiResponse {
  status: 'OK' | 'FAILED'
  comment?: string
  result?: CodeforcesUser[]
}

const CF_HANDLE_PATTERN = /^[a-zA-Z0-9_.-]{3,24}$/

/**
 * Validates that a string matches Codeforces handle character and length rules.
 */
export function isValidCodeforcesHandle(handle: string): boolean {
  return CF_HANDLE_PATTERN.test(handle)
}

/**
 * Escapes PostgreSQL ILIKE wildcards so handles containing "_" or "%" match literally.
 */
export function escapeIlikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

/**
 * Fetches live user profile details from the public Codeforces API.
 * Returns null when the handle does not exist; throws on network or upstream failures.
 */
export async function fetchCodeforcesUser(handle: string): Promise<CodeforcesUser | null> {
  const endpoint = `https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`

  let response: Response
  try {
    response = await fetch(endpoint, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
      headers: {
        Accept: 'application/json',
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
      },
    })
  } catch (err) {
    throw new Error(
      err instanceof Error
        ? `Could not reach Codeforces API (${err.message}).`
        : 'Could not reach Codeforces API.'
    )
  }

  let data: CodeforcesApiResponse
  try {
    data = (await response.json()) as CodeforcesApiResponse
  } catch {
    throw new Error(`Codeforces API returned an unexpected response (HTTP ${response.status}).`)
  }

  if (data.status === 'FAILED') {
    if (data.comment && /not found/i.test(data.comment)) {
      return null
    }
    throw new Error(data.comment ?? 'Codeforces API rejected the request.')
  }

  const user = data.result?.[0]
  return user ?? null
}

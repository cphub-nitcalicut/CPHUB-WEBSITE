import { createAdminClient } from '@/lib/supabase/admin'

export type RegistrationStatus = 'registered' | 'banned' | 'withdrawn'
export type ContestStatus = 'upcoming' | 'past' | 'cancelled'

export interface ContestRecord {
  id: string
  event_id: string
  contest_url: string | null
  title: string
  description: string | null
  starts_at: string
  status: ContestStatus
}

export interface AdminContestRecord extends ContestRecord {
  eventTitle: string
  eventSlug: string
}

export interface EventSummary {
  id: string
  slug: string
  title: string
  description: string | null
  is_registration_open: boolean
  created_by: string
  created_at: string
  registrationStatus: RegistrationStatus | null
}

export interface EventDetail extends EventSummary {
  cf_group_url: string | null
  whatsapp_group_url: string | null
  upcomingContests: ContestRecord[]
  pastContests: ContestRecord[]
}

interface RawEventRow {
  id: string
  slug: string
  title: string
  description: string | null
  cf_group_url: string | null
  whatsapp_group_url: string | null
  is_registration_open: boolean
  created_by: string
  created_at: string
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const IST_DATE_TIME_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
})

/**
 * Formats an ISO timestamp deterministically in IST so server and client HTML always match.
 */
export function formatContestDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  return `${IST_DATE_TIME_FORMATTER.format(date)} IST`
}

/**
 * Converts a title or input string into a URL-safe lowercase slug.
 */
export function normalizeSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Validates that a slug uses lowercase alphanumeric segments separated by hyphens.
 */
export function isValidSlug(slug: string): boolean {
  return slug.length >= 2 && slug.length <= 80 && SLUG_PATTERN.test(slug)
}

/**
 * Validates an optional HTTP/HTTPS URL string.
 */
export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * Validates that a value is a supported contest status.
 */
export function isValidContestStatus(value: unknown): value is ContestStatus {
  return value === 'upcoming' || value === 'past' || value === 'cancelled'
}

/**
 * Loads all events (without invite URLs) along with the given user's registration status.
 */
export async function getEventsForUser(userId: string): Promise<EventSummary[]> {
  const admin = createAdminClient()

  const [{ data: events, error: eventsError }, { data: registrations, error: regError }] =
    await Promise.all([
      admin
        .from('events')
        .select('id, slug, title, description, is_registration_open, created_by, created_at')
        .order('created_at', { ascending: false }),
      admin
        .from('event_registrations')
        .select('event_id, status')
        .eq('user_id', userId),
    ])

  if (eventsError) {
    throw new Error(`Failed to load events: ${eventsError.message}`)
  }
  if (regError) {
    throw new Error(`Failed to load registrations: ${regError.message}`)
  }

  const statusByEventId = new Map<string, RegistrationStatus>(
    (registrations ?? []).map((row) => [row.event_id as string, row.status as RegistrationStatus])
  )

  return (events ?? []).map((event) => ({
    id: event.id as string,
    slug: event.slug as string,
    title: event.title as string,
    description: (event.description as string | null) ?? null,
    is_registration_open: Boolean(event.is_registration_open),
    created_by: event.created_by as string,
    created_at: event.created_at as string,
    registrationStatus: statusByEventId.get(event.id as string) ?? null,
  }))
}

/**
 * Loads a single event by slug. Invite links and contests are returned ONLY if registered.
 */
export async function getEventDetailForUser(
  slug: string,
  userId: string
): Promise<EventDetail | null> {
  const admin = createAdminClient()

  const { data: event, error: eventError } = await admin
    .from('events')
    .select(
      'id, slug, title, description, cf_group_url, whatsapp_group_url, is_registration_open, created_by, created_at'
    )
    .eq('slug', slug)
    .maybeSingle<RawEventRow>()

  if (eventError) {
    throw new Error(`Failed to load event: ${eventError.message}`)
  }

  if (!event) {
    return null
  }

  const { data: registration, error: regError } = await admin
    .from('event_registrations')
    .select('status')
    .eq('event_id', event.id)
    .eq('user_id', userId)
    .maybeSingle<{ status: RegistrationStatus }>()

  if (regError) {
    throw new Error(`Failed to load registration status: ${regError.message}`)
  }

  const registrationStatus = registration?.status ?? null
  const isRegistered = registrationStatus === 'registered'

  let upcomingContests: ContestRecord[] = []
  let pastContests: ContestRecord[] = []

  if (isRegistered) {
    const { data: contests, error: contestsError } = await admin
      .from('contests')
      .select('id, event_id, contest_url, title, description, starts_at, status')
      .eq('event_id', event.id)
      .in('status', ['upcoming', 'past'])
      .order('starts_at', { ascending: true })

    if (contestsError) {
      throw new Error(`Failed to load contests: ${contestsError.message}`)
    }

    const typedContests = (contests ?? []) as ContestRecord[]
    upcomingContests = typedContests.filter((contest) => contest.status === 'upcoming')
    pastContests = typedContests
      .filter((contest) => contest.status === 'past')
      .sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime())
  }

  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    description: event.description,
    is_registration_open: event.is_registration_open,
    created_by: event.created_by,
    created_at: event.created_at,
    registrationStatus,
    cf_group_url: isRegistered ? event.cf_group_url : null,
    whatsapp_group_url: isRegistered ? event.whatsapp_group_url : null,
    upcomingContests,
    pastContests,
  }
}

/**
 * Loads all contests with their parent event metadata for the /admin management view.
 */
export async function getContestsForAdmin(
  events: EventSummary[]
): Promise<AdminContestRecord[]> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('contests')
    .select('id, event_id, contest_url, title, description, starts_at, status')
    .order('starts_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to load contests: ${error.message}`)
  }

  const eventById = new Map(events.map((event) => [event.id, event]))

  return ((data ?? []) as ContestRecord[]).map((contest) => {
    const parent = eventById.get(contest.event_id)
    return {
      ...contest,
      eventTitle: parent?.title ?? 'Unknown Event',
      eventSlug: parent?.slug ?? '',
    }
  })
}

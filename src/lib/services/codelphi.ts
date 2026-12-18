import { normalizeSlug } from '@/lib/format'
import { isValidHttpUrl, isValidSlug } from '@/lib/services/events'
import { createAdminClient } from '@/lib/supabase/admin'
import type {
  ArticleBlock,
  ArticleCalloutTone,
  ArticlePractice,
  ArticleReference,
  ArticleSection,
  CodelphiArticle,
  CodelphiIssueSummary,
  CodelphiNeighbours,
  CodelphiStatus,
} from '@/types/codelphi'

interface RawCodelphiSummaryRow {
  id: string
  slug: string
  issue_number: number | null
  title: string
  summary: string | null
  topics: string[] | null
  reading_minutes: number
  status: CodelphiStatus
  published_at: string | null
  updated_at: string
}

interface RawCodelphiFullRow extends RawCodelphiSummaryRow {
  dek: string | null
  tldr: unknown
  prerequisites: string | null
  sections: unknown
  practice: unknown
  article_references: unknown
  closing: string | null
  created_by: string
  updated_by: string | null
  created_at: string
}

export interface CodelphiWriteInput {
  slug: string
  issueNumber: number | null
  title: string
  summary: string | null
  dek: string | null
  topics: string[]
  readingMinutes: number
  status: CodelphiStatus
  tldr: string[]
  prerequisites: string | null
  sections: ArticleSection[]
  practice: ArticlePractice[]
  references: ArticleReference[]
  closing: string | null
}

export class CodelphiActionError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

const VALID_TONES = new Set<ArticleCalloutTone>(['insight', 'pitfall', 'note'])

const SUMMARY_COLUMNS =
  'id, slug, issue_number, title, summary, topics, reading_minutes, status, published_at, updated_at'

const FULL_COLUMNS = `${SUMMARY_COLUMNS}, dek, tldr, prerequisites, sections, practice, article_references, closing, created_by, updated_by, created_at`

function mapSummary(row: RawCodelphiSummaryRow): CodelphiIssueSummary {
  return {
    id: row.id,
    slug: row.slug,
    issueNumber: row.issue_number,
    title: row.title,
    summary: row.summary,
    topics: Array.isArray(row.topics) ? row.topics : [],
    readingMinutes: row.reading_minutes,
    status: row.status,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
  }
}

function mapFullArticle(row: RawCodelphiFullRow): CodelphiArticle {
  return {
    ...mapSummary(row),
    dek: row.dek,
    tldr: Array.isArray(row.tldr) ? (row.tldr as string[]) : [],
    prerequisites: row.prerequisites,
    sections: Array.isArray(row.sections) ? (row.sections as ArticleSection[]) : [],
    practice: Array.isArray(row.practice) ? (row.practice as ArticlePractice[]) : [],
    references: Array.isArray(row.article_references)
      ? (row.article_references as ArticleReference[])
      : [],
    closing: row.closing,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    createdAt: row.created_at,
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function optionalTrimmedString(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function requireNonEmptyString(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new CodelphiActionError(`${label} must be a non-empty string.`)
  }
  return value.trim()
}

function validateBlock(raw: unknown, sectionIdx: number, blockIdx: number): ArticleBlock {
  if (!isPlainObject(raw) || typeof raw.type !== 'string') {
    throw new CodelphiActionError(
      `Section ${sectionIdx + 1}, block ${blockIdx + 1} must be an object with a "type".`
    )
  }

  const loc = `Section ${sectionIdx + 1}, block ${blockIdx + 1}`

  switch (raw.type) {
    case 'paragraph':
    case 'heading':
      return {
        type: raw.type,
        text: requireNonEmptyString(raw.text, `${loc} text`),
      }

    case 'list': {
      if (!Array.isArray(raw.items) || raw.items.length === 0) {
        throw new CodelphiActionError(`${loc} (list) must have a non-empty "items" array.`)
      }
      const items = raw.items.map((item, idx) =>
        requireNonEmptyString(item, `${loc} item ${idx + 1}`)
      )
      return {
        type: 'list',
        ordered: Boolean(raw.ordered),
        items,
      }
    }

    case 'callout': {
      const tone = raw.tone
      if (typeof tone !== 'string' || !VALID_TONES.has(tone as ArticleCalloutTone)) {
        throw new CodelphiActionError(`${loc} (callout) tone must be insight, pitfall, or note.`)
      }
      return {
        type: 'callout',
        tone: tone as ArticleCalloutTone,
        title: optionalTrimmedString(raw.title) ?? undefined,
        text: requireNonEmptyString(raw.text, `${loc} text`),
      }
    }

    case 'steps': {
      if (!Array.isArray(raw.items) || raw.items.length === 0) {
        throw new CodelphiActionError(`${loc} (steps) must have a non-empty "items" array.`)
      }
      const items = raw.items.map((item, idx) => {
        if (!isPlainObject(item)) {
          throw new CodelphiActionError(`${loc} step ${idx + 1} must be an object.`)
        }
        return {
          title: requireNonEmptyString(item.title, `${loc} step ${idx + 1} title`),
          detail: requireNonEmptyString(item.detail, `${loc} step ${idx + 1} detail`),
        }
      })
      return { type: 'steps', items }
    }

    case 'table': {
      if (!Array.isArray(raw.headers) || raw.headers.length === 0) {
        throw new CodelphiActionError(`${loc} (table) must have a non-empty "headers" array.`)
      }
      if (!Array.isArray(raw.rows)) {
        throw new CodelphiActionError(`${loc} (table) must have a "rows" array.`)
      }
      const headers = raw.headers.map((header, idx) =>
        requireNonEmptyString(header, `${loc} header ${idx + 1}`)
      )
      const rows = raw.rows.map((row, rowIdx) => {
        if (!Array.isArray(row)) {
          throw new CodelphiActionError(`${loc} row ${rowIdx + 1} must be an array.`)
        }
        return row.map((cell) => (cell === null || cell === undefined ? '' : String(cell)))
      })
      return {
        type: 'table',
        caption: optionalTrimmedString(raw.caption) ?? undefined,
        headers,
        rows,
      }
    }

    case 'code': {
      if (typeof raw.code !== 'string' || raw.code.length === 0) {
        throw new CodelphiActionError(`${loc} (code) must have a non-empty "code" string.`)
      }
      return {
        type: 'code',
        language: optionalTrimmedString(raw.language) ?? undefined,
        title: optionalTrimmedString(raw.title) ?? undefined,
        caption: optionalTrimmedString(raw.caption) ?? undefined,
        code: raw.code,
      }
    }

    case 'figure': {
      if (!isPlainObject(raw.figure)) {
        throw new CodelphiActionError(`${loc} (figure) must include a "figure" object.`)
      }
      return {
        type: 'figure',
        figure: {
          id: requireNonEmptyString(raw.figure.id, `${loc} figure.id`),
          alt: requireNonEmptyString(raw.figure.alt, `${loc} figure.alt`),
          caption: optionalTrimmedString(raw.figure.caption) ?? undefined,
        },
      }
    }

    case 'image': {
      const url = requireNonEmptyString(raw.url, `${loc} image url`)
      if (!isValidHttpUrl(url)) {
        throw new CodelphiActionError(`${loc} image url must be a valid http(s) URL.`)
      }
      return {
        type: 'image',
        url,
        alt: requireNonEmptyString(raw.alt, `${loc} image alt`),
        caption: optionalTrimmedString(raw.caption) ?? undefined,
      }
    }

    case 'quote':
      return {
        type: 'quote',
        text: requireNonEmptyString(raw.text, `${loc} quote text`),
        attribution: optionalTrimmedString(raw.attribution) ?? undefined,
      }

    default:
      throw new CodelphiActionError(`${loc} has unsupported block type "${raw.type}".`)
  }
}

function validateSections(raw: unknown): ArticleSection[] {
  if (raw === undefined || raw === null) return []
  if (!Array.isArray(raw)) {
    throw new CodelphiActionError('Sections must be an array.')
  }

  return raw.map((section, sectionIdx) => {
    if (!isPlainObject(section)) {
      throw new CodelphiActionError(`Section ${sectionIdx + 1} must be an object.`)
    }
    const title = requireNonEmptyString(section.title, `Section ${sectionIdx + 1} title`)
    const id = optionalTrimmedString(section.id) ?? (normalizeSlug(title) || `section-${sectionIdx + 1}`)
    if (!Array.isArray(section.blocks)) {
      throw new CodelphiActionError(`Section ${sectionIdx + 1} must contain a "blocks" array.`)
    }
    const blocks = section.blocks.map((block, blockIdx) =>
      validateBlock(block, sectionIdx, blockIdx)
    )
    return { id, title, blocks }
  })
}

function validatePractice(raw: unknown): ArticlePractice[] {
  if (raw === undefined || raw === null) return []
  if (!Array.isArray(raw)) {
    throw new CodelphiActionError('Practice items must be an array.')
  }

  return raw.map((item, idx) => {
    if (!isPlainObject(item)) {
      throw new CodelphiActionError(`Practice item ${idx + 1} must be an object.`)
    }
    const url = requireNonEmptyString(item.url, `Practice item ${idx + 1} URL`)
    if (!isValidHttpUrl(url)) {
      throw new CodelphiActionError(`Practice item ${idx + 1} URL must be a valid http(s) URL.`)
    }
    return {
      title: requireNonEmptyString(item.title, `Practice item ${idx + 1} title`),
      url,
      difficulty: optionalTrimmedString(item.difficulty) ?? undefined,
      note: optionalTrimmedString(item.note) ?? undefined,
    }
  })
}

function validateReferences(raw: unknown): ArticleReference[] {
  if (raw === undefined || raw === null) return []
  if (!Array.isArray(raw)) {
    throw new CodelphiActionError('References must be an array.')
  }

  return raw.map((item, idx) => {
    if (!isPlainObject(item)) {
      throw new CodelphiActionError(`Reference ${idx + 1} must be an object.`)
    }
    const url = requireNonEmptyString(item.url, `Reference ${idx + 1} URL`)
    if (!isValidHttpUrl(url)) {
      throw new CodelphiActionError(`Reference ${idx + 1} URL must be a valid http(s) URL.`)
    }
    return {
      title: requireNonEmptyString(item.title, `Reference ${idx + 1} title`),
      url,
      note: optionalTrimmedString(item.note) ?? undefined,
    }
  })
}

export function isValidCodelphiStatus(value: unknown): value is CodelphiStatus {
  return value === 'draft' || value === 'published'
}

/**
 * Validates and normalizes an incoming Codelphi article JSON payload.
 */
export function validateCodelphiPayload(raw: unknown): CodelphiWriteInput {
  if (!isPlainObject(raw)) {
    throw new CodelphiActionError('Invalid request body.')
  }

  const title = requireNonEmptyString(raw.title, 'Article title')
  if (title.length < 3 || title.length > 160) {
    throw new CodelphiActionError('Article title must be between 3 and 160 characters.')
  }

  const rawSlug = typeof raw.slug === 'string' ? raw.slug.trim() : ''
  const slug = normalizeSlug(rawSlug || title)
  if (!isValidSlug(slug)) {
    throw new CodelphiActionError(
      'Slug must be 2–80 characters using lowercase letters, numbers, and hyphens.'
    )
  }

  let issueNumber: number | null = null
  if (raw.issueNumber !== undefined && raw.issueNumber !== null && raw.issueNumber !== '') {
    const parsedIssue = Number(raw.issueNumber)
    if (!Number.isInteger(parsedIssue) || parsedIssue < 1) {
      throw new CodelphiActionError('Issue number must be a positive integer.')
    }
    issueNumber = parsedIssue
  }

  const status = raw.status ?? 'draft'
  if (!isValidCodelphiStatus(status)) {
    throw new CodelphiActionError('Status must be either "draft" or "published".')
  }

  const rawMinutes =
    raw.readingMinutes === undefined || raw.readingMinutes === null || raw.readingMinutes === ''
      ? 5
      : Number(raw.readingMinutes)
  if (!Number.isInteger(rawMinutes) || rawMinutes < 1 || rawMinutes > 180) {
    throw new CodelphiActionError('Reading minutes must be an integer between 1 and 180.')
  }

  let topics: string[] = []
  if (Array.isArray(raw.topics)) {
    topics = raw.topics
      .map((topic) => (typeof topic === 'string' ? topic.trim() : ''))
      .filter(Boolean)
  } else if (typeof raw.topics === 'string') {
    topics = raw.topics
      .split(',')
      .map((topic) => topic.trim())
      .filter(Boolean)
  }
  topics = Array.from(new Set(topics))

  let tldr: string[] = []
  if (Array.isArray(raw.tldr)) {
    tldr = raw.tldr
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean)
  }

  const sections = validateSections(raw.sections)
  const practice = validatePractice(raw.practice)
  const references = validateReferences(raw.references)

  if (status === 'published' && sections.length === 0) {
    throw new CodelphiActionError('Add at least one section before publishing an article.')
  }

  return {
    slug,
    issueNumber,
    title,
    summary: optionalTrimmedString(raw.summary),
    dek: optionalTrimmedString(raw.dek),
    topics,
    readingMinutes: rawMinutes,
    status,
    tldr,
    prerequisites: optionalTrimmedString(raw.prerequisites),
    sections,
    practice,
    references,
    closing: optionalTrimmedString(raw.closing),
  }
}

/**
 * Loads published Codelphi issues for the public archive page (newest issue first).
 */
export async function getPublishedCodelphiIssues(): Promise<CodelphiIssueSummary[]> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('codelphi_issues')
    .select(SUMMARY_COLUMNS)
    .eq('status', 'published')
    .order('issue_number', { ascending: false, nullsFirst: false })
    .order('published_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to load Codelphi issues: ${error.message}`)
  }

  return ((data ?? []) as RawCodelphiSummaryRow[]).map(mapSummary)
}

/**
 * Loads all Codelphi issues (both draft and published) for the /admin workspace.
 */
export async function getAllCodelphiIssuesForAdmin(): Promise<CodelphiIssueSummary[]> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('codelphi_issues')
    .select(SUMMARY_COLUMNS)
    .order('updated_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to load Codelphi issues for admin: ${error.message}`)
  }

  return ((data ?? []) as RawCodelphiSummaryRow[]).map(mapSummary)
}

/**
 * Loads a single full Codelphi article by slug. Drafts are hidden unless includeDrafts is true.
 */
export async function getCodelphiArticleBySlug(
  slug: string,
  includeDrafts = false
): Promise<CodelphiArticle | null> {
  const admin = createAdminClient()
  let query = admin.from('codelphi_issues').select(FULL_COLUMNS).eq('slug', slug)

  if (!includeDrafts) {
    query = query.eq('status', 'published')
  }

  const { data, error } = await query.maybeSingle<RawCodelphiFullRow>()

  if (error) {
    throw new Error(`Failed to load Codelphi article: ${error.message}`)
  }

  return data ? mapFullArticle(data) : null
}

/**
 * Loads a single full Codelphi article by UUID (used when editing in /admin).
 */
export async function getCodelphiArticleById(id: string): Promise<CodelphiArticle | null> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('codelphi_issues')
    .select(FULL_COLUMNS)
    .eq('id', id)
    .maybeSingle<RawCodelphiFullRow>()

  if (error) {
    throw new Error(`Failed to load Codelphi article: ${error.message}`)
  }

  return data ? mapFullArticle(data) : null
}

/**
 * Loads adjacent published issues (newer and older) for article footer navigation.
 */
export async function getCodelphiNeighbours(
  issueNumber: number | null
): Promise<CodelphiNeighbours> {
  if (issueNumber === null) {
    return { previous: null, next: null }
  }

  const admin = createAdminClient()

  const [{ data: newer }, { data: older }] = await Promise.all([
    admin
      .from('codelphi_issues')
      .select('slug, title, issue_number')
      .eq('status', 'published')
      .gt('issue_number', issueNumber)
      .order('issue_number', { ascending: true })
      .limit(1)
      .maybeSingle<{ slug: string; title: string; issue_number: number | null }>(),
    admin
      .from('codelphi_issues')
      .select('slug, title, issue_number')
      .eq('status', 'published')
      .lt('issue_number', issueNumber)
      .order('issue_number', { ascending: false })
      .limit(1)
      .maybeSingle<{ slug: string; title: string; issue_number: number | null }>(),
  ])

  return {
    previous: newer
      ? { slug: newer.slug, title: newer.title, issueNumber: newer.issue_number }
      : null,
    next: older
      ? { slug: older.slug, title: older.title, issueNumber: older.issue_number }
      : null,
  }
}

function mapUniqueConstraintError(message: string, slug: string, issueNumber: number | null) {
  if (message.includes('codelphi_issues_published_issue_number_key')) {
    return `Issue #${issueNumber} is already used by another published Codelphi article.`
  }
  return `An article with slug "${slug}" already exists.`
}

/**
 * Creates a new Codelphi issue as draft or published.
 */
export async function createCodelphiArticle(
  input: CodelphiWriteInput,
  userId: string
): Promise<CodelphiArticle> {
  const admin = createAdminClient()
  const now = new Date().toISOString()

  const { data, error } = await admin
    .from('codelphi_issues')
    .insert({
      slug: input.slug,
      issue_number: input.issueNumber,
      title: input.title,
      summary: input.summary,
      dek: input.dek,
      topics: input.topics,
      reading_minutes: input.readingMinutes,
      status: input.status,
      tldr: input.tldr,
      prerequisites: input.prerequisites,
      sections: input.sections,
      practice: input.practice,
      article_references: input.references,
      closing: input.closing,
      published_at: input.status === 'published' ? now : null,
      created_by: userId,
      updated_by: userId,
    })
    .select(FULL_COLUMNS)
    .single<RawCodelphiFullRow>()

  if (error) {
    if (error.code === '23505') {
      throw new CodelphiActionError(
        mapUniqueConstraintError(error.message, input.slug, input.issueNumber),
        409
      )
    }
    throw new Error(`Failed to create Codelphi article: ${error.message}`)
  }

  return mapFullArticle(data)
}

/**
 * Updates an existing Codelphi article's content and status.
 */
export async function updateCodelphiArticle(
  id: string,
  input: CodelphiWriteInput,
  userId: string
): Promise<{ previousSlug: string; article: CodelphiArticle }> {
  const existing = await getCodelphiArticleById(id)
  if (!existing) {
    throw new CodelphiActionError('Codelphi article not found.', 404)
  }

  const admin = createAdminClient()
  const publishedAt =
    input.status === 'published' ? existing.publishedAt ?? new Date().toISOString() : null

  const { data, error } = await admin
    .from('codelphi_issues')
    .update({
      slug: input.slug,
      issue_number: input.issueNumber,
      title: input.title,
      summary: input.summary,
      dek: input.dek,
      topics: input.topics,
      reading_minutes: input.readingMinutes,
      status: input.status,
      tldr: input.tldr,
      prerequisites: input.prerequisites,
      sections: input.sections,
      practice: input.practice,
      article_references: input.references,
      closing: input.closing,
      published_at: publishedAt,
      updated_by: userId,
    })
    .eq('id', id)
    .select(FULL_COLUMNS)
    .single<RawCodelphiFullRow>()

  if (error) {
    if (error.code === '23505') {
      throw new CodelphiActionError(
        mapUniqueConstraintError(error.message, input.slug, input.issueNumber),
        409
      )
    }
    throw new Error(`Failed to update Codelphi article: ${error.message}`)
  }

  return {
    previousSlug: existing.slug,
    article: mapFullArticle(data),
  }
}

/**
 * Publishes a draft or reverts a published Codelphi article back to draft.
 */
export async function setCodelphiStatus(
  id: string,
  status: CodelphiStatus,
  userId: string
): Promise<CodelphiArticle> {
  const existing = await getCodelphiArticleById(id)
  if (!existing) {
    throw new CodelphiActionError('Codelphi article not found.', 404)
  }

  if (status === 'published' && existing.sections.length === 0) {
    throw new CodelphiActionError(
      'Add at least one section before publishing this article.',
      400
    )
  }

  const admin = createAdminClient()
  const publishedAt =
    status === 'published' ? existing.publishedAt ?? new Date().toISOString() : null

  const { data, error } = await admin
    .from('codelphi_issues')
    .update({
      status,
      published_at: publishedAt,
      updated_by: userId,
    })
    .eq('id', id)
    .select(FULL_COLUMNS)
    .single<RawCodelphiFullRow>()

  if (error) {
    if (error.code === '23505') {
      throw new CodelphiActionError(
        mapUniqueConstraintError(error.message, existing.slug, existing.issueNumber),
        409
      )
    }
    throw new Error(`Failed to update article status: ${error.message}`)
  }

  return mapFullArticle(data)
}

/**
 * Permanently deletes a Codelphi article.
 */
export async function deleteCodelphiArticle(id: string): Promise<{ slug: string }> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('codelphi_issues')
    .delete()
    .eq('id', id)
    .select('slug')
    .maybeSingle<{ slug: string }>()

  if (error) {
    throw new Error(`Failed to delete Codelphi article: ${error.message}`)
  }
  if (!data) {
    throw new CodelphiActionError('Codelphi article not found.', 404)
  }

  return data
}

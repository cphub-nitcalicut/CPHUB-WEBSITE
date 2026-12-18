export type CodelphiStatus = 'draft' | 'published'

export type ArticleCalloutTone = 'insight' | 'pitfall' | 'note'

export type ArticleBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'callout'; tone: ArticleCalloutTone; title?: string; text: string }
  | { type: 'steps'; items: Array<{ title: string; detail: string }> }
  | { type: 'table'; caption?: string; headers: string[]; rows: string[][] }
  | { type: 'code'; language?: string; title?: string; caption?: string; code: string }
  | { type: 'figure'; figure: { id: string; alt: string; caption?: string } }
  | { type: 'image'; url: string; alt: string; caption?: string }
  | { type: 'quote'; text: string; attribution?: string }

export interface ArticleSection {
  id: string
  title: string
  blocks: ArticleBlock[]
}

export interface ArticlePractice {
  title: string
  url: string
  difficulty?: string
  note?: string
}

export interface ArticleReference {
  title: string
  url: string
  note?: string
}

export interface CodelphiIssueSummary {
  id: string
  slug: string
  issueNumber: number | null
  title: string
  summary: string | null
  topics: string[]
  readingMinutes: number
  status: CodelphiStatus
  publishedAt: string | null
  updatedAt: string
}

export interface CodelphiArticle extends CodelphiIssueSummary {
  dek: string | null
  tldr: string[]
  prerequisites: string | null
  sections: ArticleSection[]
  practice: ArticlePractice[]
  references: ArticleReference[]
  closing: string | null
  createdBy: string
  updatedBy: string | null
  createdAt: string
}

export interface CodelphiNeighbour {
  slug: string
  title: string
  issueNumber: number | null
}

export interface CodelphiNeighbours {
  previous: CodelphiNeighbour | null
  next: CodelphiNeighbour | null
}

import { normalizeSlug } from '@/lib/format'
import type { ArticleBlock, ArticleSection } from '@/types/codelphi'

export const BLOCK_TYPE_OPTIONS: Array<{ type: ArticleBlock['type']; label: string }> = [
  { type: 'paragraph', label: 'Paragraph' },
  { type: 'heading', label: 'Subheading' },
  { type: 'list', label: 'List' },
  { type: 'callout', label: 'Callout' },
  { type: 'steps', label: 'Steps' },
  { type: 'table', label: 'Table' },
  { type: 'code', label: 'Code' },
  { type: 'image', label: 'Image' },
  { type: 'quote', label: 'Quote' },
  { type: 'figure', label: 'Figure ID' },
]

export const BLOCK_LABEL_BY_TYPE: Record<ArticleBlock['type'], string> = {
  paragraph: 'Paragraph',
  heading: 'Subheading',
  list: 'List',
  callout: 'Callout',
  steps: 'Steps',
  table: 'Table',
  code: 'Code Block',
  image: 'Image',
  quote: 'Quote',
  figure: 'Custom Figure',
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length || from === to) return items
  const copy = [...items]
  const [moved] = copy.splice(from, 1)
  copy.splice(to, 0, moved)
  return copy
}

export function removeItem<T>(items: T[], index: number): T[] {
  return items.filter((_, i) => i !== index)
}

export function replaceItem<T>(items: T[], index: number, next: T): T[] {
  return items.map((item, i) => (i === index ? next : item))
}

export function createEmptyBlock(type: ArticleBlock['type']): ArticleBlock {
  switch (type) {
    case 'paragraph':
      return { type: 'paragraph', text: '' }
    case 'heading':
      return { type: 'heading', text: '' }
    case 'list':
      return { type: 'list', ordered: false, items: [''] }
    case 'callout':
      return { type: 'callout', tone: 'insight', title: '', text: '' }
    case 'steps':
      return { type: 'steps', items: [{ title: '', detail: '' }] }
    case 'table':
      return {
        type: 'table',
        caption: '',
        headers: ['Column 1', 'Column 2'],
        rows: [['', '']],
      }
    case 'code':
      return { type: 'code', language: 'cpp', title: '', caption: '', code: '' }
    case 'image':
      return { type: 'image', url: '', alt: '', caption: '' }
    case 'figure':
      return { type: 'figure', figure: { id: '', alt: '', caption: '' } }
    case 'quote':
      return { type: 'quote', text: '', attribution: '' }
  }
}

export function createEmptySection(index: number): ArticleSection {
  const title = `Section ${index + 1}`
  return {
    id: normalizeSlug(title) || `section-${index + 1}`,
    title,
    blocks: [{ type: 'paragraph', text: '' }],
  }
}

/**
 * Wraps the currently selected text in a textarea with inline formatting tokens (**, *, `).
 */
export function applyInlineWrapper(
  textarea: HTMLTextAreaElement,
  currentValue: string,
  wrapper: string
): { value: string; selectionStart: number; selectionEnd: number } {
  const start = textarea.selectionStart ?? currentValue.length
  const end = textarea.selectionEnd ?? currentValue.length
  const selected = currentValue.slice(start, end) || 'text'
  const nextValue =
    currentValue.slice(0, start) + wrapper + selected + wrapper + currentValue.slice(end)

  return {
    value: nextValue,
    selectionStart: start + wrapper.length,
    selectionEnd: start + wrapper.length + selected.length,
  }
}

/**
 * Uploads an image file to /api/codelphi/upload and returns its public Supabase Storage URL.
 */
export async function uploadCodelphiImageFile(file: File, slugHint: string): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)
  if (slugHint.trim()) {
    formData.append('slug', slugHint.trim())
  }

  const response = await fetch('/api/codelphi/upload', {
    method: 'POST',
    body: formData,
  })

  const data = (await response.json()) as { url?: string; error?: string }
  if (!response.ok || !data.url) {
    throw new Error(data.error ?? 'Failed to upload image.')
  }

  return data.url
}

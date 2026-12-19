'use client'

import { useRef, useState } from 'react'
import { BlockEditor } from '@/components/codelphi-editor/block-editor'
import {
  BLOCK_TYPE_OPTIONS,
  createEmptyBlock,
  moveItem,
  removeItem,
  replaceItem,
  uploadCodelphiImageFile,
} from '@/components/codelphi-editor/helpers'
import { normalizeSlug } from '@/lib/format'
import type { ArticleBlock, ArticleSection } from '@/types/codelphi'

interface SectionEditorProps {
  section: ArticleSection
  index: number
  total: number
  slugHint: string
  onChange: (next: ArticleSection) => void
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
}

/**
 * Visual editor card for one ArticleSection containing reorderable blocks and quick image upload.
 */
export function SectionEditor({
  section,
  index,
  total,
  slugHint,
  onChange,
  onMove,
  onRemove,
}: SectionEditorProps) {
  const [isUploadingQuickImage, setIsUploadingQuickImage] = useState(false)
  const [quickUploadError, setQuickUploadError] = useState<string | null>(null)
  const quickImageInputRef = useRef<HTMLInputElement>(null)

  const handleTitleChange = (nextTitle: string) => {
    const autoCurrent = normalizeSlug(section.title) || `section-${index + 1}`
    const shouldSyncId = !section.id || section.id === autoCurrent
    onChange({
      ...section,
      title: nextTitle,
      id: shouldSyncId ? normalizeSlug(nextTitle) || `section-${index + 1}` : section.id,
    })
  }

  const handleAddBlock = (type: ArticleBlock['type']) => {
    if (type === 'image') {
      quickImageInputRef.current?.click()
      return
    }
    onChange({
      ...section,
      blocks: [...section.blocks, createEmptyBlock(type)],
    })
  }

  const handleQuickImageSelected = async (file: File | null) => {
    if (!file) return
    setIsUploadingQuickImage(true)
    setQuickUploadError(null)

    try {
      const publicUrl = await uploadCodelphiImageFile(file, slugHint)
      const fallbackAlt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')
      onChange({
        ...section,
        blocks: [
          ...section.blocks,
          {
            type: 'image',
            url: publicUrl,
            alt: fallbackAlt || 'Article diagram',
            caption: '',
          },
        ],
      })
    } catch (err) {
      setQuickUploadError(err instanceof Error ? err.message : 'Image upload failed.')
    } finally {
      setIsUploadingQuickImage(false)
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-slate-700/80 bg-slate-950/75 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-400">
              Section {index + 1} Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Why Bitmasks Work"
              value={section.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400">Anchor ID</label>
            <input
              type="text"
              placeholder="section-id"
              value={section.id}
              onChange={(e) => {
                onChange({ ...section, id: e.target.value })
              }}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-300 placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-1 pt-5">
          <button
            type="button"
            title="Move section up"
            disabled={index === 0}
            onClick={() => onMove(index, index - 1)}
            className="cursor-pointer rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40"
          >
            ↑
          </button>
          <button
            type="button"
            title="Move section down"
            disabled={index === total - 1}
            onClick={() => onMove(index, index + 1)}
            className="cursor-pointer rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40"
          >
            ↓
          </button>
          <button
            type="button"
            disabled={total <= 1}
            onClick={() => onRemove(index)}
            className="cursor-pointer rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-40"
          >
            Remove Section
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {section.blocks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-800 py-5 text-center text-xs text-slate-500">
            No blocks in this section yet. Add one below.
          </p>
        ) : (
          section.blocks.map((block, blockIdx) => (
            <BlockEditor
              key={blockIdx}
              block={block}
              index={blockIdx}
              total={section.blocks.length}
              slugHint={slugHint}
              onChange={(nextBlock) =>
                onChange({
                  ...section,
                  blocks: replaceItem(section.blocks, blockIdx, nextBlock),
                })
              }
              onMove={(from, to) =>
                onChange({
                  ...section,
                  blocks: moveItem(section.blocks, from, to),
                })
              }
              onRemove={(idx) =>
                onChange({
                  ...section,
                  blocks: removeItem(section.blocks, idx),
                })
              }
            />
          ))
        )}
      </div>

      <input
        ref={quickImageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          void handleQuickImageSelected(e.target.files?.[0] ?? null)
          e.target.value = ''
        }}
      />

      {quickUploadError ? (
        <p role="alert" className="text-xs text-red-300">
          {quickUploadError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-3">
        <span className="mr-1 text-[11px] font-medium text-slate-400">Add block:</span>
        {BLOCK_TYPE_OPTIONS.map((opt) => (
          <button
            key={opt.type}
            type="button"
            disabled={opt.type === 'image' && isUploadingQuickImage}
            onClick={() => handleAddBlock(opt.type)}
            className="cursor-pointer rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-indigo-400 hover:bg-slate-800 disabled:opacity-50"
          >
            {opt.type === 'image' && isUploadingQuickImage
              ? 'Uploading...'
              : `+ ${opt.label}`}
          </button>
        ))}
      </div>
    </div>
  )
}

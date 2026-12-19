'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import {
  applyInlineWrapper,
  BLOCK_LABEL_BY_TYPE,
  moveItem,
  removeItem,
  replaceItem,
  uploadCodelphiImageFile,
} from '@/components/codelphi-editor/helpers'
import type { ArticleBlock, ArticleCalloutTone } from '@/types/codelphi'

interface BlockEditorProps {
  block: ArticleBlock
  index: number
  total: number
  slugHint: string
  onChange: (next: ArticleBlock) => void
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
}

const CODE_LANGUAGES = ['cpp', 'python', 'java', 'ts', 'js', 'bash', 'sql', 'text']

function BlockHeader({
  label,
  index,
  total,
  onMove,
  onRemove,
}: {
  label: string
  index: number
  total: number
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
      <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-indigo-300">
        {label}
      </span>

      <div className="flex items-center gap-1">
        <button
          type="button"
          title="Move block up"
          disabled={index === 0}
          onClick={() => onMove(index, index - 1)}
          className="cursor-pointer rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          ↑
        </button>
        <button
          type="button"
          title="Move block down"
          disabled={index === total - 1}
          onClick={() => onMove(index, index + 1)}
          className="cursor-pointer rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          ↓
        </button>
        <button
          type="button"
          title="Delete block"
          onClick={() => onRemove(index)}
          className="cursor-pointer rounded border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[11px] text-red-300 hover:bg-red-500/20"
        >
          Delete
        </button>
      </div>
    </div>
  )
}

function ImageBlockEditor({
  block,
  slugHint,
  onChange,
}: {
  block: Extract<ArticleBlock, { type: 'image' }>
  slugHint: string
  onChange: (next: ArticleBlock) => void
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const handleFiles = async (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return

    setIsUploading(true)
    setUploadError(null)
    try {
      const publicUrl = await uploadCodelphiImageFile(file, slugHint)
      const fallbackAlt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')
      onChange({
        ...block,
        url: publicUrl,
        alt: block.alt || fallbackAlt || 'Article diagram',
      })
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed.')
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div
      className="space-y-3"
      onPaste={(e) => {
        const pastedImage = Array.from(e.clipboardData.files).find((file) =>
          file.type.startsWith('image/')
        )
        if (pastedImage) {
          e.preventDefault()
          const dt = new DataTransfer()
          dt.items.add(pastedImage)
          void handleFiles(dt.files)
        }
      }}
    >
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragging(false)
          void handleFiles(e.dataTransfer.files)
        }}
        className={`rounded-xl border border-dashed p-4 text-center transition ${
          isDragging
            ? 'border-indigo-400 bg-indigo-500/10'
            : 'border-slate-700 bg-slate-950/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            void handleFiles(e.target.files)
            e.target.value = ''
          }}
        />

        {block.url ? (
          <div className="space-y-3">
            <Image
              src={block.url}
              alt={block.alt || 'Uploaded preview'}
              width={800}
              height={450}
              unoptimized
              className="mx-auto max-h-60 w-auto rounded-lg border border-slate-800 object-contain"
            />
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
              >
                {isUploading ? 'Uploading...' : 'Replace Image'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2 py-2">
            <p className="text-xs text-slate-300">
              {isUploading
                ? 'Uploading image to Supabase Storage...'
                : 'Drag & drop, paste (Ctrl+V), or choose an image (PNG, JPG, WebP, GIF · max 5 MB)'}
            </p>
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer rounded-lg bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400 disabled:opacity-50"
            >
              {isUploading ? 'Uploading...' : 'Choose Image'}
            </button>
          </div>
        )}
      </div>

      {uploadError ? (
        <p role="alert" className="text-xs text-red-300">
          {uploadError}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          type="text"
          placeholder="Alt text (required) *"
          value={block.alt}
          onChange={(e) => onChange({ ...block, alt: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
        />
        <input
          type="text"
          placeholder="Caption (optional)"
          value={block.caption ?? ''}
          onChange={(e) => onChange({ ...block, caption: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
        />
      </div>

      <input
        type="url"
        placeholder="Image URL (auto-filled after upload, or paste https://...)"
        value={block.url}
        onChange={(e) => onChange({ ...block, url: e.target.value })}
        className="w-full rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-1.5 font-mono text-[11px] text-slate-300 placeholder:text-slate-600 focus:border-indigo-400 focus:outline-none"
      />
    </div>
  )
}

/**
 * Interactive visual editor for a single ArticleBlock.
 */
export function BlockEditor({
  block,
  index,
  total,
  slugHint,
  onChange,
  onMove,
  onRemove,
}: BlockEditorProps) {
  const paragraphRef = useRef<HTMLTextAreaElement>(null)

  const handleWrapFormat = (wrapper: string) => {
    if (block.type !== 'paragraph' || !paragraphRef.current) return
    const textarea = paragraphRef.current
    const formatted = applyInlineWrapper(textarea, block.text, wrapper)
    onChange({ ...block, text: formatted.value })
    requestAnimationFrame(() => {
      textarea.focus()
      textarea.setSelectionRange(formatted.selectionStart, formatted.selectionEnd)
    })
  }

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/90 p-4">
      <BlockHeader
        label={BLOCK_LABEL_BY_TYPE[block.type]}
        index={index}
        total={total}
        onMove={onMove}
        onRemove={onRemove}
      />

      {block.type === 'paragraph' ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleWrapFormat('**')}
              className="cursor-pointer rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              B
            </button>
            <button
              type="button"
              onClick={() => handleWrapFormat('*')}
              className="cursor-pointer rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs italic text-slate-200 hover:bg-slate-700"
            >
              I
            </button>
            <button
              type="button"
              onClick={() => handleWrapFormat('`')}
              className="cursor-pointer rounded border border-slate-700 bg-slate-800 px-2 py-0.5 font-mono text-xs text-indigo-300 hover:bg-slate-700"
            >
              {'`code`'}
            </button>
            <span className="ml-1 text-[11px] text-slate-500">
              Select text and click to format
            </span>
          </div>

          <textarea
            ref={paragraphRef}
            rows={3}
            placeholder="Write paragraph text..."
            value={block.text}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
          />
        </div>
      ) : null}

      {block.type === 'heading' ? (
        <input
          type="text"
          placeholder="Subheading text..."
          value={block.text}
          onChange={(e) => onChange({ ...block, text: e.target.value })}
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
        />
      ) : null}

      {block.type === 'list' ? (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChange({ ...block, ordered: false })}
              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium ${
                !block.ordered
                  ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200'
                  : 'border-slate-700 bg-slate-950 text-slate-400'
              }`}
            >
              Bulleted List
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...block, ordered: true })}
              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium ${
                block.ordered
                  ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200'
                  : 'border-slate-700 bg-slate-950 text-slate-400'
              }`}
            >
              Numbered List
            </button>
          </div>

          <div className="space-y-2">
            {block.items.map((item, itemIdx) => (
              <div key={itemIdx} className="flex items-center gap-2">
                <span className="w-5 text-right font-mono text-xs text-slate-500">
                  {block.ordered ? `${itemIdx + 1}.` : '•'}
                </span>
                <input
                  type="text"
                  placeholder={`List item ${itemIdx + 1}...`}
                  value={item}
                  onChange={(e) =>
                    onChange({
                      ...block,
                      items: replaceItem(block.items, itemIdx, e.target.value),
                    })
                  }
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={itemIdx === 0}
                  onClick={() =>
                    onChange({ ...block, items: moveItem(block.items, itemIdx, itemIdx - 1) })
                  }
                  className="cursor-pointer rounded border border-slate-700 px-1.5 py-1 text-[10px] text-slate-400 hover:text-white disabled:opacity-40"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={itemIdx === block.items.length - 1}
                  onClick={() =>
                    onChange({ ...block, items: moveItem(block.items, itemIdx, itemIdx + 1) })
                  }
                  className="cursor-pointer rounded border border-slate-700 px-1.5 py-1 text-[10px] text-slate-400 hover:text-white disabled:opacity-40"
                >
                  ↓
                </button>
                <button
                  type="button"
                  disabled={block.items.length <= 1}
                  onClick={() =>
                    onChange({ ...block, items: removeItem(block.items, itemIdx) })
                  }
                  className="cursor-pointer rounded border border-red-500/30 px-1.5 py-1 text-[10px] text-red-300 hover:bg-red-500/10 disabled:opacity-40"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onChange({ ...block, items: [...block.items, ''] })}
            className="cursor-pointer text-xs font-medium text-indigo-400 hover:text-indigo-300"
          >
            + Add list item
          </button>
        </div>
      ) : null}

      {block.type === 'callout' ? (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {(['insight', 'pitfall', 'note'] as ArticleCalloutTone[]).map((tone) => (
              <button
                key={tone}
                type="button"
                onClick={() => onChange({ ...block, tone })}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium capitalize ${
                  block.tone === tone
                    ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200'
                    : 'border-slate-700 bg-slate-950 text-slate-400'
                }`}
              >
                {tone}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Callout title (optional)"
            value={block.title ?? ''}
            onChange={(e) => onChange({ ...block, title: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
          />

          <textarea
            rows={2}
            placeholder="Callout message..."
            value={block.text}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
          />
        </div>
      ) : null}

      {block.type === 'steps' ? (
        <div className="space-y-2.5">
          {block.items.map((step, stepIdx) => (
            <div
              key={stepIdx}
              className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/70 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-400">
                  Step {stepIdx + 1}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={stepIdx === 0}
                    onClick={() =>
                      onChange({ ...block, items: moveItem(block.items, stepIdx, stepIdx - 1) })
                    }
                    className="cursor-pointer rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400 disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={stepIdx === block.items.length - 1}
                    onClick={() =>
                      onChange({ ...block, items: moveItem(block.items, stepIdx, stepIdx + 1) })
                    }
                    className="cursor-pointer rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400 disabled:opacity-40"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    disabled={block.items.length <= 1}
                    onClick={() =>
                      onChange({ ...block, items: removeItem(block.items, stepIdx) })
                    }
                    className="cursor-pointer rounded border border-red-500/30 px-1.5 py-0.5 text-[10px] text-red-300 disabled:opacity-40"
                  >
                    ×
                  </button>
                </div>
              </div>

              <input
                type="text"
                placeholder="Step title..."
                value={step.title}
                onChange={(e) =>
                  onChange({
                    ...block,
                    items: replaceItem(block.items, stepIdx, { ...step, title: e.target.value }),
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
              <textarea
                rows={2}
                placeholder="Step detail..."
                value={step.detail}
                onChange={(e) =>
                  onChange({
                    ...block,
                    items: replaceItem(block.items, stepIdx, { ...step, detail: e.target.value }),
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>
          ))}

          <button
            type="button"
            onClick={() =>
              onChange({ ...block, items: [...block.items, { title: '', detail: '' }] })
            }
            className="cursor-pointer text-xs font-medium text-indigo-400 hover:text-indigo-300"
          >
            + Add step
          </button>
        </div>
      ) : null}

      {block.type === 'table' ? (
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Table caption (optional)"
            value={block.caption ?? ''}
            onChange={(e) => onChange({ ...block, caption: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
          />

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr>
                  {block.headers.map((header, colIdx) => (
                    <th key={colIdx} className="p-1">
                      <input
                        type="text"
                        value={header}
                        placeholder={`Header ${colIdx + 1}`}
                        onChange={(e) =>
                          onChange({
                            ...block,
                            headers: replaceItem(block.headers, colIdx, e.target.value),
                          })
                        }
                        className="w-full min-w-28 rounded border border-slate-600 bg-slate-950 px-2 py-1 font-semibold text-white focus:border-indigo-400 focus:outline-none"
                      />
                    </th>
                  ))}
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rowIdx) => (
                  <tr key={rowIdx}>
                    {block.headers.map((_, colIdx) => (
                      <td key={colIdx} className="p-1">
                        <input
                          type="text"
                          value={row[colIdx] ?? ''}
                          placeholder="Cell..."
                          onChange={(e) => {
                            const nextRow = block.headers.map((__, c) =>
                              c === colIdx ? e.target.value : (row[c] ?? '')
                            )
                            onChange({
                              ...block,
                              rows: replaceItem(block.rows, rowIdx, nextRow),
                            })
                          }}
                          className="w-full min-w-28 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200 focus:border-indigo-400 focus:outline-none"
                        />
                      </td>
                    ))}
                    <td className="p-1 text-center">
                      <button
                        type="button"
                        disabled={block.rows.length <= 1}
                        onClick={() =>
                          onChange({ ...block, rows: removeItem(block.rows, rowIdx) })
                        }
                        className="cursor-pointer rounded border border-red-500/30 px-1.5 py-0.5 text-[10px] text-red-300 disabled:opacity-40"
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...block,
                  rows: [...block.rows, block.headers.map(() => '')],
                })
              }
              className="cursor-pointer font-medium text-indigo-400 hover:text-indigo-300"
            >
              + Add row
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...block,
                  headers: [...block.headers, `Column ${block.headers.length + 1}`],
                  rows: block.rows.map((row) => [...row, '']),
                })
              }
              className="cursor-pointer font-medium text-indigo-400 hover:text-indigo-300"
            >
              + Add column
            </button>
            {block.headers.length > 1 ? (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...block,
                    headers: block.headers.slice(0, -1),
                    rows: block.rows.map((row) => row.slice(0, -1)),
                  })
                }
                className="cursor-pointer font-medium text-slate-400 hover:text-red-300"
              >
                - Remove last column
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {block.type === 'code' ? (
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <select
              value={block.language ?? 'cpp'}
              onChange={(e) => onChange({ ...block, language: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-white focus:border-indigo-400 focus:outline-none"
            >
              {CODE_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="Filename / Title (optional)"
              value={block.title ?? ''}
              onChange={(e) => onChange({ ...block, title: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
            />

            <input
              type="text"
              placeholder="Caption (optional)"
              value={block.caption ?? ''}
              onChange={(e) => onChange({ ...block, caption: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
            />
          </div>

          <textarea
            rows={8}
            placeholder="// Paste or write code..."
            value={block.code}
            onChange={(e) => onChange({ ...block, code: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs leading-6 text-emerald-200 placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
          />
        </div>
      ) : null}

      {block.type === 'image' ? (
        <ImageBlockEditor block={block} slugHint={slugHint} onChange={onChange} />
      ) : null}

      {block.type === 'figure' ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            type="text"
            placeholder="Figure ID (e.g. grid-fold) *"
            value={block.figure.id}
            onChange={(e) =>
              onChange({ ...block, figure: { ...block.figure, id: e.target.value } })
            }
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
          />
          <input
            type="text"
            placeholder="Alt text *"
            value={block.figure.alt}
            onChange={(e) =>
              onChange({ ...block, figure: { ...block.figure, alt: e.target.value } })
            }
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
          />
          <input
            type="text"
            placeholder="Caption (optional)"
            value={block.figure.caption ?? ''}
            onChange={(e) =>
              onChange({ ...block, figure: { ...block.figure, caption: e.target.value } })
            }
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
          />
        </div>
      ) : null}

      {block.type === 'quote' ? (
        <div className="space-y-2">
          <textarea
            rows={2}
            placeholder="Quote text..."
            value={block.text}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs italic text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
          />
          <input
            type="text"
            placeholder="Attribution (optional)"
            value={block.attribution ?? ''}
            onChange={(e) => onChange({ ...block, attribution: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
          />
        </div>
      ) : null}
    </div>
  )
}

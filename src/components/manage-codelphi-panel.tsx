'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { CodelphiArticleBody } from '@/components/codelphi-article-body'
import {
  createEmptySection,
  moveItem,
  removeItem,
  replaceItem,
} from '@/components/codelphi-editor/helpers'
import { PracticeReferencesEditor } from '@/components/codelphi-editor/practice-references-editor'
import { SectionEditor } from '@/components/codelphi-editor/section-editor'
import { normalizeSlug } from '@/lib/format'
import type {
  ArticlePractice,
  ArticleReference,
  ArticleSection,
  CodelphiArticle,
  CodelphiIssueSummary,
  CodelphiStatus,
} from '@/types/codelphi'

interface ManageCodelphiPanelProps {
  issues: CodelphiIssueSummary[]
}

function formatIssueNum(num: number | null): string {
  if (num === null) return '—'
  return `#${String(num).padStart(2, '0')}`
}

/**
 * Staff panel on /admin with a visual document editor, automatic image upload, and draft/publish controls.
 */
export function ManageCodelphiPanel({ issues }: ManageCodelphiPanelProps) {
  const router = useRouter()

  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [editorMode, setEditorMode] = useState<'edit' | 'preview'>('edit')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [slugEdited, setSlugEdited] = useState(false)

  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [issueNumber, setIssueNumber] = useState('')
  const [readingMinutes, setReadingMinutes] = useState('6')
  const [topicsInput, setTopicsInput] = useState('')
  const [summary, setSummary] = useState('')
  const [dek, setDek] = useState('')
  const [prerequisites, setPrerequisites] = useState('')
  const [tldrInput, setTldrInput] = useState('')
  const [sections, setSections] = useState<ArticleSection[]>(() => [createEmptySection(0)])
  const [practice, setPractice] = useState<ArticlePractice[]>([])
  const [references, setReferences] = useState<ArticleReference[]>([])
  const [closing, setClosing] = useState('')

  const [isSaving, setIsSaving] = useState(false)
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const resetForm = () => {
    setEditingId(null)
    setEditorMode('edit')
    setSlugEdited(false)
    setTitle('')
    setSlug('')
    setIssueNumber('')
    setReadingMinutes('6')
    setTopicsInput('')
    setSummary('')
    setDek('')
    setPrerequisites('')
    setTldrInput('')
    setSections([createEmptySection(0)])
    setPractice([])
    setReferences([])
    setClosing('')
    setFormError(null)
  }

  const handleOpenNew = () => {
    if (isEditorOpen && editingId === null) {
      setIsEditorOpen(false)
      return
    }
    resetForm()
    setIsEditorOpen(true)
    setStatusMessage(null)
  }

  const handleStartEdit = async (id: string) => {
    setLoadingEditId(id)
    setActionError(null)
    setFormError(null)
    setStatusMessage(null)

    try {
      const response = await fetch(`/api/codelphi/${encodeURIComponent(id)}`)
      const data = (await response.json()) as { article?: CodelphiArticle; error?: string }

      if (!response.ok || !data.article) {
        setActionError(data.error ?? 'Failed to load article for editing.')
        return
      }

      const article = data.article
      setEditingId(article.id)
      setEditorMode('edit')
      setSlugEdited(true)
      setTitle(article.title)
      setSlug(article.slug)
      setIssueNumber(article.issueNumber !== null ? String(article.issueNumber) : '')
      setReadingMinutes(String(article.readingMinutes))
      setTopicsInput(article.topics.join(', '))
      setSummary(article.summary ?? '')
      setDek(article.dek ?? '')
      setPrerequisites(article.prerequisites ?? '')
      setTldrInput(article.tldr.join('\n'))
      setSections(article.sections.length > 0 ? article.sections : [createEmptySection(0)])
      setPractice(article.practice)
      setReferences(article.references)
      setClosing(article.closing ?? '')
      setIsEditorOpen(true)
    } catch {
      setActionError('Network error while loading article.')
    } finally {
      setLoadingEditId(null)
    }
  }

  const parsedTopics = topicsInput
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

  const parsedTldr = tldrInput
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

  const handleSave = async (targetStatus: CodelphiStatus) => {
    setFormError(null)
    setStatusMessage(null)
    setIsSaving(true)

    const payload = {
      title,
      slug,
      issueNumber: issueNumber.trim() ? Number(issueNumber.trim()) : null,
      readingMinutes: Number(readingMinutes || '5'),
      topics: parsedTopics,
      summary,
      dek,
      prerequisites,
      tldr: parsedTldr,
      sections,
      practice,
      references,
      closing,
      status: targetStatus,
    }

    try {
      const endpoint = editingId
        ? `/api/codelphi/${encodeURIComponent(editingId)}`
        : '/api/codelphi'
      const method = editingId ? 'PATCH' : 'POST'

      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = (await response.json()) as { article?: CodelphiArticle; error?: string }

      if (!response.ok || !data.article) {
        setFormError(data.error ?? 'Failed to save Codelphi article.')
        return
      }

      setStatusMessage(
        `${editingId ? 'Updated' : 'Created'} "${data.article.title}" (${data.article.status}).`
      )
      resetForm()
      setIsEditorOpen(false)
      router.refresh()
    } catch {
      setFormError('Network error while saving Codelphi article.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleStatus = async (issue: CodelphiIssueSummary) => {
    const nextStatus: CodelphiStatus = issue.status === 'published' ? 'draft' : 'published'
    setBusyId(issue.id)
    setActionError(null)
    setStatusMessage(null)

    try {
      const response = await fetch(`/api/codelphi/${encodeURIComponent(issue.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })

      const data = (await response.json()) as { error?: string }
      if (!response.ok) {
        setActionError(data.error ?? 'Failed to update status.')
        return
      }

      setStatusMessage(
        nextStatus === 'published'
          ? `Published "${issue.title}".`
          : `Moved "${issue.title}" to drafts.`
      )
      router.refresh()
    } catch {
      setActionError('Network error while updating status.')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (id: string) => {
    setBusyId(id)
    setActionError(null)
    setStatusMessage(null)

    try {
      const response = await fetch(`/api/codelphi/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
      const data = (await response.json()) as { error?: string }
      if (!response.ok) {
        setActionError(data.error ?? 'Failed to delete article.')
        return
      }

      if (editingId === id) {
        resetForm()
        setIsEditorOpen(false)
      }
      setConfirmDeleteId(null)
      setStatusMessage('Deleted Codelphi article.')
      router.refresh()
    } catch {
      setActionError('Network error while deleting article.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="space-y-5 rounded-2xl border border-indigo-500/25 bg-slate-900/80 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Codelphi Articles</h2>
          <p className="text-xs text-slate-400">
            Visual document editor with automatic Supabase Storage image uploads, draft saving, and
            one-click publishing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/codelphi-guide"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-400/50 hover:text-white"
          >
            How to Write Codelphi &rarr;
          </Link>
          <button
            type="button"
            onClick={handleOpenNew}
            className="cursor-pointer rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400"
          >
            {isEditorOpen && editingId === null ? 'Close Editor' : '+ New Codelphi Article'}
          </button>
        </div>
      </div>

      {statusMessage ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          {statusMessage}
        </div>
      ) : null}

      {actionError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-200"
        >
          {actionError}
        </div>
      ) : null}

      {isEditorOpen ? (
        <div className="space-y-6 rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <h3 className="text-base font-semibold text-white">
                {editingId ? 'Edit Codelphi Article' : 'New Codelphi Article'}
              </h3>

              <div className="inline-flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setEditorMode('edit')}
                  className={`cursor-pointer rounded-md px-3 py-1 font-medium transition ${
                    editorMode === 'edit'
                      ? 'bg-indigo-500 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Write / Edit
                </button>
                <button
                  type="button"
                  onClick={() => setEditorMode('preview')}
                  className={`cursor-pointer rounded-md px-3 py-1 font-medium transition ${
                    editorMode === 'preview'
                      ? 'bg-indigo-500 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Live Preview
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                resetForm()
                setIsEditorOpen(false)
              }}
              className="cursor-pointer text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </div>

          {formError ? (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200"
            >
              {formError}
            </div>
          ) : null}

          {editorMode === 'preview' ? (
            <CodelphiArticleBody
              article={{
                issueNumber: issueNumber.trim() ? Number(issueNumber.trim()) : null,
                readingMinutes: Number(readingMinutes || '5'),
                topics: parsedTopics,
                title,
                dek: dek.trim() || null,
                prerequisites: prerequisites.trim() || null,
                tldr: parsedTldr,
                sections,
                practice,
                references,
                closing: closing.trim() || null,
              }}
            />
          ) : (
            <div className="space-y-6">
              <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <h4 className="text-sm font-semibold text-white">Article Details</h4>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="codelphi-title"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Title *
                    </label>
                    <input
                      id="codelphi-title"
                      type="text"
                      required
                      placeholder="State Compression DP"
                      value={title}
                      onChange={(e) => {
                        const val = e.target.value
                        setTitle(val)
                        if (!slugEdited) {
                          setSlug(normalizeSlug(val))
                        }
                      }}
                      className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="codelphi-slug"
                      className="block text-xs font-medium text-slate-300"
                    >
                      URL Slug *
                    </label>
                    <input
                      id="codelphi-slug"
                      type="text"
                      required
                      placeholder="state-compression-dp"
                      value={slug}
                      onChange={(e) => {
                        setSlugEdited(true)
                        setSlug(e.target.value)
                      }}
                      className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="codelphi-issue"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Issue Number
                    </label>
                    <input
                      id="codelphi-issue"
                      type="number"
                      min={1}
                      placeholder="1"
                      value={issueNumber}
                      onChange={(e) => setIssueNumber(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="codelphi-minutes"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Reading Minutes *
                    </label>
                    <input
                      id="codelphi-minutes"
                      type="number"
                      min={1}
                      max={180}
                      required
                      value={readingMinutes}
                      onChange={(e) => setReadingMinutes(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="codelphi-topics"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Topics (comma-separated)
                    </label>
                    <input
                      id="codelphi-topics"
                      type="text"
                      placeholder="DP, Bitmask, Graphs"
                      value={topicsInput}
                      onChange={(e) => setTopicsInput(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="codelphi-summary"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Card Summary
                    </label>
                    <textarea
                      id="codelphi-summary"
                      rows={2}
                      placeholder="Short summary displayed on the /codelphi archive cards."
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="codelphi-dek"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Dek (Hero Subtitle)
                    </label>
                    <textarea
                      id="codelphi-dek"
                      rows={2}
                      placeholder="Standfirst displayed beneath the article title."
                      value={dek}
                      onChange={(e) => setDek(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="codelphi-prereqs"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Prerequisites
                    </label>
                    <input
                      id="codelphi-prereqs"
                      type="text"
                      placeholder="Basic recursion, bitmasks, and BFS."
                      value={prerequisites}
                      onChange={(e) => setPrerequisites(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="codelphi-tldr"
                      className="block text-xs font-medium text-slate-300"
                    >
                      TL;DR Bullets (one per line)
                    </label>
                    <textarea
                      id="codelphi-tldr"
                      rows={2}
                      placeholder={
                        'Use bitmasks to compress small subsets.\nKeep only the active frontier.'
                      }
                      value={tldrInput}
                      onChange={(e) => setTldrInput(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-white">Article Sections</h4>
                    <p className="text-xs text-slate-400">
                      Arrange sections and blocks, format paragraphs inline, and upload images
                      directly.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSections([...sections, createEmptySection(sections.length)])}
                    className="cursor-pointer rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
                  >
                    + Add Section
                  </button>
                </div>

                <div className="space-y-4">
                  {sections.map((section, sectionIdx) => (
                    <SectionEditor
                      key={sectionIdx}
                      section={section}
                      index={sectionIdx}
                      total={sections.length}
                      slugHint={slug || title}
                      onChange={(nextSection) =>
                        setSections(replaceItem(sections, sectionIdx, nextSection))
                      }
                      onMove={(from, to) => setSections(moveItem(sections, from, to))}
                      onRemove={(idx) => setSections(removeItem(sections, idx))}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-white">
                  Practice Problems &amp; References
                </h4>
                <PracticeReferencesEditor
                  practice={practice}
                  references={references}
                  onChangePractice={setPractice}
                  onChangeReferences={setReferences}
                />
              </div>

              <div>
                <label
                  htmlFor="codelphi-closing"
                  className="block text-xs font-medium text-slate-300"
                >
                  Closing Note
                </label>
                <textarea
                  id="codelphi-closing"
                  rows={2}
                  placeholder="Optional wrap-up paragraph at the end of the article."
                  value={closing}
                  onChange={(e) => setClosing(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
            <span className="text-xs text-slate-500">
              {sections.length} {sections.length === 1 ? 'section' : 'sections'} ·{' '}
              {practice.length} practice · {references.length} references
            </span>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSave('draft')}
                className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 disabled:opacity-60"
              >
                {isSaving ? 'Saving...' : 'Save as Draft'}
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSave('published')}
                className="cursor-pointer rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
              >
                {isSaving ? 'Saving...' : 'Publish Article'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {issues.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center text-sm text-slate-400">
          No Codelphi articles yet.
        </div>
      ) : (
        <div className="space-y-3">
          {issues.map((issue) => {
            const isBusy = busyId === issue.id
            const isLoadingEdit = loadingEditId === issue.id
            const isConfirmingDelete = confirmDeleteId === issue.id

            return (
              <div
                key={issue.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-slate-400">
                      {formatIssueNum(issue.issueNumber)}
                    </span>
                    <Link
                      href={`/codelphi/${encodeURIComponent(issue.slug)}`}
                      className="text-sm font-semibold text-white hover:text-indigo-300"
                    >
                      {issue.title}
                    </Link>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        issue.status === 'published'
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                          : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                      }`}
                    >
                      {issue.status}
                    </span>
                  </div>

                  <p className="font-mono text-[11px] text-slate-500">
                    /codelphi/{issue.slug} · {issue.readingMinutes} min read
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/codelphi/${encodeURIComponent(issue.slug)}`}
                    className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
                  >
                    {issue.status === 'published' ? 'View' : 'Preview'}
                  </Link>

                  <button
                    type="button"
                    disabled={isBusy || isLoadingEdit}
                    onClick={() => handleStartEdit(issue.id)}
                    className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
                  >
                    {isLoadingEdit ? 'Loading...' : 'Edit'}
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleStatus(issue)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition disabled:opacity-50 ${
                      issue.status === 'published'
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                        : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                    }`}
                  >
                    {isBusy
                      ? '...'
                      : issue.status === 'published'
                        ? 'Move to Draft'
                        : 'Publish'}
                  </button>

                  {isConfirmingDelete ? (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(issue.id)}
                        className="cursor-pointer rounded-lg bg-red-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-400 disabled:opacity-50"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(null)}
                        className="cursor-pointer rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-400 hover:text-white"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteId(issue.id)}
                      className="cursor-pointer rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

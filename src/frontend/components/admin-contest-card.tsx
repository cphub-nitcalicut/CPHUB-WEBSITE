'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ContestStatusControl } from '@/frontend/components/contest-status-control'
import { formatContestDateTime } from '@/frontend/lib/format'
import type { AdminContestRecord, RanklistUploadResult } from '@/types/events'

interface AdminContestCardProps {
  contest: AdminContestRecord
}

/**
 * Contest row in /admin with status controls and an inline Upload Ranklist form.
 */
export function AdminContestCard({ contest }: AdminContestCardProps) {
  const router = useRouter()
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [formula, setFormula] = useState('max(0, 75 - x) + 10')
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<RanklistUploadResult | null>(null)

  const handleUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setResult(null)

    if (!file) {
      setError('Please choose an Excel (.xlsx, .xls) or CSV file.')
      return
    }

    setIsUploading(true)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('formula', formula)

      const response = await fetch(`/api/contests/${encodeURIComponent(contest.id)}/ranklist`, {
        method: 'POST',
        body: formData,
      })

      const data = (await response.json()) as RanklistUploadResult & { error?: string }

      if (!response.ok) {
        setError(data.error ?? 'Failed to upload ranklist.')
        return
      }

      setResult({
        totalRows: data.totalRows,
        awardedCount: data.awardedCount,
        skippedHandles: data.skippedHandles ?? [],
        invalidRows: data.invalidRows ?? 0,
      })
      router.refresh()
    } catch {
      setError('Network error while uploading ranklist.')
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-white">{contest.title}</h3>
            <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
              {contest.eventTitle}
            </span>
          </div>

          <p className="text-xs text-slate-400">
            Starts: {formatContestDateTime(contest.starts_at)}
          </p>

          {contest.contest_url ? (
            <a
              href={contest.contest_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-xs font-medium text-indigo-400 hover:underline"
            >
              {contest.contest_url} ↗
            </a>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setIsUploadOpen((prev) => !prev)
              setError(null)
            }}
            className="cursor-pointer rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/20"
          >
            {isUploadOpen ? 'Close Upload' : 'Upload Ranklist'}
          </button>

          <ContestStatusControl contestId={contest.id} status={contest.status} />
        </div>
      </div>

      {isUploadOpen ? (
        <form
          onSubmit={handleUpload}
          className="mt-4 space-y-4 border-t border-slate-800 pt-4"
        >
          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              {error}
            </div>
          ) : null}

          {result ? (
            <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
              <p className="font-medium">
                Saved point events for {result.awardedCount} registered participant
                {result.awardedCount === 1 ? '' : 's'} (out of {result.totalRows} valid spreadsheet
                row{result.totalRows === 1 ? '' : 's'}).
              </p>
              {result.invalidRows > 0 ? (
                <p className="text-xs text-emerald-100/80">
                  Ignored {result.invalidRows} row{result.invalidRows === 1 ? '' : 's'} with
                  invalid rank or empty handle.
                </p>
              ) : null}
              {result.skippedHandles.length > 0 ? (
                <p className="text-xs text-amber-200">
                  Skipped {result.skippedHandles.length} unregistered/unverified handle
                  {result.skippedHandles.length === 1 ? '' : 's'}:{' '}
                  <span className="font-mono">{result.skippedHandles.join(', ')}</span>
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`ranklist-file-${contest.id}`}
                className="block text-xs font-medium text-slate-300"
              >
                Ranklist File (.xlsx, .xls, .csv) *
              </label>
              <input
                id={`ranklist-file-${contest.id}`}
                type="file"
                accept=".xlsx,.xls,.csv"
                required
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null)
                  setResult(null)
                  setError(null)
                }}
                className="mt-1.5 block w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-300 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-700"
              />
              <p className="mt-1.5 text-[11px] text-slate-400">
                Required columns: <code className="text-slate-200">rank</code> and{' '}
                <code className="text-slate-200">cf_handle</code>.
              </p>
            </div>

            <div>
              <label
                htmlFor={`ranklist-formula-${contest.id}`}
                className="block text-xs font-medium text-slate-300"
              >
                Scoring Formula f(x) where x = rank *
              </label>
              <input
                id={`ranklist-formula-${contest.id}`}
                type="text"
                required
                value={formula}
                onChange={(e) => setFormula(e.target.value)}
                placeholder="max(0, 75 - x) + 10"
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
              <p className="mt-1.5 text-[11px] text-slate-400">
                Supports <code className="text-slate-200">x</code>,{' '}
                <code className="text-slate-200">+ - * / % ^</code>,{' '}
                <code className="text-slate-200">max()</code>,{' '}
                <code className="text-slate-200">min()</code>,{' '}
                <code className="text-slate-200">floor()</code>,{' '}
                <code className="text-slate-200">ceil()</code>,{' '}
                <code className="text-slate-200">round()</code>.
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isUploading}
              className="cursor-pointer rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isUploading ? 'Processing Ranklist...' : 'Upload & Create Point Events'}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  )
}

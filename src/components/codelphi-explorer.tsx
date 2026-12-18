'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import type { CodelphiIssueSummary } from '@/types/codelphi'

interface CodelphiExplorerProps {
  issues: CodelphiIssueSummary[]
}

function formatIssueBadge(num: number | null): string {
  if (num === null) return 'Issue'
  return `Issue ${String(num).padStart(2, '0')}`
}

/**
 * Interactive archive explorer with topic chips and search for /codelphi.
 */
export function CodelphiExplorer({ issues }: CodelphiExplorerProps) {
  const [selectedTopic, setSelectedTopic] = useState('all')
  const [query, setQuery] = useState('')

  const topics = useMemo(() => {
    const set = new Set<string>()
    for (const issue of issues) {
      for (const topic of issue.topics) {
        set.add(topic)
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [issues])

  const filteredIssues = useMemo(() => {
    const q = query.trim().toLowerCase()
    return issues.filter((issue) => {
      if (selectedTopic !== 'all' && !issue.topics.includes(selectedTopic)) {
        return false
      }
      if (q) {
        const haystack = [issue.title, issue.summary, ...issue.topics]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [issues, selectedTopic, query])

  return (
    <div className="space-y-6">
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
        <input
          type="search"
          placeholder="Search Codelphi issues by title, summary, or topic..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
        />

        {topics.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedTopic('all')}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                selectedTopic === 'all'
                  ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200'
                  : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
              }`}
            >
              All Topics
            </button>
            {topics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => setSelectedTopic(topic)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                  selectedTopic === topic
                    ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200'
                    : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                {topic}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {filteredIssues.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center text-sm text-slate-400">
          No published Codelphi issues match your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredIssues.map((issue) => (
            <Link
              key={issue.id}
              href={`/codelphi/${encodeURIComponent(issue.slug)}`}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-6 transition hover:border-indigo-500/40"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 font-mono font-semibold text-indigo-300">
                    {formatIssueBadge(issue.issueNumber)}
                  </span>
                  <span>{issue.readingMinutes} min read</span>
                </div>

                <h2 className="text-lg font-bold text-white">{issue.title}</h2>

                {issue.summary ? (
                  <p className="line-clamp-3 text-sm leading-relaxed text-slate-400">
                    {issue.summary}
                  </p>
                ) : null}
              </div>

              {issue.topics.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 border-t border-slate-800/80 pt-4">
                  {issue.topics.map((topic) => (
                    <span
                      key={topic}
                      className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-[11px] text-slate-300"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              ) : null}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

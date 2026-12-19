'use client'

import { moveItem, removeItem, replaceItem } from '@/components/codelphi-editor/helpers'
import type { ArticlePractice, ArticleReference } from '@/types/codelphi'

interface PracticeReferencesEditorProps {
  practice: ArticlePractice[]
  references: ArticleReference[]
  onChangePractice: (next: ArticlePractice[]) => void
  onChangeReferences: (next: ArticleReference[]) => void
}

/**
 * Visual editor section for adding and ordering Practice Problems and References.
 */
export function PracticeReferencesEditor({
  practice,
  references,
  onChangePractice,
  onChangeReferences,
}: PracticeReferencesEditorProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-white">Practice Problems</h4>
            <p className="text-[11px] text-slate-400">
              Add Codeforces / CSES / AtCoder problems for readers.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChangePractice([...practice, { title: '', url: '', difficulty: '', note: '' }])
            }
            className="cursor-pointer rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/20"
          >
            + Add Problem
          </button>
        </div>

        {practice.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-800 py-4 text-center text-xs text-slate-500">
            No practice problems added yet.
          </p>
        ) : (
          <div className="space-y-3">
            {practice.map((item, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/90 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-400">
                    Problem {idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onChangePractice(moveItem(practice, idx, idx - 1))}
                      className="cursor-pointer rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400 disabled:opacity-40"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === practice.length - 1}
                      onClick={() => onChangePractice(moveItem(practice, idx, idx + 1))}
                      className="cursor-pointer rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400 disabled:opacity-40"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangePractice(removeItem(practice, idx))}
                      className="cursor-pointer rounded border border-red-500/30 px-1.5 py-0.5 text-[10px] text-red-300 hover:bg-red-500/10"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    placeholder="Title *"
                    value={item.title}
                    onChange={(e) =>
                      onChangePractice(
                        replaceItem(practice, idx, { ...item, title: e.target.value })
                      )
                    }
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none sm:col-span-2"
                  />
                  <input
                    type="text"
                    placeholder="Difficulty (e.g. 1600)"
                    value={item.difficulty ?? ''}
                    onChange={(e) =>
                      onChangePractice(
                        replaceItem(practice, idx, { ...item, difficulty: e.target.value })
                      )
                    }
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                  />
                </div>

                <input
                  type="url"
                  placeholder="https://codeforces.com/problemset/problem/..."
                  value={item.url}
                  onChange={(e) =>
                    onChangePractice(replaceItem(practice, idx, { ...item, url: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                />

                <input
                  type="text"
                  placeholder="Note / hint (optional)"
                  value={item.note ?? ''}
                  onChange={(e) =>
                    onChangePractice(replaceItem(practice, idx, { ...item, note: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-white">References</h4>
            <p className="text-[11px] text-slate-400">
              Add external guides, blogs, or documentation links.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeReferences([...references, { title: '', url: '', note: '' }])}
            className="cursor-pointer rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/20"
          >
            + Add Reference
          </button>
        </div>

        {references.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-800 py-4 text-center text-xs text-slate-500">
            No references added yet.
          </p>
        ) : (
          <div className="space-y-3">
            {references.map((item, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/90 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-400">
                    Reference {idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onChangeReferences(moveItem(references, idx, idx - 1))}
                      className="cursor-pointer rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400 disabled:opacity-40"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === references.length - 1}
                      onClick={() => onChangeReferences(moveItem(references, idx, idx + 1))}
                      className="cursor-pointer rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400 disabled:opacity-40"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeReferences(removeItem(references, idx))}
                      className="cursor-pointer rounded border border-red-500/30 px-1.5 py-0.5 text-[10px] text-red-300 hover:bg-red-500/10"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Title *"
                  value={item.title}
                  onChange={(e) =>
                    onChangeReferences(
                      replaceItem(references, idx, { ...item, title: e.target.value })
                    )
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                />

                <input
                  type="url"
                  placeholder="https://cp-algorithms.com/..."
                  value={item.url}
                  onChange={(e) =>
                    onChangeReferences(
                      replaceItem(references, idx, { ...item, url: e.target.value })
                    )
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                />

                <input
                  type="text"
                  placeholder="Note (optional)"
                  value={item.note ?? ''}
                  onChange={(e) =>
                    onChangeReferences(
                      replaceItem(references, idx, { ...item, note: e.target.value })
                    )
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

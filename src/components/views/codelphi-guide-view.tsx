import Link from 'next/link'
import { AppNav } from '@/components/app-nav'
import {
  CodelphiArticleBody,
  type CodelphiArticleBodyData,
} from '@/components/codelphi-article-body'
import { BlockRenderer } from '@/components/codelphi-block-renderer'
import type { ArticleBlock } from '@/types/codelphi'
import type { UserRole } from '@/types/auth'

interface BlockShowcaseItem {
  name: string
  whenToUse: string
  editorFields: string
  block: ArticleBlock
}

const BLOCK_SHOWCASE: BlockShowcaseItem[] = [
  {
    name: 'Paragraph',
    whenToUse: 'Main prose, intuition, proofs, and transition between ideas.',
    editorFields: 'Single text area. Supports inline **bold**, *italic*, and `code`.',
    block: {
      type: 'paragraph',
      text: 'Think of **SOS DP** as running prefix sums over a hypercube instead of a 1D array. At step `i`, you only allow bit `i` to drop from `1` to `0`, keeping every submask transition *unique*.',
    },
  },
  {
    name: 'Subheading',
    whenToUse: 'Sub-topics inside a major section without cluttering the Table of Contents.',
    editorFields: 'Short single-line heading text.',
    block: {
      type: 'heading',
      text: 'Why Naive Submask Enumeration Costs O(3^N)',
    },
  },
  {
    name: 'Bullet / Numbered List',
    whenToUse: 'Key invariants, constraints, complexity trade-offs, or checklists.',
    editorFields: 'Toggle Bullet vs Numbered + one item per line. Supports inline formatting.',
    block: {
      type: 'list',
      ordered: false,
      items: [
        '**Base case:** initialize `dp[mask] = A[mask]` before iterating bits.',
        '**Dimension loop:** loop `i` from `0` to `B - 1` outer, `mask` from `0` to `(1 << B) - 1` inner.',
        '*Space optimization:* updating in-place drops memory from `O(B * 2^B)` to `O(2^B)`.',
      ],
    },
  },
  {
    name: 'Callout (Insight / Pitfall / Note)',
    whenToUse: 'Highlight key takeaways (Insight), common WA/TLE traps (Pitfall), or reminders (Note).',
    editorFields: 'Tone selector + optional title + body text (with inline formatting).',
    block: {
      type: 'callout',
      tone: 'insight',
      title: 'Key Insight',
      text: 'Every subset of `mask` is reached by clearing a distinct subset of its bits — fixing the bit order guarantees each submask is counted **once**.',
    },
  },
  {
    name: 'Callout — Pitfall Variant',
    whenToUse: 'Warn readers about off-by-one bugs, overflow, or swapped loops.',
    editorFields: 'Same Callout block with Tone set to "Pitfall (Red)".',
    block: {
      type: 'callout',
      tone: 'pitfall',
      title: 'Do Not Swap the Loops',
      text: 'Putting `for (mask)` outside `for (i)` breaks the dependency order and silently miscounts masks with multiple set bits.',
    },
  },
  {
    name: 'Numbered Steps',
    whenToUse: 'Step-by-step algorithm walkthroughs or proof constructions.',
    editorFields: 'List of cards, each with a concise Step Title and Detail paragraph.',
    block: {
      type: 'steps',
      items: [
        {
          title: 'Define the state F[mask]',
          detail: 'Start with `dp[mask] = a[mask]`, representing zero allowed differing bits.',
        },
        {
          title: 'Relax along one bit at a time',
          detail: 'If `(mask >> i) & 1` is set, add `dp[mask ^ (1 << i)]` into `dp[mask]`.',
        },
      ],
    },
  },
  {
    name: 'Code Block',
    whenToUse: 'Clean reference implementations, templates, or snippets.',
    editorFields: 'Language (`cpp`, `python`, etc.), optional Filename/Title, optional Caption, and raw code.',
    block: {
      type: 'code',
      language: 'cpp',
      title: 'sos_dp.cpp',
      caption: 'O(B * 2^B) time and O(2^B) memory in-place SOS DP.',
      code: `for (int i = 0; i < B; ++i) {
  for (int mask = 0; mask < (1 << B); ++mask) {
    if (mask & (1 << i)) {
      dp[mask] += dp[mask ^ (1 << i)];
    }
  }
}`,
    },
  },
  {
    name: 'Table',
    whenToUse: 'Comparing approaches, time/memory bounds, or DP state transitions.',
    editorFields: 'Optional Caption, comma-separated Headers, and one pipe-separated (`|`) row per line.',
    block: {
      type: 'table',
      caption: 'Submask aggregation complexity for B = 20 bits',
      headers: ['Method', 'Time Complexity', 'Operations'],
      rows: [
        ['Brute Force Pairs', 'O(4^B)', '~1.1e12 (TLE)'],
        ['Submask Loop', 'O(3^B)', '~3.48e9 (Borderline)'],
        ['SOS DP', 'O(B * 2^B)', '~2.1e7 (AC < 0.1s)'],
      ],
    },
  },
  {
    name: 'Uploaded Image / Diagram',
    whenToUse: 'Visual intuition, state diagrams, tree decompositions, or geometry plots.',
    editorFields: 'Click "Upload Image" (auto-uploads to `codelphi-assets`) or paste an external URL, plus Alt Text and optional Caption.',
    block: {
      type: 'image',
      url: '/codelphi-sample-diagram.svg',
      alt: 'State transition diagram from mask 101 to submask 100 in SOS DP',
      caption: 'Uploaded diagrams render full-width inside a dark frame with caption styling.',
    },
  },
  {
    name: 'Quote',
    whenToUse: 'Memorable competitive programming principles or classic theorem statements.',
    editorFields: 'Quote text + optional Attribution.',
    block: {
      type: 'quote',
      text: 'Dynamic programming over subsets is just multidimensional prefix sums wearing a bitmask.',
      attribution: 'CP-HUB Editorial Note',
    },
  },
  {
    name: 'Registered Figure',
    whenToUse: 'Advanced: references a bespoke hardcoded figure key (prefer Uploaded Image for new articles).',
    editorFields: 'Figure ID key, Alt Text, and optional Caption.',
    block: {
      type: 'figure',
      figure: {
        id: 'hypercube-prefix',
        alt: 'Placeholder diagram badge for registered figure ID hypercube-prefix',
        caption: 'Figure blocks render as a structured placeholder frame unless mapped to a custom component.',
      },
    },
  },
]

const SAMPLE_ARTICLE: CodelphiArticleBodyData = {
  issueNumber: 7,
  readingMinutes: 8,
  topics: ['DP', 'Bitmasks', 'Prefix Sums'],
  title: 'Sum Over Subsets (SOS) DP',
  dek: 'Computing subset sums in O(N * 2^N) without brute-forcing submasks.',
  prerequisites: 'Bitwise operators, 2D prefix sums, and standard DP loops.',
  tldr: [
    'Replace nested `sub = (sub - 1) & mask` loops (`O(3^N)`) with `N` hypercube passes (`O(N * 2^N)`).',
    'Process bits from `0` to `N - 1` so each submask transition path is counted exactly once.',
  ],
  sections: [
    {
      id: 'core-idea',
      title: 'The Core Idea',
      blocks: [
        {
          type: 'paragraph',
          text: 'Every section you create in the editor gets a clickable anchor in the article **On This Page** contents card and renders blocks top-to-bottom in clean reading order.',
        },
        {
          type: 'callout',
          tone: 'note',
          title: 'Reader Tip',
          text: 'Keep sections focused on one idea each — 2 to 4 sections per issue is ideal.',
        },
      ],
    },
  ],
  practice: [
    {
      title: 'Codeforces 165E — Compatible Numbers',
      difficulty: '1700',
      url: 'https://codeforces.com/problemset/problem/165/E',
      note: 'Classic direct application: invert mask bits and query SOS DP.',
    },
    {
      title: 'Codeforces 383E — Vowels',
      difficulty: '2400',
      url: 'https://codeforces.com/problemset/problem/383/E',
      note: 'Use inclusion-exclusion via SOS DP over a 24-bit alphabet.',
    },
  ],
  references: [
    {
      title: 'CP-Algorithms — SOS Dynamic Programming',
      url: 'https://cp-algorithms.com/algebra/all-submasks.html',
      note: 'Full derivation and submask traversal proof.',
    },
  ],
  closing:
    'Optional closing note: encourage readers to solve the practice set and discuss edge cases in the CP-HUB Discord or WhatsApp group.',
}

export function CodelphiGuideView({ role }: { role: UserRole }) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <AppNav activeTab="admin" role={role} />

      <main className="mx-auto max-w-6xl space-y-10 px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
              Authoring &amp; Style Guide
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              How to Write a Codelphi Article
            </h1>
            <p className="max-w-2xl text-sm text-slate-400">
              Everything members and leads need to draft, format, illustrate, and publish Codelphi
              issues — plus live previews of how every block renders on the site.
            </p>
          </div>

          <Link
            href="/admin"
            className="rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-4 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
          >
            &larr; Back to Admin Editor
          </Link>
        </div>

        {/* Step-by-step workflow */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">1. Publishing Workflow</h2>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Step 1 &middot; Metadata
              </p>
              <p className="text-sm font-semibold text-white">Fill Title, Slug &amp; Topics</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Start with Title and click <strong className="text-slate-200">Auto-fill</strong> for
                the URL slug. Add comma-separated topics like <code className="text-indigo-300">DP, Graphs</code>.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Step 2 &middot; Brief Intro
              </p>
              <p className="text-sm font-semibold text-white">Write Summary, Dek &amp; TL;DR</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                <strong className="text-slate-200">Summary</strong> shows on `/codelphi` cards.{' '}
                <strong className="text-slate-200">Dek</strong>,{' '}
                <strong className="text-slate-200">Prerequisites</strong>, and{' '}
                <strong className="text-slate-200">TL;DR</strong> anchor the top of the article.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Step 3 &middot; Build Sections
              </p>
              <p className="text-sm font-semibold text-white">Add &amp; Reorder Blocks</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Compose prose, code, callouts, tables, and uploaded diagrams using the{' '}
                <strong className="text-slate-200">+ Paragraph / + Code / + Image</strong> buttons and
                reorder with Up/Down arrows.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Step 4 &middot; Draft or Publish
              </p>
              <p className="text-sm font-semibold text-white">Review &amp; Go Live</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Save as <strong className="text-slate-200">Draft</strong> while writing (hidden from
                students). Switch to <strong className="text-emerald-300">Published</strong> when
                ready, or toggle back to Draft anytime.
              </p>
            </div>
          </div>
        </section>

        {/* Inline formatting & images tips */}
        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-3">
            <h2 className="text-lg font-semibold text-white">2. Inline Formatting Syntax</h2>
            <p className="text-xs text-slate-400">
              Works inside Paragraphs, List items, Callouts, Steps, Table cells, and TL;DR bullets:
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2">
                <code className="text-xs text-indigo-300">**important invariant**</code>
                <span className="font-semibold text-white">important invariant</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2">
                <code className="text-xs text-indigo-300">*intuition*</code>
                <span className="italic text-slate-200">intuition</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2">
                <code className="text-xs text-indigo-300">`O(N log N)`</code>
                <code className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-xs text-indigo-300">
                  O(N log N)
                </code>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-3">
            <h2 className="text-lg font-semibold text-white">3. Adding Diagrams &amp; Images</h2>
            <ul className="space-y-2 text-xs text-slate-300 leading-relaxed list-disc pl-5">
              <li>
                Inside any section, click <strong className="text-white">+ Image</strong> to insert an
                Image block.
              </li>
              <li>
                Click <strong className="text-white">Upload Image</strong> inside that block (or
                paste an image directly from clipboard) to upload PNG, JPG, WebP, GIF, or SVG up to
                5 MB straight into Supabase Storage (<code className="text-indigo-300">codelphi-assets</code>).
              </li>
              <li>
                The editor automatically fills in the public URL and shows an instant thumbnail preview.
                Always fill in concise <strong className="text-white">Alt Text</strong> describing the
                diagram.
              </li>
            </ul>
          </div>
        </section>

        {/* Live block-by-block visual catalog */}
        <section className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold text-white">
              4. Visual Block Catalog (Live Published Output)
            </h2>
            <p className="text-sm text-slate-400">
              Every card below uses the exact same renderer as{' '}
              <code className="text-indigo-300">/codelphi/[slug]</code> so you know precisely how
              each section block looks after publishing.
            </p>
          </div>

          <div className="space-y-6">
            {BLOCK_SHOWCASE.map((item) => (
              <div
                key={item.name}
                className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 bg-slate-950/60 px-5 py-3">
                  <div>
                    <h3 className="text-sm font-semibold text-indigo-300">{item.name}</h3>
                    <p className="text-xs text-slate-400">{item.whenToUse}</p>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-400">In Editor:</span>{' '}
                    {item.editorFields}
                  </p>
                </div>
                <div className="p-6">
                  <BlockRenderer block={item.block} />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Full page anatomy preview */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-white">
              5. Full Article Wrapper Preview (Header, TL;DR, Practice, References &amp; Closing)
            </h2>
            <p className="text-sm text-slate-400">
              This is how the non-block sections — header metadata, Prerequisites, TL;DR card, On
              This Page anchor bar, Practice Problems, References, and Closing note — assemble on the
              live page:
            </p>
          </div>

          <div className="rounded-3xl border border-indigo-500/30 bg-slate-950 p-6 sm:p-8 shadow-xl shadow-indigo-950/20">
            <CodelphiArticleBody article={SAMPLE_ARTICLE} />
          </div>
        </section>
      </main>
    </div>
  )
}

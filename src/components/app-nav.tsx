import Link from 'next/link'
import type { UserRole } from '@/types/auth'

interface AppNavProps {
  activeTab: 'dashboard' | 'codyssey' | 'leaderboard' | 'events' | 'codelphi' | 'admin'
  role: UserRole
}

/**
 * Shared top navigation bar for authenticated pages.
 */
export function AppNav({ activeTab, role }: AppNavProps) {
  const isStaff = role === 'member' || role === 'lead'

  const linkClass = (tab: AppNavProps['activeTab']) =>
    `rounded-lg px-3 py-1.5 font-medium transition ${
      activeTab === tab
        ? 'bg-slate-800 text-white'
        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
    }`

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3.5">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <Link href="/dashboard" className="text-base font-bold tracking-tight text-white">
            CP-HUB
          </Link>

          <nav className="flex flex-wrap items-center gap-1.5 text-sm">
            <Link href="/dashboard" className={linkClass('dashboard')}>
              Dashboard
            </Link>
            <Link href="/codyssey" className={linkClass('codyssey')}>
              Codyssey
            </Link>
            <Link href="/leaderboard" className={linkClass('leaderboard')}>
              Leaderboard
            </Link>
            <Link href="/events" className={linkClass('events')}>
              Events
            </Link>
            <Link href="/codelphi" className={linkClass('codelphi')}>
              Codelphi
            </Link>
            {isStaff ? (
              <Link href="/admin" className={linkClass('admin')}>
                Admin
              </Link>
            ) : null}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {role === 'lead' ? (
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-300">
              Lead
            </span>
          ) : role === 'member' ? (
            <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-300">
              Member
            </span>
          ) : null}

          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  )
}

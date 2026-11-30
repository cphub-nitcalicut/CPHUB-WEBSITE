'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import type { UserProfile, UserRole } from '@/types/auth'

interface ManageUsersPanelProps {
  currentUserId: string
  users: UserProfile[]
}

function getRoleBadgeClass(role: UserRole): string {
  if (role === 'lead') return 'border-amber-500/30 bg-amber-500/10 text-amber-300'
  if (role === 'member') return 'border-sky-500/30 bg-sky-500/10 text-sky-300'
  return 'border-slate-700 bg-slate-800 text-slate-300'
}

/**
 * Lead-only panel to promote or demote other users between user, member, and lead.
 */
export function ManageUsersPanel({ currentUserId, users }: ManageUsersPanelProps) {
  const router = useRouter()
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [busyUserId, setBusyUserId] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return users.filter((user) => {
      if (roleFilter !== 'all' && user.role !== roleFilter) {
        return false
      }
      if (query) {
        const haystack = [user.name, user.cf_handle, user.batch_code, user.branch, user.role]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(query)) {
          return false
        }
      }
      return true
    })
  }, [users, roleFilter, searchQuery])

  const handleRoleChange = async (user: UserProfile, nextRole: UserRole) => {
    if (nextRole === user.role) return

    setBusyUserId(user.id)
    setStatusMessage(null)
    setError(null)

    try {
      const response = await fetch(`/api/users/${encodeURIComponent(user.id)}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: nextRole }),
      })

      const data = (await response.json()) as { error?: string }
      if (!response.ok) {
        setError(data.error ?? 'Failed to update user role.')
        return
      }

      setStatusMessage(
        `Updated ${user.name ?? user.cf_handle ?? 'user'} to ${nextRole}.`
      )
      router.refresh()
    } catch {
      setError('Network error while updating user role.')
    } finally {
      setBusyUserId(null)
    }
  }

  return (
    <section className="space-y-5 rounded-2xl border border-amber-500/25 bg-slate-900/80 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Manage User Roles</h2>
          <p className="text-xs text-slate-400">
            Lead-only access control: promote or demote other users to Member or Lead.
          </p>
        </div>

        <span className="text-xs font-medium text-slate-400">
          {filteredUsers.length} of {users.length} users
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <select
          aria-label="Filter users by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-indigo-400 focus:outline-none"
        >
          <option value="all">All Roles</option>
          <option value="user">Users</option>
          <option value="member">Members</option>
          <option value="lead">Leads</option>
        </select>

        <input
          type="search"
          placeholder="Search name, CF handle, batch, branch..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
        />
      </div>

      {statusMessage ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          {statusMessage}
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-200"
        >
          {error}
        </div>
      ) : null}

      {filteredUsers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center text-sm text-slate-400">
          No matching users found.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-3">User</th>
                <th className="px-3 py-2.5">CF Handle</th>
                <th className="px-3 py-2.5">Batch / Branch</th>
                <th className="px-3 py-2.5">Current Role</th>
                <th className="py-2.5 pl-3 text-right">Set Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredUsers.map((user) => {
                const isSelf = user.id === currentUserId
                const displayName = user.name ?? user.cf_handle ?? 'User'
                const isBusy = busyUserId === user.id

                return (
                  <tr key={user.id} className={isSelf ? 'bg-indigo-500/5' : 'hover:bg-slate-800/25'}>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        {user.avatar_url ? (
                          <Image
                            src={user.avatar_url}
                            alt={displayName}
                            width={28}
                            height={28}
                            className="h-7 w-7 rounded-full border border-slate-700 object-cover"
                          />
                        ) : (
                          <div className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-[11px] font-bold text-slate-300">
                            {displayName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-white">{displayName}</span>
                          {isSelf ? (
                            <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                              You
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3 font-mono text-indigo-300">
                      {user.cf_handle ?? 'Unverified'}
                    </td>

                    <td className="px-3 py-3 font-mono uppercase text-slate-400">
                      {[user.batch_code, user.branch].filter(Boolean).join(' · ') || '—'}
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${getRoleBadgeClass(user.role)}`}
                      >
                        {user.role}
                      </span>
                    </td>

                    <td className="py-3 pl-3 text-right">
                      {isSelf ? (
                        <span className="text-[11px] text-slate-500">Cannot edit own role</span>
                      ) : (
                        <select
                          aria-label={`Set role for ${displayName}`}
                          value={user.role}
                          disabled={isBusy}
                          onChange={(e) => handleRoleChange(user, e.target.value as UserRole)}
                          className="cursor-pointer rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-medium text-slate-200 focus:border-indigo-400 focus:outline-none disabled:opacity-50"
                        >
                          <option value="user">User</option>
                          <option value="member">Member</option>
                          <option value="lead">Lead</option>
                        </select>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

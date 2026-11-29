import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AppNav } from '@/components/app-nav'
import { fetchCodeforcesUser } from '@/lib/codeforces'
import { getAuthenticatedProfile } from '@/lib/users'

export default async function DashboardPage() {
  const auth = await getAuthenticatedProfile()

  if (!auth) {
    redirect('/login')
  }

  const { user, profile } = auth

  if (!profile?.cf_handle) {
    redirect('/verify')
  }

  let cfUser = null
  try {
    cfUser = await fetchCodeforcesUser(profile.cf_handle)
  } catch {
    // Render dashboard even if Codeforces API is momentarily slow or unavailable.
  }

  const fullName =
    profile.name ??
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.name as string | undefined) ??
    'Signed-in User'
  const avatarUrl =
    profile.avatar_url ??
    (user.user_metadata?.avatar_url as string | undefined) ??
    (user.user_metadata?.picture as string | undefined)

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <AppNav activeTab="dashboard" role={profile.role} />

      <main className="mx-auto flex max-w-4xl items-center justify-center px-4 py-12">
        <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl backdrop-blur">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {avatarUrl ? (
                <Image
                  src={avatarUrl}
                  alt={fullName}
                  width={56}
                  height={56}
                  className="h-14 w-14 rounded-full border border-slate-700 object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-slate-700 bg-indigo-500/20 text-lg font-bold text-indigo-300">
                  {fullName.charAt(0).toUpperCase()}
                </div>
              )}

              <div>
                <h1 className="text-xl font-bold text-white">{fullName}</h1>
                <p className="text-sm text-slate-400">{user.email}</p>
              </div>
            </div>

            <Link
              href="/events"
              className="inline-flex items-center justify-center rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400"
            >
              Browse Events →
            </Link>
          </div>

          <dl className="mt-8 grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">Batch</dt>
              <dd className="mt-1 font-mono uppercase text-slate-200">
                {profile.batch_code ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Branch
              </dt>
              <dd className="mt-1 font-mono uppercase text-slate-200">{profile.branch ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">Role</dt>
              <dd className="mt-1 capitalize text-slate-200">{profile.role}</dd>
            </div>
          </dl>

          <section className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-medium uppercase tracking-wider text-emerald-400">
                  Verified Codeforces Account
                </span>
                <h2 className="mt-1 text-lg font-bold text-white">
                  <a
                    href={`https://codeforces.com/profile/${encodeURIComponent(profile.cf_handle)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    {profile.cf_handle}
                  </a>
                </h2>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-medium capitalize text-emerald-300">
                {cfUser?.rank ?? 'Verified'}
              </span>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-emerald-500/15 pt-4 text-sm">
              <div>
                <dt className="text-xs text-slate-400">Current Rating</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold text-white">
                  {cfUser?.rating ?? 'Unrated'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Max Rating</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold text-white">
                  {cfUser?.maxRating ?? 'Unrated'}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </main>
    </div>
  )
}

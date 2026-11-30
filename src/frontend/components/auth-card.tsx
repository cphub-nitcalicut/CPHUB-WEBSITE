import { GoogleSignInButton } from '@/frontend/components/google-sign-in-button'

interface AuthCardProps {
  error?: string
  errorDescription?: string
  nextPath?: string
}

/**
 * Shared sign-in card rendered on the home and /login routes.
 */
export function AuthCard({ error, errorDescription, nextPath }: AuthCardProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl backdrop-blur">
        <div className="mb-8 space-y-2 text-center">
          <span className="inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            CP-HUB Auth
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-white">Sign in to your account</h1>
          <p className="text-sm text-slate-400">
            Authenticate securely using your Google account via Supabase.
          </p>
        </div>

        {error ? (
          <div
            role="alert"
            className="mb-5 space-y-1 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            <p className="font-medium">Authentication failed ({error}).</p>
            {errorDescription ? (
              <p className="text-xs text-red-300/90">{errorDescription}</p>
            ) : (
              <p className="text-xs text-red-300/90">
                Verify your Supabase Google provider and redirect URLs, then try again.
              </p>
            )}
          </div>
        ) : null}

        <GoogleSignInButton nextPath={nextPath} />

        <p className="mt-6 text-center text-xs text-slate-500">
          Sessions are stored in HTTP cookies and refreshed automatically on every request.
        </p>
      </div>
    </main>
  )
}

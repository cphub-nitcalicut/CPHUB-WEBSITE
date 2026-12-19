# CP-HUB Architecture & Design Notes

This project follows the standard **Next.js App Router** layout (`src/app/`, `src/components/`, `src/lib/`, `src/types/`).

## Directory Conventions

- **`src/app/`** — App Router pages, layouts, and API/auth `route.ts` handlers.
  - Pages are thin Server Components: they verify auth/role via `src/lib/services/users.ts`, fetch data via `src/lib/services/*`, and pass typed props to `src/components/views/*`.
  - API endpoints live directly at `src/app/api/**/route.ts` and delegate domain logic to `src/lib/services/*`.
- **`src/components/`** — UI layer (`views/` for full-page layouts, root `src/components/*.tsx` for reusable/interactive client components). Components never import server-only modules (`admin.ts`, `server.ts`, or `src/lib/services/*`).
- **`src/lib/supabase/`** — Supabase helpers:
  - `client.ts` — Browser client (`NEXT_PUBLIC_*` only)
  - `server.ts` — Request-scoped SSR client using async `cookies()`
  - `admin.ts` — Service-role client (`SUPABASE_SERVICE_ROLE_KEY`, **server-only**)
  - `proxy.ts` — Session refresh & unauthenticated route redirects (called by `src/proxy.ts`)
  - `request-origin.ts` — Proxy-aware origin resolution (`x-forwarded-host` / `x-forwarded-proto`) for production deployments such as Vercel
- **`src/lib/services/`** — Server-side business logic (`users.ts`, `codeforces.ts`, `events.ts`, `formula.ts`, `ranklist.ts`, `leaderboard.ts`, `point-events.ts`, `codelphi.ts`, `codelphi-storage.ts`).
- **`src/types/`** — Pure TypeScript contracts (`auth.ts`, `codeforces.ts`, `events.ts`, `codelphi.ts`) shared between server routes and UI components.

---

## Security & Integrity Boundaries

1. **Email & Profile Enforcement (Postgres Triggers)**
   - `handle_new_user()` restricts sign-ups to `@nitc.ac.in` and parses `batch_code` and `branch` from the institutional email format.
   - `public.users` revokes client-side updates on `role` and `cf_handle`; only `name` is editable by authenticated users.
2. **Invite Link Protection**
   - `cf_group_url` and `whatsapp_group_url` on `public.events` are revoked from direct `anon` and `authenticated` `SELECT` queries.
   - Server queries only populate those fields when `event_registrations.status = 'registered'`.
3. **Server-Only Codeforces Verification**
   - `public.cf_verifications` revokes all `anon` and `authenticated` permissions.
   - Tokens (`cphub-<hex>`) expire in 15 minutes and are written/checked only on the server using `createAdminClient()`.
4. **Safe Scoring Formula Evaluation**
   - `compileRankFormula()` in `src/lib/services/formula.ts` uses a custom tokenizer and recursive-descent parser—never `eval()` or `Function()`.
5. **Leaderboard & Ranklist Idempotency**
   - `point_events_contest_user_key` guarantees at most one ranklist entry (`rank is not null`) per `(contest_id, user_id)`, while allowing any number of manual bonus/adjustment rows (`rank is null`).
   - Re-uploading a contest ranklist replaces only rows with `rank is not null`, preserving manual bonuses.
   - `public.recompute_event_leaderboard(uuid)` atomically rebuilds `public.event_leaderboard` from active registrations (`status = 'registered'`) and non-voided `point_events` (`is_voided = false`).
6. **Public Leaderboard Role Privacy**
   - `LeaderboardEntry` exposes only `isMember: boolean` (`role !== 'user'`), signaling both `member` and `lead` accounts uniformly as **Member** on leaderboards.
7. **Codelphi Draft Privacy & Structured JSONB Validation**
   - `codelphi_issues` RLS only exposes `status = 'published'` rows publicly; drafts are readable only by `member` and `lead`.
   - `validateCodelphiPayload()` in `src/lib/services/codelphi.ts` validates every `ArticleBlock` variant and checks `http(s)` URLs on `image`, `practice`, and `references` entries before writing to Postgres.

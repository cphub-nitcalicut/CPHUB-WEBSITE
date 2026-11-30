# CP-HUB Architecture & Team Split

This repository separates **Backend** and **Frontend** responsibilities into literal `src/backend/` and `src/frontend/` folders, connected via a shared TypeScript contract (`src/types/`) and Next.js App Router glue (`src/app/`).

## Folder Ownership

### Shared Contract (Agreed by Both Teams)
- `src/types/` — Pure TypeScript interfaces/unions only (zero runtime imports):
  - `auth.ts` (`UserRole`, `UserProfile`)
  - `codeforces.ts` (`CodeforcesUser`, `PendingVerificationState`)
  - `events.ts` (`RegistrationStatus`, `ContestStatus`, `ContestRecord`, `AdminContestRecord`, `EventSummary`, `EventDetail`, `EventOption`, `RanklistUploadResult`, `LeaderboardEntry`, `PointEventSort`, `RegisteredParticipant`, `PointEventRecord`)
- `src/shared/` — Pure environment-agnostic utilities (`slug.ts`).

---

### Backend Team (`src/backend/` + `sqlCommands.sql`)
Owns database schema, auth/session management, external APIs, business logic, and API route handlers:

- `sqlCommands.sql` — PostgreSQL tables, triggers, indexes, and RLS policies.
- `src/backend/supabase/` — Server-only Supabase clients & Next.js session proxy:
  - `env.ts` (`getSupabaseEnv`, `getSupabaseServiceRoleKey`)
  - `server.ts` (request-scoped cookie client)
  - `admin.ts` (service-role client; **server-only**)
  - `proxy.ts` (`updateSession` route guard)
- `src/backend/services/` — Server-side queries and domain logic:
  - `users.ts` (`getUserProfile`, `getAuthenticatedProfile`, `isHandleClaimedByAnotherUser`)
  - `codeforces.ts` (`isValidCodeforcesHandle`, `fetchCodeforcesUser`)
  - `events.ts` (`getEventsForUser`, `getEventDetailForUser`, `getCurrentSeasonEvent`, `setCurrentSeasonEvent`, `getContestsForAdmin`, validators)
  - `formula.ts` (`compileRankFormula` safe math parser for `f(x)`)
  - `ranklist.ts` (`parseRanklistSpreadsheet`, `applyContestRanklist`)
  - `leaderboard.ts` (`recomputeEventLeaderboard`, `getEventLeaderboard`)
  - `point-events.ts` (`getPointEventsForAdmin`, `getRegisteredParticipantsByEvent`, `createManualPointEvent`, `setPointEventVoidStatus`, `deletePointEvent`)
- `src/backend/handlers/` — Full HTTP handlers for every API & auth endpoint:
  - `auth-callback.ts` (`GET /auth/callback`), `auth-signout.ts` (`POST /auth/signout`)
  - `codeforces-start.ts` (`POST`, `DELETE /api/codeforces/start`)
  - `codeforces-verify.ts` (`POST /api/codeforces/verify`)
  - `events.ts` (`POST /api/events`)
  - `events-slug.ts` (`PATCH /api/events/[slug]`)
  - `events-register.ts` (`POST /api/events/[slug]/register`)
  - `events-recompute.ts` (`POST /api/events/[slug]/recompute`)
  - `contests.ts` (`POST /api/contests`)
  - `contests-id.ts` (`PATCH /api/contests/[id]`)
  - `contests-ranklist.ts` (`POST /api/contests/[id]/ranklist` multipart `file` + `formula`)
  - `point-events.ts` (`POST /api/point-events`, lead-only)
  - `point-events-id.ts` (`PATCH`, `DELETE /api/point-events/[id]`, lead-only)

---

### Frontend Team (`src/frontend/`)
Owns all UI components, page views, styling, client state, and `fetch('/api/...')` calls:

- `src/frontend/views/` — Page-level UI views receiving typed props from `src/app/**/page.tsx`:
  - `dashboard-view.tsx` (`/dashboard`)
  - `events-view.tsx` (`/events`)
  - `event-detail-view.tsx` (`/events/[slug]`)
  - `leaderboard-view.tsx` (`/leaderboard`)
  - `no-current-season-view.tsx` (empty state when no active season is set)
  - `admin-view.tsx` (`/admin`)
- `src/frontend/components/` — Reusable & interactive (`'use client'`) components:
  - `app-nav.tsx`, `auth-card.tsx`, `google-sign-in-button.tsx`, `codeforces-verify-card.tsx`
  - `create-event-panel.tsx`, `event-lead-controls.tsx`, `event-register-button.tsx`, `recompute-leaderboard-button.tsx`, `event-leaderboard.tsx`
  - `create-contest-panel.tsx`, `contest-status-control.tsx`, `admin-contest-card.tsx`, `manage-point-events-panel.tsx`
- `src/frontend/lib/` — Client/UI helpers (`format.ts`, `supabase-browser.ts`).
- `src/app/layout.tsx` & `src/app/globals.css` — Root shell and Tailwind CSS v4 styles.

---

### Next.js Routing Glue (`src/app/` & `src/proxy.ts`)
Next.js requires route files (`route.ts`, `page.tsx`, `proxy.ts`) in `src/app/` and `src/proxy.ts`:
- Every `src/app/api/**/route.ts` and `src/app/auth/**/route.ts` is a 1-line re-export from `@/backend/handlers/*`.
- Every `src/app/**/page.tsx` checks auth/role via `src/backend/services/*` and renders the matching `src/frontend/views/*` or `src/frontend/components/*`.

## Rules of Thumb
1. **`src/frontend/` must never import from `src/backend/`, and `src/backend/` must never import from `src/frontend/`.**
2. **All `/api/*` handlers return `{ error: string }` on non-2xx responses.**
3. **When adding a feature:** agree on `src/types/*` + `/api/*` JSON contracts first, then Backend (`src/backend/`) and Frontend (`src/frontend/`) work in parallel.

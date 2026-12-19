# CP-HUB NITC Website

Official portal for **CP-HUB (NIT Calicut)** built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, and **Supabase (Auth + PostgreSQL)**.

It handles NITC-only Google authentication, Codeforces handle ownership verification, seasonal event registrations (such as Codyssey), contest scheduling, automated ranklist scoring via custom formulas, materialized event leaderboards, and lead-only point adjustments.

---

## Tech Stack

- **Framework:** Next.js `16.4.6` (App Router, Turbopack, Server Components, Route Handlers, `proxy.ts`)
- **Language:** TypeScript (strict mode)
- **UI & Styling:** React `19.3`, Tailwind CSS v4
- **Auth & Database:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`, PostgreSQL + RLS + PL/pgSQL triggers/RPCs)
- **Spreadsheet Parsing:** `xlsx` (`.xlsx`, `.xls`, `.csv`)

---

## Current Features

### 1. NITC Google Authentication & Automatic Profile Extraction
- Users sign in with Google via Supabase PKCE OAuth (`/login` → `/auth/callback`).
- A PostgreSQL trigger (`public.handle_new_user` in `sqlCommands.sql`) enforces `@nitc.ac.in` email addresses and extracts:
  - `batch_code` (e.g. `b23`)
  - `branch` (e.g. `cs` from `name_b230123cs@nitc.ac.in`)
- Subsequent logins refresh `avatar_url` via `public.sync_user_avatar`.
- `src/proxy.ts` refreshes session cookies on every request and protects `/dashboard`, `/verify`, `/events`, `/codyssey`, `/leaderboard`, and `/admin`.

### 2. Codeforces Handle Verification (`/verify`)
- After signing in with Google, users without a verified `cf_handle` are routed to `/verify`.
- Users enter their Codeforces handle → the backend verifies it exists via the public Codeforces `user.info` API and ensures no other account has claimed it.
- The server generates a 15-minute one-time token (`cphub-<hex>`) stored in the server-only `public.cf_verifications` table.
- Once the user places the token in their Codeforces profile (**First name (in English)** at `codeforces.com/settings/social`) and clicks **Verify Handle**, the server verifies it live and links the canonical `cf_handle` to `public.users`.

### 3. Dashboard (`/dashboard`)
- Displays the user's NITC profile (`name`, `email`, `batch_code`, `branch`, `role`) and live Codeforces stats (`cf_handle`, `rank`, `rating`, `maxRating`).

### 4. Events & Registration-Gated Content (`/events`, `/events/[slug]`)
- `/events` groups events into **Current Events** (`is_registration_open = true`) and **Past Events** (`is_registration_open = false`), highlighting the active **Current Season**.
- On `/events/[slug]`:
  - **All authenticated users** can view the event details and **Leaderboard**.
  - **Only registered participants** (`status = 'registered'`) unlock the **Codeforces Group** link, **WhatsApp Group** invite link, **Upcoming Contests**, and **Past Contests**.
  - Direct client-side queries against `public.events` have `SELECT` revoked on `cf_group_url` and `whatsapp_group_url` so invite URLs cannot be read from Supabase directly.

### 5. Current Season Shortcuts (`/codyssey`, `/leaderboard`)
- Leads can mark **at most one** event as the active season (`is_current_season = true`, enforced by a PostgreSQL partial unique index).
- `/codyssey` automatically redirects to `/events/<current-season-slug>`.
- `/leaderboard` directly renders the leaderboard for the active current season.

### 6. Contests, Excel Ranklist Upload & Formula Scoring (`/admin`)
- **Members & Leads** can create contests inside events (with date & time pickers and status: `upcoming`, `past`, `cancelled`).
- **Upload Ranklist** (available next to each contest in `/admin` for `member` and `lead`):
  - Accepts `.xlsx`, `.xls`, or `.csv` spreadsheets containing `rank` and `cf_handle` columns.
  - Evaluates a custom scoring formula $f(x)$ where $x$ is the participant's rank (for example, `max(0, 75 - x) + 10`) using a safe recursive-descent math parser (`src/lib/services/formula.ts`—no `eval()`).
  - Creates `point_events` **only** for handles belonging to users actively registered for that event, and skips unregistered/unverified handles (reporting them in the upload summary).
  - Re-uploading a ranklist replaces only that contest's ranklist-generated rows (`rank is not null`), preserving any manual bonuses.

### 7. Materialized Leaderboard & Frontend Filters (`/leaderboard`, `/events/[slug]`)
- `public.event_leaderboard` stores precomputed `(event_id, user_id, total_points, rank, contests_played)` per event.
- Recomputed atomically via the `public.recompute_event_leaderboard(uuid)` Postgres function whenever a ranklist is uploaded, a user registers, a point event is added/voided/deleted, or staff click **Recompute Leaderboard** in `/admin`.
- Client-side filters (`src/components/event-leaderboard.tsx`):
  - **Batch** (`batch_code`)
  - **Branch** (`branch`)
  - **CP-HUB Member** (`Separate Ranklists` default splitting **Participants** vs **CP-HUB Members**, `Participants Only`, `CP-HUB Members Only`, or `Combined Ranklist`)
  - Leads are shown simply as **Member** on the public leaderboard.

### 8. Lead-Only Individual Point Events Ledger & User Role Management (`/admin`)
- **Leads only** can inspect all `point_events`, filter by Event/Contest, search by handle/name/remark, and sort by date, points, or contest.
- Leads can **+ Add Manual Points** (positive bonuses or negative penalties) linked to an event (and optionally a specific contest) with an optional `remark` (e.g., `"Hosted Round 2"`).
- Leads can **Void / Restore** (`is_voided`) or permanently **Delete** individual `point_events`; every change automatically recomputes that event's leaderboard.
- Leads can also **promote or demote any other user** (`user`, `member`, `lead`) from the **Manage User Roles** table in `/admin` (self-role edits are blocked to prevent accidental lockout).

### 9. Codelphi Editorial Articles (`/codelphi`, `/codelphi/[slug]`, `/admin`)
- **Members & Leads** can author structured Codelphi articles in `/admin` using the visual block editor (no raw JSON required):
  - Reorderable **Sections** and **Blocks** supporting all 10 block types (`paragraph` with inline Bold/Italic/Code toolbar, `heading`, `list`, `callout`, `steps`, `table` grid, `code`, `image`, `figure`, `quote`).
  - **Automatic Image Uploads:** Drag-and-drop, paste (`Ctrl+V`), or pick PNG/JPG/WebP/GIF images (up to 5 MB) directly inside the editor; `/api/codelphi/upload` uploads them to the public `codelphi-assets` Supabase Storage bucket and fills in the URL automatically.
  - Visual **Practice Problems** and **References** editors plus a **Live Preview** tab before publishing.
  - **Authoring Guide (`/admin/codelphi-guide`):** Accessible from the Codelphi Articles header in `/admin`, documenting the workflow, inline formatting, image uploads, and live published previews of every block and article section.
- Articles can be saved as **Draft**, **Published**, reverted to **Draft**, edited, previewed, or deleted—with automatic path revalidation on `/codelphi` and `/codelphi/[slug]`.
- `/codelphi` displays published issues with search and topic-chip filtering; `/codelphi/[slug]` renders the full editorial reading view (and lets staff preview drafts).

---

## Role Permissions

| Capability | `user` | `member` | `lead` |
| :--- | :---: | :---: | :---: |
| Sign in (`@nitc.ac.in`), verify CF handle, register for open events | Yes | Yes | Yes |
| View `/dashboard`, `/events`, `/codyssey`, `/leaderboard`, `/codelphi` | Yes | Yes | Yes |
| Access `/admin` | No | Yes | Yes |
| Create contests, update contest status, upload ranklists, recompute leaderboards | No | Yes | Yes |
| Create, edit, publish/draft, preview, and delete Codelphi articles | No | Yes | Yes |
| Create events, close/reopen registrations, set current season | No | No | Yes |
| View, add manual bonuses (`remark`), void/restore, or delete individual `point_events` | No | No | Yes |
| Promote or demote other users' roles (`user` / `member` / `lead`) | No | No | Yes |

---

## Repository Structure

Standard Next.js App Router layout:

```text
.
├── public/                     # Static assets (e.g. testExcel.xml)
├── sqlCommands.sql             # Complete PostgreSQL schema, triggers, RLS, and RPCs
├── ARCHITECTURE.md             # Security model, data flow, and design notes
├── .env.example                # Environment variable template
├── next.config.ts              # Next.js configuration (allows Google avatars)
└── src/
    ├── proxy.ts                # Next.js 16 request proxy (session refresh & route protection)
    ├── types/                  # Shared TypeScript interfaces (auth, codeforces, events, codelphi)
    ├── lib/
    │   ├── format.ts           # Deterministic IST date formatting & slug normalization
    │   ├── supabase/           # Supabase clients (client, server, admin, proxy, env, origin)
    │   └── services/           # Server-side business logic (users, codeforces, events,
    │                           #   leaderboard, point-events, ranklist, formula, codelphi)
    ├── components/
    │   ├── views/              # Page-level UI views (dashboard, events, event-detail,
    │   │                       #   leaderboard, codelphi-list, codelphi-article,
    │   │                       #   codelphi-guide, admin, no-current-season)
    │   └── *.tsx               # Reusable & client components (nav, forms, tables, buttons)
    └── app/
        ├── layout.tsx          # Root HTML shell
        ├── globals.css         # Tailwind CSS v4 styles
        ├── page.tsx            # / (redirects signed-in users or shows Google sign-in)
        ├── login/page.tsx      # /login (with OAuth error banner)
        ├── verify/page.tsx     # /verify (Codeforces onboarding)
        ├── dashboard/page.tsx  # /dashboard
        ├── events/page.tsx     # /events
        ├── events/[slug]/page.tsx
        ├── codyssey/page.tsx   # /codyssey -> current season event
        ├── leaderboard/page.tsx# /leaderboard -> current season leaderboard
        ├── codelphi/page.tsx   # /codelphi -> published editorial archive
        ├── codelphi/[slug]/page.tsx
        ├── admin/page.tsx      # /admin (member/lead workspace)
        ├── admin/codelphi-guide/page.tsx
        │                       # /admin/codelphi-guide (authoring guide + live block catalog)
        ├── auth/               # callback & signout route handlers
        └── api/                # REST JSON & multipart route handlers
```

---

## Local Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure `.env.local`
Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-secret-or-service-role-key
```

> Never prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`.

### 3. Set Up Supabase Database
Run the SQL in `sqlCommands.sql` inside your **Supabase SQL Editor**. Note that `sqlCommands.sql` defines `public.handle_new_user()`—ensure the `on_auth_user_created` trigger on `auth.users` calls `public.handle_new_user()`:

```sql
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

To grant yourself initial `lead` privileges, update your row in `public.users` (`role = 'lead'`) in Supabase after signing in once.

### 4. Configure Google OAuth + Supabase Auth
1. In **Google Cloud Console**, create a Web OAuth client:
   - **Authorized JavaScript origins:** `http://localhost:3000`, `https://<your-project-ref>.supabase.co`
   - **Authorized redirect URIs:** `https://<your-project-ref>.supabase.co/auth/v1/callback`
2. In **Supabase → Authentication → Sign In / Providers → Google**, enable Google and paste your Client ID and Client Secret.
3. In **Supabase → Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** `http://localhost:3000/auth/callback`

### 5. Run Locally
```bash
npm run dev
```

Open `http://localhost:3000`.

---

## API Reference

All non-2xx API responses return `{ "error": "..." }`.

| Endpoint | Method | Access | Purpose |
| :--- | :---: | :--- | :--- |
| `/auth/callback` | `GET` | Public | Exchanges Google/Supabase PKCE code for session cookies |
| `/auth/signout` | `POST` | Authenticated | Signs out and redirects to `/login` |
| `/api/codeforces/start` | `POST` | Authenticated | Validates handle and creates 15-min token in `cf_verifications` |
| `/api/codeforces/start` | `DELETE` | Authenticated | Clears pending verification token |
| `/api/codeforces/verify` | `POST` | Authenticated | Verifies token via Codeforces `user.info` and saves `cf_handle` |
| `/api/events` | `POST` | `lead` | Creates a new event |
| `/api/events/[slug]` | `PATCH` | `lead` | Updates `isRegistrationOpen` and/or `isCurrentSeason` |
| `/api/events/[slug]/register` | `POST` | CF-verified user | Registers user for an open event & recomputes leaderboard |
| `/api/events/[slug]/recompute` | `POST` | `member`, `lead` | Recomputes materialized leaderboard for the event |
| `/api/contests` | `POST` | `member`, `lead` | Creates a contest inside an event |
| `/api/contests/[id]` | `PATCH` | `member`, `lead` | Updates contest `status` (`upcoming` / `past` / `cancelled`) |
| `/api/contests/[id]/ranklist` | `POST` | `member`, `lead` | Multipart `file` + `formula`; creates `point_events` & recomputes leaderboard |
| `/api/point-events` | `POST` | `lead` | Adds manual bonus/adjustment with optional `remark` & recomputes leaderboard |
| `/api/point-events/[id]` | `PATCH` | `lead` | Sets `isVoided` on a `point_event` & recomputes leaderboard |
| `/api/point-events/[id]` | `DELETE` | `lead` | Deletes a `point_event` & recomputes leaderboard |
| `/api/users/[id]/role` | `PATCH` | `lead` | Updates another user's role (`user` / `member` / `lead`) |
| `/api/codelphi` | `GET` | Public / Staff | Lists published issues (or all drafts + published with `?scope=admin`) |
| `/api/codelphi` | `POST` | `member`, `lead` | Creates a new Codelphi article (`draft` or `published`) |
| `/api/codelphi/upload` | `POST` | `member`, `lead` | Uploads PNG/JPG/WebP/GIF image (≤ 5 MB) to Supabase Storage `codelphi-assets` |
| `/api/codelphi/[id]` | `GET` | `member`, `lead` | Fetches full Codelphi article JSON for editing |
| `/api/codelphi/[id]` | `PATCH` | `member`, `lead` | Updates article content or toggles `status` (`draft` / `published`) |
| `/api/codelphi/[id]` | `DELETE` | `member`, `lead` | Deletes a Codelphi article |

---

## Verification & Scripts

```bash
npx tsc --noEmit   # TypeScript check
npm run lint       # ESLint (eslint-config-next)
npm run build      # Production build (Turbopack)
npm run start      # Run production server locally
```

---

## Deploying to Vercel

1. Push your repository to GitHub (`.env.local` is gitignored).
2. Import the repository into Vercel and configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
3. Update **Supabase → URL Configuration** (`Site URL` and `Redirect URLs` with `https://<your-domain>/auth/callback`).
4. Add `https://<your-domain>` to **Google Cloud Console → Authorized JavaScript origins** and ensure the OAuth consent screen is published (**In production** or **Internal**).

create type user_role as enum ('user', 'member', 'lead');

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  avatar_url text,
  role user_role not null default 'user',
  cf_handle text,  -- set only after successful verification
  created_at timestamptz not null default now(),
  batch_code text,
  branch text
);


create unique index users_cf_handle_key
  on public.users (lower(cf_handle)) where cf_handle is not null;

  -- Pending Codeforces verification attempts (server-only)
create table public.cf_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  handle text not null,
  token text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  email_parts text[];
  extracted_batch text;
  extracted_branch text;
begin
  -- Enforce NITC email domain
  if new.email is null
     or lower(new.email) not like '%@nitc.ac.in' then
    raise exception 'Only NITC email addresses are allowed';
  end if;

  -- Extract batch code (e.g. b23) and branch code (last 2 letters before @nitc.ac.in, e.g. cs)
  email_parts := regexp_match(
    lower(new.email),
    '_([a-z][0-9]{2})[0-9]+([a-z]{2})@nitc\.ac\.in$'
  );

  if email_parts is null then
    raise exception 'Invalid NITC email format';
  end if;

  extracted_batch := email_parts[1];
  extracted_branch := email_parts[2];

  insert into public.users (id, name, avatar_url, batch_code, branch)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name'
    ),
    coalesce(
      new.raw_user_meta_data->>'avatar_url',
      new.raw_user_meta_data->>'picture'
    ),
    extracted_batch,
    extracted_branch
  );

  return new;
end;
$$;

-- Keep the avatar fresh on later logins
create function public.sync_user_avatar()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  update public.users
  set avatar_url = coalesce(
        new.raw_user_meta_data->>'avatar_url',
        new.raw_user_meta_data->>'picture',
        avatar_url)
  where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_updated
  after update on auth.users
  for each row execute function public.sync_user_avatar();

-- Row Level Security: users
alter table public.users enable row level security;

create policy "read users" on public.users
  for select using (true);

create policy "update own row" on public.users
  for update using (auth.uid() = id);

-- clients may only edit their own name, never role or cf_handle
revoke update on public.users from authenticated;
grant update (name) on public.users to authenticated;

-- Row Level Security: cf_verifications (no policies = no client access)
alter table public.cf_verifications enable row level security;
revoke all on public.cf_verifications from anon, authenticated;

-- ============================================================
-- Events & Event Registrations
-- ============================================================

create type registration_status as enum ('registered', 'banned', 'withdrawn');

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  cf_group_url text,
  whatsapp_group_url text,
  is_registration_open boolean not null default true,
  is_current_season boolean not null default false,
  created_by uuid not null references public.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create unique index events_single_current_season_key
  on public.events (is_current_season)
  where is_current_season = true;

create table public.event_registrations (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  status registration_status not null default 'registered',
  registered_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

-- Row Level Security: events
alter table public.events enable row level security;

create policy "read events" on public.events
  for select using (true);

create policy "leads create events" on public.events
  for insert with check (
    created_by = auth.uid()
    and exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'lead'
    )
  );

create policy "leads update events" on public.events
  for update using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'lead'
    )
  );

-- Hide invite links from direct client queries; server returns them only to registered users
revoke select on public.events from anon, authenticated;
grant select (id, slug, title, description, is_registration_open, is_current_season, created_by, created_at)
  on public.events to anon, authenticated;

-- Row Level Security: event_registrations
alter table public.event_registrations enable row level security;

create policy "read own or lead registrations" on public.event_registrations
  for select using (
    auth.uid() = user_id
    or exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'lead'
    )
  );

create policy "verified users register for open events" on public.event_registrations
  for insert with check (
    auth.uid() = user_id
    and status = 'registered'
    and exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.cf_handle is not null
    )
    and exists (
      select 1 from public.events e
      where e.id = event_id and e.is_registration_open = true
    )
  );

-- ============================================================
-- Contests
-- ============================================================

create type contest_status as enum ('upcoming', 'past', 'cancelled');

create table public.contests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  contest_url text,
  title text not null,
  description text,
  starts_at timestamptz not null,
  status contest_status not null default 'upcoming',
  created_by uuid not null references public.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index contests_event_id_starts_at_idx
  on public.contests (event_id, starts_at);

-- Row Level Security: contests
alter table public.contests enable row level security;

create policy "registered users and staff read contests" on public.contests
  for select using (
    exists (
      select 1 from public.event_registrations r
      where r.event_id = contests.event_id
        and r.user_id = auth.uid()
        and r.status = 'registered'
    )
    or exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('member', 'lead')
    )
  );

create policy "members and leads create contests" on public.contests
  for insert with check (
    created_by = auth.uid()
    and exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('member', 'lead')
    )
  );

create policy "members and leads update contests" on public.contests
  for update using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('member', 'lead')
    )
  );

-- ============================================================
-- Point Events
-- ============================================================

create table public.point_events (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  contest_id uuid references public.contests(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  rank integer,
  points numeric not null,
  is_voided boolean not null default false,
  created_at timestamptz not null default now(),
  remark text
);

create unique index point_events_contest_user_key
  on public.point_events (contest_id, user_id)
  where contest_id is not null and rank is not null;

create index point_events_event_user_active_idx
  on public.point_events (event_id, user_id)
  where is_voided = false;

-- Row Level Security: point_events
alter table public.point_events enable row level security;

create policy "read point events" on public.point_events
  for select using (true);

create policy "members and leads manage point events" on public.point_events
  for all using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('member', 'lead')
    )
  )
  with check (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('member', 'lead')
    )
  );

-- ============================================================
-- Event Leaderboard (materialized per event)
-- ============================================================

create table public.event_leaderboard (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  total_points numeric not null default 0,
  rank integer not null,
  contests_played integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create index event_leaderboard_rank_idx
  on public.event_leaderboard (event_id, rank, total_points desc);

-- Row Level Security: event_leaderboard (readable by anyone, even unregistered users)
alter table public.event_leaderboard enable row level security;

create policy "read event leaderboard" on public.event_leaderboard
  for select using (true);

create policy "members and leads manage event leaderboard" on public.event_leaderboard
  for all using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('member', 'lead')
    )
  )
  with check (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('member', 'lead')
    )
  );

-- Atomically recompute ranklist for a single event from registered users and non-voided point_events
create or replace function public.recompute_event_leaderboard(p_event_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  row_count integer;
begin
  delete from public.event_leaderboard
  where event_id = p_event_id;

  insert into public.event_leaderboard (
    event_id,
    user_id,
    total_points,
    rank,
    contests_played,
    updated_at
  )
  select
    r.event_id,
    r.user_id,
    coalesce(sum(pe.points), 0) as total_points,
    rank() over (order by coalesce(sum(pe.points), 0) desc)::integer as rank,
    count(distinct pe.contest_id)::integer as contests_played,
    now()
  from public.event_registrations r
  left join public.point_events pe
    on pe.event_id = r.event_id
   and pe.user_id = r.user_id
   and pe.is_voided = false
  where r.event_id = p_event_id
    and r.status = 'registered'
  group by r.event_id, r.user_id;

  get diagnostics row_count = row_count;
  return row_count;
end;
$$;

revoke all on function public.recompute_event_leaderboard(uuid) from public, anon, authenticated;
grant execute on function public.recompute_event_leaderboard(uuid) to service_role;

-- ============================================================
-- Codelphi Issues (Editorial / Blog Articles)
-- ============================================================

create type codelphi_status as enum ('draft', 'published');

create table public.codelphi_issues (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  issue_number integer,
  title text not null,
  summary text,
  dek text,
  topics text[] not null default '{}',
  reading_minutes integer not null default 5 check (reading_minutes > 0),
  status codelphi_status not null default 'draft',
  tldr jsonb not null default '[]'::jsonb,
  prerequisites text,
  sections jsonb not null default '[]'::jsonb,
  practice jsonb not null default '[]'::jsonb,
  article_references jsonb not null default '[]'::jsonb,
  closing text,
  published_at timestamptz,
  created_by uuid not null references public.users(id) on delete restrict,
  updated_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index codelphi_issues_published_issue_number_key
  on public.codelphi_issues (issue_number)
  where status = 'published' and issue_number is not null;

create index codelphi_issues_topics_gin_idx
  on public.codelphi_issues using gin (topics);

create index codelphi_issues_status_issue_idx
  on public.codelphi_issues (status, issue_number desc, published_at desc);

-- Auto-update updated_at on every row edit
create or replace function public.set_codelphi_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger on_codelphi_issue_updated
  before update on public.codelphi_issues
  for each row execute function public.set_codelphi_updated_at();

-- Row Level Security: codelphi_issues
alter table public.codelphi_issues enable row level security;

create policy "read published codelphi issues or staff drafts" on public.codelphi_issues
  for select using (
    status = 'published'
    or exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('member', 'lead')
    )
  );

create policy "members and leads manage codelphi issues" on public.codelphi_issues
  for all using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('member', 'lead')
    )
  )
  with check (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('member', 'lead')
    )
  );

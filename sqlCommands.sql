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
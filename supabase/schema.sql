-- Saving 404 cloud workspace schema.
-- Run this once in the Supabase SQL editor for a fresh project.
-- Access is limited to the signed-in user by row-level security.

create table if not exists public.workspaces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_workspace_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_workspace_updated_at on public.workspaces;
create trigger set_workspace_updated_at
before update on public.workspaces
for each row execute function public.set_workspace_updated_at();

alter table public.workspaces enable row level security;

drop policy if exists "read own workspace" on public.workspaces;
create policy "read own workspace" on public.workspaces
for select to authenticated
using (auth.uid() = user_id);

drop policy if exists "insert own workspace" on public.workspaces;
create policy "insert own workspace" on public.workspaces
for insert to authenticated
with check (auth.uid() = user_id);

drop policy if exists "update own workspace" on public.workspaces;
create policy "update own workspace" on public.workspaces
for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "delete own workspace" on public.workspaces;
create policy "delete own workspace" on public.workspaces
for delete to authenticated
using (auth.uid() = user_id);

revoke all on public.workspaces from anon, authenticated;
grant select, insert, update, delete on public.workspaces to authenticated;

-- ---------------------------------------------------------------
-- Shared groups: any signed-in account can join a group with a code.
-- The group's ledger is stored in public.groups.data; only members
-- can read it, and only members can change it.
-- ---------------------------------------------------------------

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  join_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index if not exists group_members_user_id_idx on public.group_members (user_id);

create or replace function public.set_group_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_group_updated_at on public.groups;
create trigger set_group_updated_at
before update on public.groups
for each row execute function public.set_group_updated_at();

alter table public.groups enable row level security;
alter table public.group_members enable row level security;

create or replace function public.is_group_member(target_group uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.group_members
    where group_id = target_group and user_id = auth.uid()
  )
$$;

revoke all on function public.is_group_member(uuid) from public, anon;
grant execute on function public.is_group_member(uuid) to authenticated;

drop policy if exists "read own groups" on public.groups;
create policy "read own groups" on public.groups
for select to authenticated
using (owner_id = auth.uid() or public.is_group_member(id));

revoke all on public.groups from anon, authenticated;
grant select on public.groups to authenticated;
revoke all on public.group_members from anon, authenticated;

create or replace function public.create_group(p_name text)
returns table (
  id uuid, owner_id uuid, name text, join_code text, data jsonb,
  updated_at timestamptz, role text, member_count integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  new_group public.groups;
begin
  if auth.uid() is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_name, ''))) < 2 then
    raise exception 'Group name is required' using errcode = '22023';
  end if;

  insert into public.groups (owner_id, name, data)
  values (auth.uid(), trim(p_name), '{}'::jsonb)
  returning * into new_group;

  insert into public.group_members (group_id, user_id, role)
  values (new_group.id, auth.uid(), 'owner');

  return query select
    new_group.id, new_group.owner_id, new_group.name, new_group.join_code,
    new_group.data, new_group.updated_at, 'owner'::text, 1;
end;
$$;

create or replace function public.join_group(p_code text)
returns table (
  id uuid, owner_id uuid, name text, join_code text, data jsonb,
  updated_at timestamptz, role text, member_count integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  target_group public.groups;
begin
  if auth.uid() is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;

  select g.* into target_group
  from public.groups g
  where g.join_code = upper(trim(p_code));

  if not found then
    raise exception 'No group found for that code' using errcode = 'P0002';
  end if;

  insert into public.group_members (group_id, user_id, role)
  values (target_group.id, auth.uid(), 'member')
  on conflict (group_id, user_id) do nothing;

  return query select
    g.id, g.owner_id, g.name, g.join_code, g.data, g.updated_at, gm.role,
    (select count(*)::int from public.group_members c where c.group_id = g.id)
  from public.groups g
  join public.group_members gm on gm.group_id = g.id
  where g.id = target_group.id and gm.user_id = auth.uid();
end;
$$;

create or replace function public.list_my_groups()
returns table (
  id uuid, owner_id uuid, name text, join_code text, data jsonb,
  updated_at timestamptz, role text, member_count integer
)
language sql
stable
security definer
set search_path = public
as $$
  select
    g.id, g.owner_id, g.name, g.join_code, g.data, g.updated_at, gm.role,
    (select count(*)::int from public.group_members c where c.group_id = g.id)
  from public.groups g
  join public.group_members gm on gm.group_id = g.id
  where gm.user_id = auth.uid()
  order by g.updated_at desc;
$$;

create or replace function public.update_group_data(p_group_id uuid, p_data jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_group_member(p_group_id) then
    raise exception 'Not a member of this group' using errcode = '42501';
  end if;

  update public.groups
  set data = p_data,
      name = coalesce(nullif(p_data->'circle'->>'name', ''), name)
  where id = p_group_id;
end;
$$;

revoke all on function public.create_group(text) from public, anon;
revoke all on function public.join_group(text) from public, anon;
revoke all on function public.list_my_groups() from public, anon;
revoke all on function public.update_group_data(uuid, jsonb) from public, anon;
grant execute on function public.create_group(text) to authenticated;
grant execute on function public.join_group(text) to authenticated;
grant execute on function public.list_my_groups() to authenticated;
grant execute on function public.update_group_data(uuid, jsonb) to authenticated;

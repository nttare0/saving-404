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

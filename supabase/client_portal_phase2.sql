-- ============================================================================
-- The Wedding Dreams — Client Portal Phase 2
-- Dedicated Live Decor & Site Updates Feed + Family Read-Only Share Link
-- ============================================================================
-- Idempotent migration script safe to run in the Supabase SQL Editor.
-- ============================================================================

-- 1. Extend client_events with Family Read-Only Share Link fields
alter table public.client_events
  add column if not exists family_share_token text,
  add column if not exists family_share_enabled boolean not null default false;

create unique index if not exists client_events_family_share_token_idx
  on public.client_events (family_share_token)
  where family_share_token is not null;

-- 2. Dedicated Live Decor & Site Updates Feed Table
create table if not exists public.event_decor_updates (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.client_events(id) on delete cascade,
  function_name text not null default 'General',
  title text not null,
  caption text,
  media_url text not null,
  media_type text not null check (media_type in ('image', 'video')),
  uploaded_by_name text default 'Studio Team',
  client_reaction text check (client_reaction in ('Love It', 'Needs Tweaks') or client_reaction is null),
  client_comment text,
  created_at timestamptz not null default now()
);

create index if not exists event_decor_updates_event_created_idx
  on public.event_decor_updates (event_id, created_at desc);

-- ============================================================================
-- Enable Row Level Security (RLS) on event_decor_updates
-- ============================================================================

alter table public.event_decor_updates enable row level security;

drop policy if exists "Clients read own decor updates" on public.event_decor_updates;
create policy "Clients read own decor updates"
  on public.event_decor_updates
  for select
  to authenticated
  using (
    exists (
      select 1 from public.client_events ce
      where ce.id = event_decor_updates.event_id
        and ce.client_user_id = auth.uid()
    )
  );

drop policy if exists "Clients react to own decor updates" on public.event_decor_updates;
create policy "Clients react to own decor updates"
  on public.event_decor_updates
  for update
  to authenticated
  using (
    exists (
      select 1 from public.client_events ce
      where ce.id = event_decor_updates.event_id
        and ce.client_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.client_events ce
      where ce.id = event_decor_updates.event_id
        and ce.client_user_id = auth.uid()
    )
  );

-- Restrict direct client column updates to reaction & feedback columns only
revoke update on public.event_decor_updates from authenticated;
grant update (client_reaction, client_comment) on public.event_decor_updates to authenticated;

-- Allow authenticated clients to update family share controls on their own event
drop policy if exists "Clients manage own family share link" on public.client_events;
create policy "Clients manage own family share link"
  on public.client_events
  for update
  to authenticated
  using (client_user_id = auth.uid())
  with check (client_user_id = auth.uid());

revoke update on public.client_events from authenticated;
grant update (family_share_token, family_share_enabled) on public.client_events to authenticated;

-- Optional Realtime support for live decor feed updates
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'event_decor_updates'
  ) then
    alter publication supabase_realtime add table public.event_decor_updates;
  end if;
end $$;

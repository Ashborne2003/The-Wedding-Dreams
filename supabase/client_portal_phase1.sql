-- ============================================================================
-- The Wedding Dreams — Unified Client Concierge Portal (/my-wedding)
-- ============================================================================
-- Idempotent migration script safe to run in the Supabase SQL Editor.
-- Creates client_profiles, client_shortlists, client_messages (Realtime),
-- client_events, event_checklist_items, and event_proposals with strict RLS.
-- ============================================================================

-- 1. Client Profiles
create table if not exists public.client_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  updated_at timestamptz not null default now()
);

-- 2. Client Saved Shortlists
create table if not exists public.client_shortlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('venue', 'vendor')),
  item_id text not null,
  item_name text not null,
  item_image text,
  item_location text,
  created_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);

create index if not exists client_shortlists_user_id_idx
  on public.client_shortlists (user_id, created_at desc);

-- 3. Live Client-Planner Chat & Decor Media Messages
create table if not exists public.client_messages (
  id uuid primary key default gen_random_uuid(),
  client_user_id uuid not null references auth.users(id) on delete cascade,
  sender_role text not null check (sender_role in ('client', 'admin')),
  sender_name text,
  message_text text,
  media_url text,
  media_type text check (media_type in ('image', 'video') or media_type is null),
  created_at timestamptz not null default now()
);

create index if not exists client_messages_user_created_idx
  on public.client_messages (client_user_id, created_at asc);

-- 4. Confirmed / Booked Client Wedding Events
create table if not exists public.client_events (
  id uuid primary key default gen_random_uuid(),
  client_user_id uuid unique references auth.users(id) on delete set null,
  lead_id text,
  couple_name text not null,
  client_email text not null,
  client_phone text,
  wedding_date date not null,
  wedding_city text,
  assigned_planner_name text default 'Varun',
  assigned_planner_phone text,
  status text default 'Active',
  created_at timestamptz not null default now()
);

create index if not exists client_events_email_idx
  on public.client_events (lower(client_email));

-- 5. Function-Wise Wedding Checklist Items
create table if not exists public.event_checklist_items (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.client_events(id) on delete cascade,
  function_name text not null,
  title text not null,
  description text,
  due_date date,
  owner_side text default 'Agency',
  status text default 'Pending',
  created_at timestamptz not null default now()
);

create index if not exists event_checklist_event_idx
  on public.event_checklist_items (event_id, created_at asc);

-- 6. Curated Venue & Vendor Proposals (With Live Client Approval & Feedback)
create table if not exists public.event_proposals (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.client_events(id) on delete cascade,
  category text not null,
  title text not null,
  subtitle text,
  price_estimate text,
  image_url text,
  planner_notes text,
  client_status text default 'Pending Review',
  client_feedback text,
  updated_at timestamptz not null default now()
);

create index if not exists event_proposals_event_idx
  on public.event_proposals (event_id, updated_at desc);

-- ============================================================================
-- Enable Row Level Security (RLS)
-- ============================================================================

alter table public.client_profiles enable row level security;
alter table public.client_shortlists enable row level security;
alter table public.client_messages enable row level security;
alter table public.client_events enable row level security;
alter table public.event_checklist_items enable row level security;
alter table public.event_proposals enable row level security;

-- client_profiles policies
drop policy if exists "Clients manage own profile" on public.client_profiles;
create policy "Clients manage own profile"
  on public.client_profiles
  for all
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- client_shortlists policies
drop policy if exists "Clients manage own shortlists" on public.client_shortlists;
create policy "Clients manage own shortlists"
  on public.client_shortlists
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- client_messages policies (clients read/insert own; active admin_users can read for Realtime)
drop policy if exists "Clients read own messages" on public.client_messages;
create policy "Clients read own messages"
  on public.client_messages
  for select
  to authenticated
  using (
    client_user_id = auth.uid()
    or exists (
      select 1 from public.admin_users au
      where au.id = auth.uid() and au.is_active = true
    )
  );

drop policy if exists "Clients send own messages" on public.client_messages;
create policy "Clients send own messages"
  on public.client_messages
  for insert
  to authenticated
  with check (client_user_id = auth.uid() and sender_role = 'client');

-- client_events policies
drop policy if exists "Clients read own event" on public.client_events;
create policy "Clients read own event"
  on public.client_events
  for select
  to authenticated
  using (client_user_id = auth.uid());

-- event_checklist_items policies
drop policy if exists "Clients read own checklist" on public.event_checklist_items;
create policy "Clients read own checklist"
  on public.event_checklist_items
  for select
  to authenticated
  using (
    exists (
      select 1 from public.client_events ce
      where ce.id = event_checklist_items.event_id
        and ce.client_user_id = auth.uid()
    )
  );

-- event_proposals policies (clients read & submit status/feedback on own proposals)
drop policy if exists "Clients read own proposals" on public.event_proposals;
create policy "Clients read own proposals"
  on public.event_proposals
  for select
  to authenticated
  using (
    exists (
      select 1 from public.client_events ce
      where ce.id = event_proposals.event_id
        and ce.client_user_id = auth.uid()
    )
  );

drop policy if exists "Clients update own proposal feedback" on public.event_proposals;
create policy "Clients update own proposal feedback"
  on public.event_proposals
  for update
  to authenticated
  using (
    exists (
      select 1 from public.client_events ce
      where ce.id = event_proposals.event_id
        and ce.client_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.client_events ce
      where ce.id = event_proposals.event_id
        and ce.client_user_id = auth.uid()
    )
  );

-- ============================================================================
-- Enable Supabase Realtime for Live Client-Planner Chat
-- ============================================================================
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'client_messages'
  ) then
    alter publication supabase_realtime add table public.client_messages;
  end if;
end $$;

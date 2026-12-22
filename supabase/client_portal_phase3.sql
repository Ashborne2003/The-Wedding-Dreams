-- ============================================================================
-- The Wedding Dreams — Client Portal Phase 3
-- Smart Guest List, Personalized Digital E-Invites & RSVP/Hospitality Tracking
-- ============================================================================
-- Idempotent migration script safe to run in the Supabase SQL Editor.
-- ============================================================================

-- 1. Extend client_events with invite_slug and structured wedding_functions
alter table public.client_events
  add column if not exists invite_slug text,
  add column if not exists wedding_functions jsonb not null default '[]'::jsonb;

create unique index if not exists client_events_invite_slug_idx
  on public.client_events (invite_slug)
  where invite_slug is not null;

-- 2. Event Guests & Personalized Invite Tokens
create table if not exists public.event_guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.client_events(id) on delete cascade,
  guest_name text not null,
  phone text,
  side text not null default 'Common' check (side in ('Bride Side', 'Groom Side', 'Common')),
  category text not null default 'Family' check (category in ('VIP', 'Close Family', 'Friends', 'Office', 'Family')),
  expected_headcount int not null default 2,
  is_outstation boolean not null default false,
  invited_functions text[] not null default array['Wedding', 'Reception'],
  invite_token text not null unique,
  invite_status text not null default 'Not Invited' check (invite_status in ('Not Invited', 'Invite Sent', 'Opened', 'RSVP Confirmed', 'Declined')),
  opened_at timestamptz,
  room_number text,
  hospitality_notes text,
  created_at timestamptz not null default now()
);

create index if not exists event_guests_event_created_idx
  on public.event_guests (event_id, created_at desc);

create unique index if not exists event_guests_invite_token_idx
  on public.event_guests (invite_token);

-- 3. Guest RSVPs & Travel / Dietary Logistics
create table if not exists public.guest_rsvps (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null unique references public.event_guests(id) on delete cascade,
  event_id uuid not null references public.client_events(id) on delete cascade,
  attending_status text not null check (attending_status in ('Yes', 'No', 'Maybe')),
  confirmed_adults int not null default 0,
  confirmed_kids int not null default 0,
  dietary_preference text not null default 'Veg' check (dietary_preference in ('Veg', 'Non-Veg', 'Jain', 'Mixed')),
  arrival_datetime text,
  travel_details text,
  pickup_needed boolean not null default false,
  message_for_couple text,
  submitted_at timestamptz not null default now()
);

create index if not exists guest_rsvps_event_idx
  on public.guest_rsvps (event_id, submitted_at desc);

-- ============================================================================
-- Enable Row Level Security (RLS)
-- ============================================================================

alter table public.event_guests enable row level security;
alter table public.guest_rsvps enable row level security;

drop policy if exists "Clients manage own event guests" on public.event_guests;
create policy "Clients manage own event guests"
  on public.event_guests
  for all
  to authenticated
  using (
    exists (
      select 1 from public.client_events ce
      where ce.id = event_guests.event_id
        and ce.client_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.client_events ce
      where ce.id = event_guests.event_id
        and ce.client_user_id = auth.uid()
    )
  );

drop policy if exists "Clients read own guest rsvps" on public.guest_rsvps;
create policy "Clients read own guest rsvps"
  on public.guest_rsvps
  for select
  to authenticated
  using (
    exists (
      select 1 from public.client_events ce
      where ce.id = guest_rsvps.event_id
        and ce.client_user_id = auth.uid()
    )
  );

-- Allow authenticated clients to update their own invite_slug & wedding_functions
grant update (invite_slug, wedding_functions) on public.client_events to authenticated;

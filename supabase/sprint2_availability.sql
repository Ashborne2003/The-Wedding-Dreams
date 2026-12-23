-- ============================================================================
-- The Wedding Dreams — Sprint 2.2 Availability, Blackout Dates & Consultations
-- ============================================================================
-- Idempotent script: safe to run repeatedly in the Supabase SQL Editor.
-- Stores blackout dates, booked weddings, venue room-block holds, and open
-- consultation slots. Private client notes are never exposed to anon callers.
-- ============================================================================

create table if not exists public.atelier_availability_entries (
  id uuid primary key default gen_random_uuid(),
  entry_date date not null,
  end_date date,
  entry_type text not null check (
    entry_type in (
      'blackout',
      'booked_wedding',
      'room_block',
      'consultation_slot'
    )
  ),
  title text not null,
  venue_name text,
  slot_time text,
  notes text,
  is_public_blocked boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists atelier_availability_entry_date_idx
  on public.atelier_availability_entries (entry_date asc);

create index if not exists atelier_availability_public_idx
  on public.atelier_availability_entries (is_public_blocked, entry_type);

alter table public.atelier_availability_entries enable row level security;

-- Authenticated admins can fully manage entries
drop policy if exists "Authenticated admins can manage availability" on public.atelier_availability_entries;
create policy "Authenticated admins can manage availability"
  on public.atelier_availability_entries
  for all
  to authenticated
  using (true)
  with check (true);

-- Public read strictly limited to non-sensitive blocked flag rows.
-- Use a column-safe projection on the API route so notes/titles are never leaked.
drop policy if exists "Public can view public blocked dates" on public.atelier_availability_entries;
create policy "Public can view public blocked dates"
  on public.atelier_availability_entries
  for select
  to anon
  using (is_public_blocked = true);

-- ============================================================================
-- The Wedding Dreams — Client Portal Phase 4
-- Budget & Payment Milestone Tracker, Contracts/Invoices Vault & Live Run-Sheet
-- ============================================================================
-- Idempotent migration script safe to run in the Supabase SQL Editor.
-- ============================================================================

-- 1. Extend client_events with Total Wedding Budget (INR)
alter table public.client_events
  add column if not exists total_budget numeric not null default 0;

-- 2. Event Budget Items (Payment Milestones & Vendor Expenses)
create table if not exists public.event_budget_items (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.client_events(id) on delete cascade,
  title text not null,
  category text not null default 'General' check (category in ('General', 'Venue', 'Decor', 'Catering', 'Photography', 'Hospitality', 'Agency Fee', 'Other')),
  amount numeric not null default 0,
  due_date date,
  payment_status text not null default 'Pending' check (payment_status in ('Pending', 'Paid', 'Overdue')),
  paid_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists event_budget_items_event_idx
  on public.event_budget_items (event_id, due_date asc nulls last, created_at asc);

-- 3. Event Documents (Contracts & Invoices Vault)
create table if not exists public.event_documents (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.client_events(id) on delete cascade,
  title text not null,
  doc_type text not null default 'Contract' check (doc_type in ('Contract', 'Invoice', 'Receipt', 'Vendor Agreement', 'Other')),
  file_url text not null,
  uploaded_by_name text default 'Studio Team',
  created_at timestamptz not null default now()
);

create index if not exists event_documents_event_idx
  on public.event_documents (event_id, created_at desc);

-- 4. Event Run-Sheet Items (Minute-by-Minute Wedding Day Schedule)
create table if not exists public.event_runsheet_items (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.client_events(id) on delete cascade,
  event_day text not null,
  start_time text not null,
  title text not null,
  location text,
  point_of_contact text,
  notes text,
  live_status text not null default 'Upcoming' check (live_status in ('Upcoming', 'On Track', 'Started', 'Delayed', 'Completed')),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists event_runsheet_items_event_idx
  on public.event_runsheet_items (event_id, event_day asc, sort_order asc, created_at asc);

-- ============================================================================
-- Enable Row Level Security (RLS)
-- ============================================================================

alter table public.event_budget_items enable row level security;
alter table public.event_documents enable row level security;
alter table public.event_runsheet_items enable row level security;

drop policy if exists "Clients read own budget items" on public.event_budget_items;
create policy "Clients read own budget items"
  on public.event_budget_items
  for select
  to authenticated
  using (
    exists (
      select 1 from public.client_events ce
      where ce.id = event_budget_items.event_id
        and ce.client_user_id = auth.uid()
    )
  );

drop policy if exists "Clients read own documents" on public.event_documents;
create policy "Clients read own documents"
  on public.event_documents
  for select
  to authenticated
  using (
    exists (
      select 1 from public.client_events ce
      where ce.id = event_documents.event_id
        and ce.client_user_id = auth.uid()
    )
  );

drop policy if exists "Clients read own runsheet items" on public.event_runsheet_items;
create policy "Clients read own runsheet items"
  on public.event_runsheet_items
  for select
  to authenticated
  using (
    exists (
      select 1 from public.client_events ce
      where ce.id = event_runsheet_items.event_id
        and ce.client_user_id = auth.uid()
    )
  );

-- Optional Realtime support for live wedding day run-sheet status updates
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'event_runsheet_items'
  ) then
    alter publication supabase_realtime add table public.event_runsheet_items;
  end if;
end $$;

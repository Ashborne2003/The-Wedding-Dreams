-- ============================================================================
-- The Wedding Dreams — Role-Based Access Control (RBAC) Migration
-- ============================================================================
-- Idempotent script safe to run in the Supabase SQL Editor.
-- Creates `public.admin_users` for team accounts, roles, and granular tab
-- permissions in /atelier-control.
-- ============================================================================

create table if not exists public.admin_users (
  id uuid primary key,
  email text unique not null,
  full_name text not null,
  role text not null check (
    role in (
      'Founder',
      'Owner',
      'Manager',
      'HR',
      'Sales',
      'Operations',
      'Custom'
    )
  ),
  permissions jsonb not null default '{"leads": true, "venues": true, "vendors": true, "partners": true, "careers": true, "activity_log": false, "team": false, "can_export_csv": false, "can_delete": false, "only_assigned_leads": false}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists admin_users_email_idx
  on public.admin_users (email);

alter table public.admin_users enable row level security;

drop policy if exists "Authenticated admins can read admin_users" on public.admin_users;
create policy "Authenticated admins can read admin_users"
  on public.admin_users
  for select
  to authenticated
  using (true);

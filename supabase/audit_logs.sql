-- ============================================================================
-- The Wedding Dreams — Admin Audit Log Table & RLS Policies
-- ============================================================================
-- Idempotent script: safe to run in the Supabase SQL Editor.
-- Tracks critical Admin actions across Partners, Venues, Vendors, and Leads.
-- Access is restricted strictly to authenticated Admin sessions.
-- ============================================================================

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  admin_email text not null default '',
  action text not null,
  entity_type text not null,
  entity_id text not null default '',
  entity_name text not null default '',
  details jsonb not null default '{}'::jsonb
);

create index if not exists admin_audit_logs_created_at_idx
  on public.admin_audit_logs (created_at desc);

create index if not exists admin_audit_logs_entity_type_idx
  on public.admin_audit_logs (entity_type);

alter table public.admin_audit_logs enable row level security;

drop policy if exists "Authenticated admin can read audit logs" on public.admin_audit_logs;
create policy "Authenticated admin can read audit logs"
  on public.admin_audit_logs
  for select
  to authenticated
  using (true);

drop policy if exists "Authenticated admin can insert audit logs" on public.admin_audit_logs;
create policy "Authenticated admin can insert audit logs"
  on public.admin_audit_logs
  for insert
  to authenticated
  with check (true);

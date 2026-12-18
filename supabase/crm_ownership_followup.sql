-- ============================================================================
-- The Wedding Dreams — CRM Lead Ownership & Follow-Up Migration
-- ============================================================================
-- Non-destructive, idempotent script safe to run in the Supabase SQL Editor.
-- Adds `assigned_to` and `next_follow_up` columns to `public.crm_leads`.
-- Existing RLS policies remain unchanged.
-- ============================================================================

alter table public.crm_leads
  add column if not exists assigned_to text default 'Unassigned';

alter table public.crm_leads
  add column if not exists next_follow_up date;

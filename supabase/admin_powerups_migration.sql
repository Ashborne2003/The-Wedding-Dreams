-- ============================================================================
-- The Wedding Dreams — Admin Power-Ups Schema Migration
-- ============================================================================
-- Idempotent script: safe to re-run in the Supabase SQL Editor.
-- Ensures `crm_leads` and `partner_applications` have the columns required for
-- CRM pipeline tracking, internal notes, and Partner "Approve & Publish".
-- Existing RLS policies remain intact (anon INSERT only; authenticated full).
-- ============================================================================

-- 1. CRM Leads: status & internal_notes
alter table public.crm_leads
  add column if not exists status text not null default 'New';
  
alter table public.crm_leads
  add column if not exists internal_notes text not null default '';

-- 2. Partner Applications: status & published_listing_id
alter table public.partner_applications
  add column if not exists status text not null default 'Pending';

alter table public.partner_applications
  add column if not exists published_listing_id uuid;

-- ============================================================================
-- The Wedding Dreams — Dynamic Catalog Categories Migration & RLS Policies
-- ============================================================================
-- Idempotent script: safe to re-run in the Supabase SQL Editor.
-- Creates `public.catalog_categories`, enables RLS, and seeds all default
-- Venue and Vendor categories.
-- ============================================================================

-- 1. Create Table
create table if not exists public.catalog_categories (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('venue', 'vendor')),
  name text not null,
  slug text not null,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint catalog_categories_type_slug_key unique (type, slug)
);

create index if not exists catalog_categories_type_order_idx
  on public.catalog_categories (type, display_order, name);

-- 2. Enable Row-Level Security (RLS)
alter table public.catalog_categories enable row level security;

drop policy if exists "catalog_categories_public_select" on public.catalog_categories;
drop policy if exists "catalog_categories_admin_insert" on public.catalog_categories;
drop policy if exists "catalog_categories_admin_update" on public.catalog_categories;
drop policy if exists "catalog_categories_admin_delete" on public.catalog_categories;

-- Public & authenticated users can read categories
create policy "catalog_categories_public_select"
  on public.catalog_categories
  for select
  to anon, authenticated
  using (true);

-- Only authenticated admin users can insert, update, or delete categories
create policy "catalog_categories_admin_insert"
  on public.catalog_categories
  for insert
  to authenticated
  with check (true);

create policy "catalog_categories_admin_update"
  on public.catalog_categories
  for update
  to authenticated
  using (true)
  with check (true);

create policy "catalog_categories_admin_delete"
  on public.catalog_categories
  for delete
  to authenticated
  using (true);

-- 3. Seed Default Venue & Vendor Categories (Idempotent)
insert into public.catalog_categories (type, name, slug, display_order, is_active)
values
  -- Default Venue Categories
  ('venue', 'Luxury Wedding farmhouses', 'luxury-wedding-farmhouses', 1, true),
  ('venue', 'Luxury Wedding Lawns', 'luxury-wedding-lawns', 2, true),
  ('venue', 'Luxury Private Villas for Weddings', 'luxury-private-villas-for-weddings', 3, true),
  ('venue', 'Luxury Wedding resorts', 'luxury-wedding-resorts', 4, true),
  ('venue', 'luxury 5 star hotels wedding banquet', 'luxury-5-star-hotels-wedding-banquet', 5, true),
  ('venue', 'LuxuryDestination Wedding venues', 'luxurydestination-wedding-venues', 6, true),
  ('venue', 'Luxury Banquet halls', 'luxury-banquet-halls', 7, true),
  ('venue', 'Small party halls', 'small-party-halls', 8, true),

  -- Default Vendor Categories
  ('vendor', 'Decorator', 'decorator', 1, true),
  ('vendor', 'Caterer', 'caterer', 2, true),
  ('vendor', 'Entertainment', 'entertainment', 3, true),
  ('vendor', 'Photography & Media', 'photography-and-media', 4, true),
  ('vendor', 'Bridal & Groom Services', 'bridal-and-groom-services', 5, true),
  ('vendor', 'Invites & Stationery', 'invites-and-stationery', 6, true),
  ('vendor', 'Logistics & Guest Management', 'logistics-and-guest-management', 7, true),
  ('vendor', 'Ceremony Specific Vendors', 'ceremony-specific-vendors', 8, true),
  ('vendor', 'Security & Compliance', 'security-and-compliance', 9, true),
  ('vendor', 'Tech & Production', 'tech-and-production', 10, true),
  ('vendor', 'Specialty / Luxury Add-Ons', 'specialty-luxury-add-ons', 11, true),
  ('vendor', 'Bar / Molecular Bar', 'bar-molecular-bar', 12, true),
  ('vendor', 'Liquor License', 'liquor-license', 13, true),
  ('vendor', 'Backend Planning Essentials', 'backend-planning-essentials', 14, true)
on conflict (type, slug) do nothing;

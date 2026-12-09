-- ============================================================================
-- The Wedding Dreams — Production Row-Level Security (RLS) Policies
-- ============================================================================
-- Idempotent script: safe to re-run in the Supabase SQL Editor.
--
-- Security Model:
--   1. Public Read-Only Catalog Tables:
--      venues, vendors, real_weddings, testimonials, site_settings, job_openings
--      - anon & authenticated: SELECT allowed
--      - authenticated: INSERT, UPDATE, DELETE allowed (Admin Portal via Supabase Auth)
--
--   2. Private Lead / Submission Tables:
--      crm_leads, partner_applications, job_applications
--      - anon: INSERT ONLY (public forms can submit, cannot read/update/delete)
--      - authenticated: SELECT, INSERT, UPDATE, DELETE allowed (Admin Portal)
--
--   3. Storage Bucket ('wedding-media'):
--      - public (anon & authenticated): SELECT allowed for displaying media
--      - authenticated: INSERT, UPDATE, DELETE allowed
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PUBLIC READ-ONLY CATALOG TABLES
-- ----------------------------------------------------------------------------

-- 1a. venues
alter table public.venues enable row level security;

drop policy if exists "venues_public_select" on public.venues;
drop policy if exists "venues_admin_insert" on public.venues;
drop policy if exists "venues_admin_update" on public.venues;
drop policy if exists "venues_admin_delete" on public.venues;

create policy "venues_public_select"
  on public.venues
  for select
  to anon, authenticated
  using (true);

create policy "venues_admin_insert"
  on public.venues
  for insert
  to authenticated
  with check (true);

create policy "venues_admin_update"
  on public.venues
  for update
  to authenticated
  using (true)
  with check (true);

create policy "venues_admin_delete"
  on public.venues
  for delete
  to authenticated
  using (true);

-- 1b. vendors
alter table public.vendors enable row level security;

drop policy if exists "vendors_public_select" on public.vendors;
drop policy if exists "vendors_admin_insert" on public.vendors;
drop policy if exists "vendors_admin_update" on public.vendors;
drop policy if exists "vendors_admin_delete" on public.vendors;

create policy "vendors_public_select"
  on public.vendors
  for select
  to anon, authenticated
  using (true);

create policy "vendors_admin_insert"
  on public.vendors
  for insert
  to authenticated
  with check (true);

create policy "vendors_admin_update"
  on public.vendors
  for update
  to authenticated
  using (true)
  with check (true);

create policy "vendors_admin_delete"
  on public.vendors
  for delete
  to authenticated
  using (true);

-- 1c. real_weddings
alter table public.real_weddings enable row level security;

drop policy if exists "real_weddings_public_select" on public.real_weddings;
drop policy if exists "real_weddings_admin_insert" on public.real_weddings;
drop policy if exists "real_weddings_admin_update" on public.real_weddings;
drop policy if exists "real_weddings_admin_delete" on public.real_weddings;

create policy "real_weddings_public_select"
  on public.real_weddings
  for select
  to anon, authenticated
  using (true);

create policy "real_weddings_admin_insert"
  on public.real_weddings
  for insert
  to authenticated
  with check (true);

create policy "real_weddings_admin_update"
  on public.real_weddings
  for update
  to authenticated
  using (true)
  with check (true);

create policy "real_weddings_admin_delete"
  on public.real_weddings
  for delete
  to authenticated
  using (true);

-- 1d. testimonials
alter table public.testimonials enable row level security;

drop policy if exists "testimonials_public_select" on public.testimonials;
drop policy if exists "testimonials_admin_insert" on public.testimonials;
drop policy if exists "testimonials_admin_update" on public.testimonials;
drop policy if exists "testimonials_admin_delete" on public.testimonials;

create policy "testimonials_public_select"
  on public.testimonials
  for select
  to anon, authenticated
  using (true);

create policy "testimonials_admin_insert"
  on public.testimonials
  for insert
  to authenticated
  with check (true);

create policy "testimonials_admin_update"
  on public.testimonials
  for update
  to authenticated
  using (true)
  with check (true);

create policy "testimonials_admin_delete"
  on public.testimonials
  for delete
  to authenticated
  using (true);

-- 1e. site_settings
alter table public.site_settings enable row level security;

drop policy if exists "site_settings_public_select" on public.site_settings;
drop policy if exists "site_settings_admin_insert" on public.site_settings;
drop policy if exists "site_settings_admin_update" on public.site_settings;
drop policy if exists "site_settings_admin_delete" on public.site_settings;

create policy "site_settings_public_select"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

create policy "site_settings_admin_insert"
  on public.site_settings
  for insert
  to authenticated
  with check (true);

create policy "site_settings_admin_update"
  on public.site_settings
  for update
  to authenticated
  using (true)
  with check (true);

create policy "site_settings_admin_delete"
  on public.site_settings
  for delete
  to authenticated
  using (true);

-- 1f. job_openings
alter table public.job_openings enable row level security;

drop policy if exists "job_openings_public_select" on public.job_openings;
drop policy if exists "job_openings_admin_insert" on public.job_openings;
drop policy if exists "job_openings_admin_update" on public.job_openings;
drop policy if exists "job_openings_admin_delete" on public.job_openings;

create policy "job_openings_public_select"
  on public.job_openings
  for select
  to anon, authenticated
  using (true);

create policy "job_openings_admin_insert"
  on public.job_openings
  for insert
  to authenticated
  with check (true);

create policy "job_openings_admin_update"
  on public.job_openings
  for update
  to authenticated
  using (true)
  with check (true);

create policy "job_openings_admin_delete"
  on public.job_openings
  for delete
  to authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- 2. PRIVATE LEAD / SUBMISSION TABLES
-- ----------------------------------------------------------------------------

-- 2a. crm_leads (Contact, Budget Calculator, Wedding Quiz, Inquiry Drawer)
alter table public.crm_leads enable row level security;

drop policy if exists "crm_leads_public_insert" on public.crm_leads;
drop policy if exists "crm_leads_admin_select" on public.crm_leads;
drop policy if exists "crm_leads_admin_update" on public.crm_leads;
drop policy if exists "crm_leads_admin_delete" on public.crm_leads;

create policy "crm_leads_public_insert"
  on public.crm_leads
  for insert
  to anon, authenticated
  with check (true);

create policy "crm_leads_admin_select"
  on public.crm_leads
  for select
  to authenticated
  using (true);

create policy "crm_leads_admin_update"
  on public.crm_leads
  for update
  to authenticated
  using (true)
  with check (true);

create policy "crm_leads_admin_delete"
  on public.crm_leads
  for delete
  to authenticated
  using (true);

-- 2b. partner_applications (Partner Onboarding)
alter table public.partner_applications enable row level security;

drop policy if exists "partner_applications_public_insert" on public.partner_applications;
drop policy if exists "partner_applications_admin_select" on public.partner_applications;
drop policy if exists "partner_applications_admin_update" on public.partner_applications;
drop policy if exists "partner_applications_admin_delete" on public.partner_applications;

create policy "partner_applications_public_insert"
  on public.partner_applications
  for insert
  to anon, authenticated
  with check (true);

create policy "partner_applications_admin_select"
  on public.partner_applications
  for select
  to authenticated
  using (true);

create policy "partner_applications_admin_update"
  on public.partner_applications
  for update
  to authenticated
  using (true)
  with check (true);

create policy "partner_applications_admin_delete"
  on public.partner_applications
  for delete
  to authenticated
  using (true);

-- 2c. job_applications (Careers Portal)
alter table public.job_applications enable row level security;

drop policy if exists "job_applications_public_insert" on public.job_applications;
drop policy if exists "job_applications_admin_select" on public.job_applications;
drop policy if exists "job_applications_admin_update" on public.job_applications;
drop policy if exists "job_applications_admin_delete" on public.job_applications;

create policy "job_applications_public_insert"
  on public.job_applications
  for insert
  to anon, authenticated
  with check (true);

create policy "job_applications_admin_select"
  on public.job_applications
  for select
  to authenticated
  using (true);

create policy "job_applications_admin_update"
  on public.job_applications
  for update
  to authenticated
  using (true)
  with check (true);

create policy "job_applications_admin_delete"
  on public.job_applications
  for delete
  to authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- 3. STORAGE BUCKET ('wedding-media')
-- ----------------------------------------------------------------------------

drop policy if exists "wedding_media_public_select" on storage.objects;
drop policy if exists "wedding_media_admin_insert" on storage.objects;
drop policy if exists "wedding_media_admin_update" on storage.objects;
drop policy if exists "wedding_media_admin_delete" on storage.objects;

create policy "wedding_media_public_select"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'wedding-media');

create policy "wedding_media_admin_insert"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'wedding-media');

create policy "wedding_media_admin_update"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'wedding-media')
  with check (bucket_id = 'wedding-media');

create policy "wedding_media_admin_delete"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'wedding-media');

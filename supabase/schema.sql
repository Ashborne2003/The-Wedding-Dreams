-- The Wedding Dreams — Exact 9-Table Supabase PostgreSQL Schema Reference

-- 1. VENUES
create table if not exists public.venues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  location text not null,
  guest_capacity text not null default '',
  starting_price numeric not null default 0,
  rating numeric not null default 4.8,
  featured boolean not null default false,
  description text not null default '',
  amenities jsonb not null default '[]'::jsonb,
  media jsonb not null default '{}'::jsonb,
  image_url text not null default '',
  image_focus text,
  created_at timestamptz not null default now()
);

-- 2. VENDORS
create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  sub_categories jsonb not null default '[]'::jsonb,
  location text not null,
  starting_price numeric not null default 0,
  rating numeric not null default 4.8,
  featured boolean not null default false,
  description text not null default '',
  media jsonb not null default '{}'::jsonb,
  image_url text not null default '',
  image_focus text,
  created_at timestamptz not null default now()
);

-- 3. REAL WEDDINGS
create table if not exists public.real_weddings (
  id uuid primary key default gen_random_uuid(),
  couple_name text not null,
  location text not null,
  theme text not null default 'Royal Heritage',
  summary text not null default '',
  cover_image text not null default '',
  media jsonb not null default '{}'::jsonb,
  image_url text not null default '',
  image_focus text,
  created_at timestamptz not null default now()
);

-- 4. TESTIMONIALS
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  couple_name text not null,
  wedding_location text not null default '',
  wedding_type text not null default '',
  rating integer not null default 5,
  quote text not null default '',
  photo_url text not null default '',
  created_at timestamptz not null default now()
);

-- 5. CRM LEADS
create table if not exists public.crm_leads (
  id uuid primary key default gen_random_uuid(),
  couple_name text not null,
  email text not null default '',
  phone text not null default '',
  event_date text not null default '',
  location text not null default '',
  guest_count text not null default '',
  theme text not null default '',
  budget_range text not null default '',
  source text not null default 'Contact',
  interested_in text not null default '',
  message text not null default '',
  extra_data jsonb not null default '{}'::jsonb,
  notes jsonb not null default '[]'::jsonb,
  status text not null default 'New Lead',
  created_at timestamptz not null default now()
);

-- 6. SITE SETTINGS
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 7. PARTNER APPLICATIONS
create table if not exists public.partner_applications (
  id uuid primary key default gen_random_uuid(),
  partner_type text not null,
  business_name text not null,
  owner_name text not null,
  email text not null default '',
  phone text not null default '',
  category text not null default '',
  location text not null default '',
  starting_price numeric not null default 0,
  guest_capacity text,
  description text not null default '',
  specifications jsonb not null default '[]'::jsonb,
  logo_url text not null default '',
  media jsonb not null default '{}'::jsonb,
  consent_accepted boolean not null default false,
  digital_signature text not null default '',
  signed_at timestamptz not null default now(),
  status text not null default 'Pending Review',
  admin_notes text,
  created_at timestamptz not null default now()
);

-- 8. JOB OPENINGS
create table if not exists public.job_openings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  department text not null default '',
  location text not null default '',
  employment_type text not null default 'Full-Time',
  experience text not null default '',
  description text not null default '',
  responsibilities jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 9. JOB APPLICATIONS
create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid,
  job_title text not null,
  applicant_name text not null,
  email text not null default '',
  phone text not null default '',
  portfolio_url text,
  cover_note text not null default '',
  resume_url text not null default '',
  resume_filename text not null default '',
  status text not null default 'New',
  hr_notes text,
  created_at timestamptz not null default now()
);

-- Storage Bucket for Photos & Resumes (`wedding-media`)
insert into storage.buckets (id, name, public)
values ('wedding-media', 'wedding-media', true)
on conflict (id) do nothing;

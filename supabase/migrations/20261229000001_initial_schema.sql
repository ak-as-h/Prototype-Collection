-- ReachUs Prototype Showcase - Initial Database Schema
-- Compatible with Supabase Postgres 15+

-- Enable UUID generation (pgcrypto is enabled by default on Supabase)
create extension if not exists pgcrypto;

-- ============================================================
-- 1. Industries table (normalized canonical categories)
-- ============================================================
create table if not exists public.industries (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text default '',
  aliases text[] not null default '{}',
  icon text not null default 'Building2',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_industries_slug on public.industries (slug);
create index if not exists idx_industries_sort_order on public.industries (sort_order, name);

-- ============================================================
-- 2. Projects table (public showcase fields only)
--    Internal fields (work_done_by, source details, notes) live
--    in public.project_internal so anon clients can never read them.
-- ============================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  serial_no integer,
  name text not null,
  slug text not null unique,
  normalized_name text not null,
  industry_id uuid references public.industries (id) on delete set null,
  industry_name text not null,
  product_type text not null default 'CRM',
  status text not null default 'Working Demo',
  live_url text not null default '',
  normalized_url text not null default '',
  thumbnail_url text default '',
  thumbnail_storage_path text default '',
  short_description text not null default '',
  overview text not null default '',
  business_problems text[] not null default '{}',
  key_functionalities text[] not null default '{}',
  business_benefits text[] not null default '{}',
  is_description_draft boolean not null default true,
  is_verified boolean not null default false,
  published boolean not null default true,
  link_status text not null default 'unknown'
    check (link_status in ('live', 'broken', 'redirected', 'unknown')),
  link_http_status integer,
  link_checked_at timestamptz,
  page_title text default '',
  meta_description text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_published on public.projects (published);
create index if not exists idx_projects_industry_id on public.projects (industry_id);
create index if not exists idx_projects_industry_name on public.projects (industry_name);
create index if not exists idx_projects_product_type on public.projects (product_type);
create index if not exists idx_projects_status on public.projects (status);
create index if not exists idx_projects_normalized_name on public.projects (normalized_name);
create index if not exists idx_projects_normalized_url on public.projects (normalized_url)
  where normalized_url <> '';
create index if not exists idx_projects_serial_no on public.projects (serial_no nulls last, created_at desc);

-- ============================================================
-- 3. Project internal metadata (admin-only, 1:1 with projects)
-- ============================================================
create table if not exists public.project_internal (
  project_id uuid primary key references public.projects (id) on delete cascade,
  work_done_by text not null default '',
  source_type text not null default 'manual'
    check (source_type in ('google_sheet', 'xlsx', 'csv', 'docx', 'pdf', 'manual')),
  source_ref text not null default '',
  raw_industry text not null default '',
  internal_notes text not null default '',
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 4. Customer enquiries table
-- ============================================================
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  company_name text not null default '',
  email text not null,
  phone text not null default '',
  project_id uuid references public.projects (id) on delete set null,
  interested_project text not null default '',
  industry text not null default '',
  requirements text not null,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'qualified', 'archived')),
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_enquiries_status_created on public.enquiries (status, created_at desc);
create index if not exists idx_enquiries_project_id on public.enquiries (project_id);

-- ============================================================
-- 5. Import logs & app settings (admin-only)
-- ============================================================
create table if not exists public.import_logs (
  id uuid primary key default gen_random_uuid(),
  source_type text not null,
  source_name text not null,
  total_rows integer not null default 0,
  created_count integer not null default 0,
  updated_count integer not null default 0,
  skipped_count integer not null default 0,
  imported_by text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, value)
values (
  'google_sheet',
  jsonb_build_object(
    'default_url', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing',
    'last_synced_at', null
  )
)
on conflict (key) do nothing;

-- ============================================================
-- 6. Updated-at trigger helper (SECURITY INVOKER)
-- ============================================================
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_industries_updated_at on public.industries;
create trigger set_industries_updated_at
  before update on public.industries
  for each row execute function public.handle_updated_at();

drop trigger if exists set_projects_updated_at on public.projects;
create trigger set_projects_updated_at
  before update on public.projects
  for each row execute function public.handle_updated_at();

drop trigger if exists set_project_internal_updated_at on public.project_internal;
create trigger set_project_internal_updated_at
  before update on public.project_internal
  for each row execute function public.handle_updated_at();

drop trigger if exists set_enquiries_updated_at on public.enquiries;
create trigger set_enquiries_updated_at
  before update on public.enquiries
  for each row execute function public.handle_updated_at();

drop trigger if exists set_app_settings_updated_at on public.app_settings;
create trigger set_app_settings_updated_at
  before update on public.app_settings
  for each row execute function public.handle_updated_at();

-- ============================================================
-- 7. Explicit Grants & Row-Level Security (RLS)
--    Admin check uses raw_app_meta_data (app_metadata), NEVER user_metadata.
-- ============================================================
grant usage on schema public to anon, authenticated;

grant select on public.industries to anon, authenticated;
grant insert, update, delete on public.industries to authenticated;

grant select on public.projects to anon, authenticated;
grant insert, update, delete on public.projects to authenticated;

grant select, insert, update, delete on public.project_internal to authenticated;

grant insert on public.enquiries to anon, authenticated;
grant select, update, delete on public.enquiries to authenticated;

grant select, insert, update, delete on public.import_logs to authenticated;
grant select, insert, update, delete on public.app_settings to authenticated;

alter table public.industries enable row level security;
alter table public.projects enable row level security;
alter table public.project_internal enable row level security;
alter table public.enquiries enable row level security;
alter table public.import_logs enable row level security;
alter table public.app_settings enable row level security;

-- Industries policies
drop policy if exists "Public can view industries" on public.industries;
create policy "Public can view industries"
  on public.industries for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert industries" on public.industries;
create policy "Admins can insert industries"
  on public.industries for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update industries" on public.industries;
create policy "Admins can update industries"
  on public.industries for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete industries" on public.industries;
create policy "Admins can delete industries"
  on public.industries for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Projects policies
drop policy if exists "Public can view published projects" on public.projects;
create policy "Public can view published projects"
  on public.projects for select
  to anon, authenticated
  using (
    published = true
    or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Admins can insert projects" on public.projects;
create policy "Admins can insert projects"
  on public.projects for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update projects" on public.projects;
create policy "Admins can update projects"
  on public.projects for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete projects" on public.projects;
create policy "Admins can delete projects"
  on public.projects for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Project internal metadata policies (admin-only)
drop policy if exists "Admins can select project internal" on public.project_internal;
create policy "Admins can select project internal"
  on public.project_internal for select
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert project internal" on public.project_internal;
create policy "Admins can insert project internal"
  on public.project_internal for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update project internal" on public.project_internal;
create policy "Admins can update project internal"
  on public.project_internal for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete project internal" on public.project_internal;
create policy "Admins can delete project internal"
  on public.project_internal for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Enquiries policies
drop policy if exists "Anyone can submit enquiries" on public.enquiries;
create policy "Anyone can submit enquiries"
  on public.enquiries for insert
  to anon, authenticated
  with check (
    length(trim(full_name)) >= 2
    and length(trim(email)) >= 5
    and length(trim(requirements)) >= 5
  );

drop policy if exists "Admins can select enquiries" on public.enquiries;
create policy "Admins can select enquiries"
  on public.enquiries for select
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update enquiries" on public.enquiries;
create policy "Admins can update enquiries"
  on public.enquiries for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete enquiries" on public.enquiries;
create policy "Admins can delete enquiries"
  on public.enquiries for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Import logs policies (admin-only)
drop policy if exists "Admins can select import logs" on public.import_logs;
create policy "Admins can select import logs"
  on public.import_logs for select
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert import logs" on public.import_logs;
create policy "Admins can insert import logs"
  on public.import_logs for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- App settings policies (admin-only)
drop policy if exists "Admins can select app settings" on public.app_settings;
create policy "Admins can select app settings"
  on public.app_settings for select
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert app settings" on public.app_settings;
create policy "Admins can insert app settings"
  on public.app_settings for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update app settings" on public.app_settings;
create policy "Admins can update app settings"
  on public.app_settings for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- ============================================================
-- 8. Storage bucket for project thumbnails
--    Upsert requires INSERT + SELECT + UPDATE policies.
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-thumbnails',
  'project-thumbnails',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do nothing;

drop policy if exists "Public can view project thumbnails" on storage.objects;
create policy "Public can view project thumbnails"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'project-thumbnails');

drop policy if exists "Admins can upload project thumbnails" on storage.objects;
create policy "Admins can upload project thumbnails"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'project-thumbnails'
    and (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

drop policy if exists "Admins can update project thumbnails" on storage.objects;
create policy "Admins can update project thumbnails"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'project-thumbnails'
    and (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  )
  with check (
    bucket_id = 'project-thumbnails'
    and (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

drop policy if exists "Admins can delete project thumbnails" on storage.objects;
create policy "Admins can delete project thumbnails"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'project-thumbnails'
    and (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

-- Auto-generated from Google Spreadsheet by scripts/generate-supabase-seed.mjs
-- Source: https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing
-- Generated at: 2026-12-29T06:37:15.053Z

begin;

insert into public.industries (name, slug) values ('Healthcare', 'healthcare') on conflict (slug) do update set name = excluded.name;
insert into public.industries (name, slug) values ('Construction', 'construction') on conflict (slug) do update set name = excluded.name;
insert into public.industries (name, slug) values ('Wholesale and Distribution', 'wholesale-and-distribution') on conflict (slug) do update set name = excluded.name;
insert into public.industries (name, slug) values ('Information Technology', 'information-technology') on conflict (slug) do update set name = excluded.name;
insert into public.industries (name, slug) values ('Education', 'education') on conflict (slug) do update set name = excluded.name;
insert into public.industries (name, slug) values ('Retail', 'retail') on conflict (slug) do update set name = excluded.name;
insert into public.industries (name, slug) values ('Real Estate', 'real-estate') on conflict (slug) do update set name = excluded.name;
insert into public.industries (name, slug) values ('Manufacturing', 'manufacturing') on conflict (slug) do update set name = excluded.name;
insert into public.industries (name, slug) values ('Accomodation', 'accomodation') on conflict (slug) do update set name = excluded.name;
insert into public.industries (name, slug) values ('Councelling and Management', 'councelling-and-management') on conflict (slug) do update set name = excluded.name;
insert into public.industries (name, slug) values ('Automobile', 'automobile') on conflict (slug) do update set name = excluded.name;
insert into public.industries (name, slug) values ('Agriculture', 'agriculture') on conflict (slug) do update set name = excluded.name;
insert into public.industries (name, slug) values ('Logistics', 'logistics') on conflict (slug) do update set name = excluded.name;

with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    1, 'Medicore AI', 'medicore-ai', 'medicore ai',
    (select id from public.industries where slug = 'healthcare'),
    'Healthcare', 'CRM', 'Working Demo',
    'https://hospital-demo-wheat.vercel.app', 'hospital-demo-wheat.vercel.app',
    'Medicore AI is a CRM prototype tailored for the Healthcare sector. Review the live demo or approve a verified description in the admin panel.',
    'Prototype CRM solution built for Healthcare. Pending detailed admin verification.',
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, 'Amal Krishna', 'google_sheet', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing', 'HealthCare' from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;

with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    2, 'ConstructOS AI', 'constructos-ai', 'constructos ai',
    (select id from public.industries where slug = 'construction'),
    'Construction', 'CRM', 'Working Demo',
    'https://construct-os-chi.vercel.app/', 'construct-os-chi.vercel.app',
    'ConstructOS AI is a CRM prototype tailored for the Construction sector. Review the live demo or approve a verified description in the admin panel.',
    'Prototype CRM solution built for Construction. Pending detailed admin verification.',
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, 'Amal Krishna', 'google_sheet', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing', 'Construction' from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;

with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    3, 'Vantix OS', 'vantix-os', 'vantix os',
    (select id from public.industries where slug = 'wholesale-and-distribution'),
    'Wholesale and Distribution', 'CRM', 'Working Demo',
    'https://wholesale-distribution.vercel.app/', 'wholesale-distribution.vercel.app',
    'Vantix OS is a CRM prototype tailored for the Wholesale and Distribution sector. Review the live demo or approve a verified description in the admin panel.',
    'Prototype CRM solution built for Wholesale and Distribution. Pending detailed admin verification.',
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, 'Midhun', 'google_sheet', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing', 'Wholesale-Distribution Industry' from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;

with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    4, 'Control-Hub', 'control-hub', 'control-hub',
    (select id from public.industries where slug = 'information-technology'),
    'Information Technology', 'CRM', 'Working Demo',
    'https://controll-hub.vercel.app/', 'controll-hub.vercel.app',
    'Control-Hub is a CRM prototype tailored for the Information Technology sector. Review the live demo or approve a verified description in the admin panel.',
    'Prototype CRM solution built for Information Technology. Pending detailed admin verification.',
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, 'Midhun', 'google_sheet', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing', 'IT & Programming Industry' from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;

with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    5, 'Oakridge School Management System', 'oakridge-school-management-system', 'oakridge school management system',
    (select id from public.industries where slug = 'education'),
    'Education', 'CRM', 'Working Demo',
    'https://oakridge-school-management-system.vercel.app/', 'oakridge-school-management-system.vercel.app',
    'Oakridge School Management System is a CRM prototype tailored for the Education sector. Review the live demo or approve a verified description in the admin panel.',
    'Prototype CRM solution built for Education. Pending detailed admin verification.',
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, 'Akash', 'google_sheet', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing', 'Education Industry' from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;

with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    6, 'Smart Groceery OS', 'smart-groceery-os', 'smart groceery os',
    (select id from public.industries where slug = 'retail'),
    'Retail', 'CRM', 'Working Demo',
    'https://smart-grocery-os-rho.vercel.app/', 'smart-grocery-os-rho.vercel.app',
    'Smart Groceery OS is a CRM prototype tailored for the Retail sector. Review the live demo or approve a verified description in the admin panel.',
    'Prototype CRM solution built for Retail. Pending detailed admin verification.',
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, 'Akash', 'google_sheet', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing', 'Retail Industry' from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;

with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    7, 'Keystone', 'keystone', 'keystone',
    (select id from public.industries where slug = 'real-estate'),
    'Real Estate', 'CRM', 'Working Demo',
    'https://estate-nu-five.vercel.app/', 'estate-nu-five.vercel.app',
    'Keystone is a CRM prototype tailored for the Real Estate sector. Review the live demo or approve a verified description in the admin panel.',
    'Prototype CRM solution built for Real Estate. Pending detailed admin verification.',
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, 'Anjusha', 'google_sheet', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing', 'Real-estate' from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;

with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    8, 'FoodOps', 'foodops', 'foodops',
    (select id from public.industries where slug = 'manufacturing'),
    'Manufacturing', 'CRM', 'Working Demo',
    'https://food-manufacturing-crm.vercel.app/', 'food-manufacturing-crm.vercel.app',
    'FoodOps is a CRM prototype tailored for the Manufacturing sector. Review the live demo or approve a verified description in the admin panel.',
    'Prototype CRM solution built for Manufacturing. Pending detailed admin verification.',
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, 'Anjusha', 'google_sheet', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing', 'Manufacturing' from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;

with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    9, 'Hotel OS', 'hotel-os', 'hotel os',
    (select id from public.industries where slug = 'accomodation'),
    'Accomodation', 'CRM', 'Working Demo',
    'https://hotel-demo-lemon-eight.vercel.app/', 'hotel-demo-lemon-eight.vercel.app',
    'Hotel OS is a CRM prototype tailored for the Accomodation sector. Review the live demo or approve a verified description in the admin panel.',
    'Prototype CRM solution built for Accomodation. Pending detailed admin verification.',
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, 'Anuja', 'google_sheet', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing', 'Accomodation' from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;

with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    10, 'Career Path Demo', 'career-path-demo', 'career path demo',
    (select id from public.industries where slug = 'councelling-and-management'),
    'Councelling and Management', 'CRM', 'Working Demo',
    'https://career-path-ai-crm-vk6c-two.vercel.app/', 'career-path-ai-crm-vk6c-two.vercel.app',
    'Career Path Demo is a CRM prototype tailored for the Councelling and Management sector. Review the live demo or approve a verified description in the admin panel.',
    'Prototype CRM solution built for Councelling and Management. Pending detailed admin verification.',
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, 'Anuja', 'google_sheet', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing', 'Councelling and Management' from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;

with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    11, 'AutoServiceOS AI', 'autoserviceos-ai', 'autoserviceos ai',
    (select id from public.industries where slug = 'automobile'),
    'Automobile', 'CRM', 'Working Demo',
    'https://automobile-demo-seven.vercel.app/', 'automobile-demo-seven.vercel.app',
    'AutoServiceOS AI is a CRM prototype tailored for the Automobile sector. Review the live demo or approve a verified description in the admin panel.',
    'Prototype CRM solution built for Automobile. Pending detailed admin verification.',
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, 'Amal Krishna', 'google_sheet', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing', 'Automobile' from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;

with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    12, 'VYRON CRM', 'vyron-crm', 'vyron crm',
    (select id from public.industries where slug = 'manufacturing'),
    'Manufacturing', 'CRM', 'Working Demo',
    'https://industrial-intelligence-os.vercel.app/vyron-crm/', 'industrial-intelligence-os.vercel.app/vyron-crm',
    'VYRON CRM is a CRM prototype tailored for the Manufacturing sector. Review the live demo or approve a verified description in the admin panel.',
    'Prototype CRM solution built for Manufacturing. Pending detailed admin verification.',
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, 'Akash', 'google_sheet', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing', 'Manufacturing' from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;

with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    13, 'AgriCore ERP', 'agricore-erp', 'agricore erp',
    (select id from public.industries where slug = 'agriculture'),
    'Agriculture', 'CRM', 'Working Demo',
    'https://agriculture-os-omega.vercel.app/', 'agriculture-os-omega.vercel.app',
    'AgriCore ERP is a CRM prototype tailored for the Agriculture sector. Review the live demo or approve a verified description in the admin panel.',
    'Prototype CRM solution built for Agriculture. Pending detailed admin verification.',
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, 'Midhun', 'google_sheet', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing', 'Agriculture' from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;

with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    14, 'LogiFlow AI', 'logiflow-ai', 'logiflow ai',
    (select id from public.industries where slug = 'logistics'),
    'Logistics', 'CRM', 'Working Demo',
    'https://frontend-one-mu-81.vercel.app/', 'frontend-one-mu-81.vercel.app',
    'LogiFlow AI is a CRM prototype tailored for the Logistics sector. Review the live demo or approve a verified description in the admin panel.',
    'Prototype CRM solution built for Logistics. Pending detailed admin verification.',
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, 'Anjusha', 'google_sheet', 'https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing', 'Logistics' from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;

commit;

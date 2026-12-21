-- MEDX consolidated schema.
--
-- This is the single source of truth for the MEDX Supabase project. Run the
-- whole file in the Supabase SQL editor. It is safe to rerun: tables, columns,
-- functions, indexes, policies, bucket settings, seeds, and backfills all
-- converge to the same state.
--
-- Upload limits are enforced in two places:
--   * This file: storage.buckets.file_size_limit = 52428800 (50 MB).
--   * src/admin/media-utils.ts: MAX_VIDEO_BYTES = 50 MB, MAX_UPLOAD_BYTES = 25 MB.
-- Keep those values in sync. 50 MB is the Supabase Free plan maximum per file.

-- ---------------------------------------------------------------------------
-- 1. Core tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text,
  full_name text,
  department_slug text,
  member_code text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  bucket_path text not null,
  mime_type text,
  size_bytes bigint not null default 0,
  uploaded_by uuid references auth.users(id) on delete set null,
  used_in jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  description text not null,
  start_date date,
  status text not null default 'draft' check (status in ('draft', 'published')),
  image_path text,
  registration_url text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.news_updates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  body text not null,
  date date,
  status text not null default 'draft' check (status in ('draft', 'published')),
  image_path text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  date date,
  end_date date,
  time time,
  timezone text,
  location_type text not null default 'Virtual' check (location_type in ('Virtual', 'In person', 'Hybrid')),
  location text,
  latitude double precision,
  longitude double precision,
  description text not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  registration_url text,
  image_path text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  badge text,
  description text not null,
  image_path text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.news_highlights (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  image_path text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.webinars (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  cadence text,
  description text not null,
  image_path text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.event_banners (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  href text,
  description text,
  image_path text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null,
  linkedin_url text,
  image_path text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.global_officers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null,
  intro text,
  linkedin_url text,
  image_path text,
  sort_order integer not null default 0,
  scope text not null default 'global',
  department_slug text,
  level_key text,
  person_key text,
  supervisor_key text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 200),
  email text not null check (char_length(trim(email)) between 3 and 320),
  position text not null check (char_length(trim(position)) between 1 and 200),
  department text,
  message text,
  portfolio_url text,
  status text not null default 'new' check (status in ('new', 'reviewed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  short_name text not null,
  tagline text not null default '',
  description text not null default '',
  icon_key text not null default 'flask',
  link text,
  link_label text,
  image_path text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.regional_representatives (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null check (role in ('Country Representative', 'City Representative', 'Campus Ambassador')),
  country text not null,
  state text not null default '',
  city text not null default '',
  campus text not null default '',
  image_path text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2. Repair columns
--
-- These are deliberately additive and nullable where old rows might not have a
-- value. The admin app always supplies the required values on insert/update.
-- This section is what makes an older project converge without dropping data.
-- Note: do NOT add a description column to global_officers. The app uses intro.
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column if not exists email text,
  add column if not exists role text,
  add column if not exists full_name text,
  add column if not exists department_slug text,
  add column if not exists member_code text,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='member_code') then
    create unique index if not exists profiles_member_code_uidx on public.profiles (member_code) where member_code is not null;
  end if;
end $$;

alter table public.media
  add column if not exists file_name text,
  add column if not exists bucket_path text,
  add column if not exists mime_type text,
  add column if not exists size_bytes bigint not null default 0,
  add column if not exists uploaded_by uuid references auth.users(id) on delete set null,
  add column if not exists used_in jsonb not null default '[]'::jsonb,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.courses
  add column if not exists title text,
  add column if not exists category text,
  add column if not exists description text,
  add column if not exists start_date date,
  add column if not exists status text not null default 'draft',
  add column if not exists image_path text,
  add column if not exists registration_url text,
  add column if not exists created_by uuid references auth.users(id) on delete set null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.news_updates
  add column if not exists title text,
  add column if not exists category text,
  add column if not exists body text,
  add column if not exists date date,
  add column if not exists status text not null default 'draft',
  add column if not exists image_path text,
  add column if not exists created_by uuid references auth.users(id) on delete set null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.events
  add column if not exists title text,
  add column if not exists category text,
  add column if not exists date date,
  add column if not exists end_date date,
  add column if not exists time time,
  add column if not exists timezone text,
  add column if not exists location_type text not null default 'Virtual',
  add column if not exists location text,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists description text,
  add column if not exists status text not null default 'draft',
  add column if not exists registration_url text,
  add column if not exists image_path text,
  add column if not exists created_by uuid references auth.users(id) on delete set null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.achievements
  add column if not exists title text,
  add column if not exists badge text,
  add column if not exists description text,
  add column if not exists image_path text,
  add column if not exists sort_order integer not null default 0,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.news_highlights
  add column if not exists title text,
  add column if not exists description text,
  add column if not exists image_path text,
  add column if not exists sort_order integer not null default 0,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.webinars
  add column if not exists title text,
  add column if not exists cadence text,
  add column if not exists description text,
  add column if not exists image_path text,
  add column if not exists sort_order integer not null default 0,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.event_banners
  add column if not exists label text,
  add column if not exists href text,
  add column if not exists description text,
  add column if not exists image_path text,
  add column if not exists sort_order integer not null default 0,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.partners
  add column if not exists name text,
  add column if not exists description text,
  add column if not exists linkedin_url text,
  add column if not exists image_path text,
  add column if not exists sort_order integer not null default 0,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.global_officers
  add column if not exists name text,
  add column if not exists role text,
  add column if not exists intro text,
  add column if not exists linkedin_url text,
  add column if not exists image_path text,
  add column if not exists sort_order integer not null default 0,
  add column if not exists scope text not null default 'global',
  add column if not exists department_slug text,
  add column if not exists level_key text,
  add column if not exists person_key text,
  add column if not exists supervisor_key text,
  add column if not exists is_active boolean not null default true,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.applications
  add column if not exists name text,
  add column if not exists email text,
  add column if not exists position text,
  add column if not exists department text,
  add column if not exists message text,
  add column if not exists portfolio_url text,
  add column if not exists status text not null default 'new',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- Backfill defaults for rows created before the newer columns existed.
update public.media set used_in = '[]'::jsonb where used_in is null;
update public.media set size_bytes = 0 where size_bytes is null;
update public.courses set status = 'draft' where status is null;
update public.news_updates set status = 'draft' where status is null;
update public.events set status = 'draft' where status is null;
update public.events set location_type = 'Virtual' where location_type is null;
update public.applications set status = 'new' where status is null;
update public.global_officers set scope = 'global' where scope is null;
update public.global_officers set is_active = true where is_active is null;
update public.global_officers set sort_order = 0 where sort_order is null;
alter table public.departments
  add column if not exists slug text unique,
  add column if not exists name text,
  add column if not exists short_name text,
  add column if not exists tagline text not null default '',
  add column if not exists description text not null default '',
  add column if not exists icon_key text not null default 'flask',
  add column if not exists link text,
  add column if not exists link_label text,
  add column if not exists image_path text,
  add column if not exists sort_order integer not null default 0,
  add column if not exists is_active boolean not null default true,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();
alter table public.regional_representatives
  add column if not exists name text,
  add column if not exists role text,
  add column if not exists country text,
  add column if not exists state text not null default '',
  add column if not exists city text not null default '',
  add column if not exists campus text not null default '',
  add column if not exists image_path text,
  add column if not exists sort_order integer not null default 0,
  add column if not exists is_active boolean not null default true,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();
create unique index if not exists regional_representatives_identity_key
  on public.regional_representatives (name, role, country, state, city, campus);
update public.departments set tagline = '' where tagline is null;
update public.departments set description = '' where description is null;
update public.departments set icon_key = 'flask' where icon_key is null;
update public.departments set sort_order = 0 where sort_order is null;
update public.departments set is_active = true where is_active is null;
update public.regional_representatives set state = '' where state is null;
update public.regional_representatives set city = '' where city is null;
update public.regional_representatives set campus = '' where campus is null;
update public.regional_representatives set sort_order = 0 where sort_order is null;
update public.regional_representatives set is_active = true where is_active is null;

-- ---------------------------------------------------------------------------
-- 3. Access helper functions
-- ---------------------------------------------------------------------------

create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_profile_department()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select department_slug from public.profiles where id = auth.uid();
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_profile_role() in ('admin', 'super_admin'), false);
$$;

create or replace function public.can_manage_team_row(row_scope text, row_department text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_super_admin()
    or (
      public.current_profile_role() = 'department_admin'
      and row_scope = 'department'
      and row_department = public.current_profile_department()
    );
$$;

create or replace function public.can_manage_content()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_profile_role() in ('admin', 'super_admin', 'editor'), false);
$$;

-- Prevent non-admin users from escalating roles on their own profile.
create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if not (public.is_super_admin() or public.can_manage_content()) then
      raise exception 'Only admins can change roles';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_prevent_profile_role_escalation on public.profiles;
create trigger trg_prevent_profile_role_escalation
before update on public.profiles
for each row execute procedure public.prevent_profile_role_escalation();

-- ---------------------------------------------------------------------------
-- 4. Indexes
-- ---------------------------------------------------------------------------

create unique index if not exists media_bucket_path_key on public.media(bucket_path);
create index if not exists global_officers_scope_department_level_idx
  on public.global_officers (scope, department_slug, level_key, sort_order);
create index if not exists applications_status_created_idx
  on public.applications (status, created_at desc);

-- ---------------------------------------------------------------------------
-- 5. Row level security and policies
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;

alter table public.media enable row level security;
alter table public.courses enable row level security;
alter table public.news_updates enable row level security;
alter table public.events enable row level security;
alter table public.achievements enable row level security;
alter table public.news_highlights enable row level security;
alter table public.webinars enable row level security;
alter table public.event_banners enable row level security;
alter table public.partners enable row level security;
alter table public.global_officers enable row level security;
alter table public.applications enable row level security;
alter table public.departments enable row level security;
alter table public.regional_representatives enable row level security;

-- Profiles: users can read themselves; super admins can read and update all.
drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
on public.profiles for select to authenticated
using (id = auth.uid());

drop policy if exists "Super admins can read all profiles" on public.profiles;
create policy "Super admins can read all profiles"
on public.profiles for select to authenticated
using (public.is_super_admin());

drop policy if exists "Super admins can update profiles" on public.profiles;
create policy "Super admins can update profiles"
on public.profiles for update to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

-- Media records: public read; content managers and department admins write.
drop policy if exists "Public media records are readable" on public.media;
create policy "Public media records are readable"
on public.media for select
using (true);

drop policy if exists "Authenticated users can manage media records" on public.media;
drop policy if exists "Admins can manage media records" on public.media;
create policy "Admins can manage media records"
on public.media for all to authenticated
using (public.can_manage_content() or public.current_profile_role() = 'department_admin')
with check (public.can_manage_content() or public.current_profile_role() = 'department_admin');

-- Courses.
drop policy if exists "Public published courses are readable" on public.courses;
create policy "Public published courses are readable"
on public.courses for select
using (status = 'published');

drop policy if exists "Authenticated users can manage courses" on public.courses;
drop policy if exists "Super admins can manage courses" on public.courses;
create policy "Super admins can manage courses"
on public.courses for all to authenticated
using (public.can_manage_content())
with check (public.can_manage_content());

-- News updates.
drop policy if exists "Public published news is readable" on public.news_updates;
create policy "Public published news is readable"
on public.news_updates for select
using (status = 'published');

drop policy if exists "Authenticated users can manage news" on public.news_updates;
drop policy if exists "Super admins can manage news" on public.news_updates;
create policy "Super admins can manage news"
on public.news_updates for all to authenticated
using (public.can_manage_content())
with check (public.can_manage_content());

-- Events.
drop policy if exists "Public published events are readable" on public.events;
create policy "Public published events are readable"
on public.events for select
using (status = 'published');

drop policy if exists "Authenticated users can manage events" on public.events;
drop policy if exists "Super admins can manage events" on public.events;
create policy "Super admins can manage events"
on public.events for all to authenticated
using (public.can_manage_content())
with check (public.can_manage_content());

-- Achievements.
drop policy if exists "Public achievements are readable" on public.achievements;
create policy "Public achievements are readable"
on public.achievements for select
using (true);

drop policy if exists "Authenticated users can manage achievements" on public.achievements;
drop policy if exists "Super admins can manage achievements" on public.achievements;
create policy "Super admins can manage achievements"
on public.achievements for all to authenticated
using (public.can_manage_content())
with check (public.can_manage_content());

-- News highlights.
drop policy if exists "Public news highlights are readable" on public.news_highlights;
create policy "Public news highlights are readable"
on public.news_highlights for select
using (true);

drop policy if exists "Authenticated users can manage news highlights" on public.news_highlights;
drop policy if exists "Super admins can manage news highlights" on public.news_highlights;
create policy "Super admins can manage news highlights"
on public.news_highlights for all to authenticated
using (public.can_manage_content())
with check (public.can_manage_content());

-- Webinars.
drop policy if exists "Public webinars are readable" on public.webinars;
create policy "Public webinars are readable"
on public.webinars for select
using (true);

drop policy if exists "Authenticated users can manage webinars" on public.webinars;
drop policy if exists "Super admins can manage webinars" on public.webinars;
create policy "Super admins can manage webinars"
on public.webinars for all to authenticated
using (public.can_manage_content())
with check (public.can_manage_content());

-- Event banners.
drop policy if exists "Public event banners are readable" on public.event_banners;
create policy "Public event banners are readable"
on public.event_banners for select
using (true);

drop policy if exists "Authenticated users can manage event banners" on public.event_banners;
drop policy if exists "Super admins can manage event banners" on public.event_banners;
create policy "Super admins can manage event banners"
on public.event_banners for all to authenticated
using (public.can_manage_content())
with check (public.can_manage_content());

-- Partners.
drop policy if exists "Public partners are readable" on public.partners;
create policy "Public partners are readable"
on public.partners for select
using (true);

drop policy if exists "Authenticated users can manage partners" on public.partners;
drop policy if exists "Super admins can manage partners" on public.partners;
create policy "Super admins can manage partners"
on public.partners for all to authenticated
using (public.can_manage_content())
with check (public.can_manage_content());

-- Global officers and department teams.
drop policy if exists "Public global officers are readable" on public.global_officers;
create policy "Public global officers are readable"
on public.global_officers for select
using (true);

drop policy if exists "Authenticated users can manage global officers" on public.global_officers;
drop policy if exists "Admins can manage global officers" on public.global_officers;
create policy "Admins can manage global officers"
on public.global_officers for all to authenticated
using (public.can_manage_team_row(scope, department_slug))
with check (public.can_manage_team_row(scope, department_slug));

-- Applications: public insert, admin read/update/delete.
drop policy if exists "Public can submit applications" on public.applications;
create policy "Public can submit applications"
on public.applications for insert to anon, authenticated
with check (status = 'new');

drop policy if exists "Admins can read applications" on public.applications;
create policy "Admins can read applications"
on public.applications for select to authenticated
using (public.can_manage_content());

drop policy if exists "Admins can update applications" on public.applications;
create policy "Admins can update applications"
on public.applications for update to authenticated
using (public.can_manage_content())
with check (public.can_manage_content());

drop policy if exists "Admins can delete applications" on public.applications;
create policy "Admins can delete applications"
on public.applications for delete to authenticated
using (public.can_manage_content());

drop policy if exists "Public can read active departments" on public.departments;
create policy "Public can read active departments"
on public.departments for select to anon, authenticated
using (is_active);

drop policy if exists "Admins can read all departments" on public.departments;
create policy "Admins can read all departments"
on public.departments for select to authenticated
using (public.can_manage_content());

drop policy if exists "Admins can insert departments" on public.departments;
create policy "Admins can insert departments"
on public.departments for insert to authenticated
with check (public.can_manage_content());

drop policy if exists "Admins can update departments" on public.departments;
create policy "Admins can update departments"
on public.departments for update to authenticated
using (public.can_manage_content())
with check (public.can_manage_content());

drop policy if exists "Admins can delete departments" on public.departments;
create policy "Admins can delete departments"
on public.departments for delete to authenticated
using (public.can_manage_content());

drop policy if exists "Public can read active representatives" on public.regional_representatives;
create policy "Public can read active representatives"
on public.regional_representatives for select to anon, authenticated
using (is_active);

drop policy if exists "Admins can read all representatives" on public.regional_representatives;
create policy "Admins can read all representatives"
on public.regional_representatives for select to authenticated
using (public.can_manage_content());

drop policy if exists "Admins can insert representatives" on public.regional_representatives;
create policy "Admins can insert representatives"
on public.regional_representatives for insert to authenticated
with check (public.can_manage_content());

drop policy if exists "Admins can update representatives" on public.regional_representatives;
create policy "Admins can update representatives"
on public.regional_representatives for update to authenticated
using (public.can_manage_content())
with check (public.can_manage_content());

drop policy if exists "Admins can delete representatives" on public.regional_representatives;
create policy "Admins can delete representatives"
on public.regional_representatives for delete to authenticated
using (public.can_manage_content());

-- ---------------------------------------------------------------------------
-- 6. Storage bucket and object policies
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  52428800,
  array[
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/svg+xml',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'video/mp4',
    'video/webm',
    'video/quicktime'
  ]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public media files are readable" on storage.objects;
create policy "Public media files are readable"
on storage.objects for select
using (bucket_id = 'media');

drop policy if exists "Authenticated admins can upload media" on storage.objects;
drop policy if exists "Admins can upload media" on storage.objects;
create policy "Admins can upload media"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'media'
  and (public.can_manage_content() or public.current_profile_role() = 'department_admin')
);

drop policy if exists "Authenticated admins can update media" on storage.objects;
drop policy if exists "Admins can update media" on storage.objects;
create policy "Admins can update media"
on storage.objects for update to authenticated
using (
  bucket_id = 'media'
  and (public.can_manage_content() or public.current_profile_role() = 'department_admin')
)
with check (
  bucket_id = 'media'
  and (public.can_manage_content() or public.current_profile_role() = 'department_admin')
);

drop policy if exists "Authenticated admins can delete media" on storage.objects;
drop policy if exists "Admins can delete media" on storage.objects;
create policy "Admins can delete media"
on storage.objects for delete to authenticated
using (
  bucket_id = 'media'
  and (public.can_manage_content() or public.current_profile_role() = 'department_admin')
);

-- ---------------------------------------------------------------------------
-- 7. Seed content
-- ---------------------------------------------------------------------------

insert into public.achievements (title, badge, description, sort_order)
select * from (values
  ('6-Lecture SRMA Workshop Series', 'Flagship', 'A structured six-lecture series on systematic review and meta-analysis methodology, from basics to publication.', 0),
  ('LTE Recap & Interactive Q&A', 'Completed', 'A recap session on Letter to the Editor writing with live, interactive Q&A - held in collaboration with NSRI.', 1),
  ('Basics of Research & Publication', 'Ongoing', 'A free introductory workshop covering research fundamentals and why structured mentorship matters.', 2),
  ('Collaborative Research Week × NSRI BUMHS-LC', 'Featured', 'A multi-day intensive research program co-hosted with NSRI BUMHS-LC, covering the full research pipeline.', 3)
) as seed(title, badge, description, sort_order)
where not exists (select 1 from public.achievements);

insert into public.news_highlights (title, description, sort_order)
select * from (values
  ('SRMA Project-1 underway, led by Tarooba Khan', 'MEDX''s flagship active systematic review is progressing toward its September completion target.', 0),
  ('Research Week wraps with NSRI BUMHS-LC', 'Students completed the full pipeline - from topic selection to manuscript writing and SPSS analysis.', 1),
  ('GradMeta partnership brings members free SR tooling', 'MEDX members now get access to GradMeta''s professional systematic review tool at no cost.', 2)
) as seed(title, description, sort_order)
where not exists (select 1 from public.news_highlights);

insert into public.webinars (title, cadence, description, sort_order)
select * from (values
  ('SRMA Free Lecture Series', 'Recurring', 'Free introductory lectures on systematic review and meta-analysis methodology, open to all.', 0),
  ('LTE Lecture Series', 'Ongoing Cohorts', 'Structured lectures on Letter to the Editor writing and long-term mentorship engagement.', 1)
) as seed(title, cadence, description, sort_order)
where not exists (select 1 from public.webinars);

insert into public.event_banners (label, href, sort_order)
select * from (values
  ('Global Main Officer Recruitment', '/team', 0),
  ('City Representative Slots Open', '/city-reps', 1),
  ('Campus Ambassador Recruitment', '/city-reps', 2),
  ('MEDX Minds - Speakers & Storytellers', '/medx-minds', 3)
) as seed(label, href, sort_order)
where not exists (select 1 from public.event_banners);

insert into public.partners (name, description, linkedin_url, sort_order)
select * from (values
  ('Metasphere Global', 'AI-Powered Research & Education for Clinician-Scientists.', 'https://www.linkedin.com/company/metasphere-global/', 0),
  ('GradMeta', 'AI-Powered Research Solutions', 'https://www.linkedin.com/company/gradmeta/', 1),
  ('SRF AKU', 'Student Research Forum, Aga Khan University', null, 2),
  ('NSRI BUMHS-LC', 'National Students Research Institution', null, 3)
) as seed(name, description, linkedin_url, sort_order)
where not exists (select 1 from public.partners);

insert into public.departments (slug, name, short_name, tagline, description, icon_key, sort_order)
select * from (values
  ('research', 'Department of Research', 'Research', 'SRMA Mentorship · Cohorts · Publication', 'Structured mentorship and cohort programs guiding students from methodology basics to published, peer-reviewed research.', 'flask', 0),
  ('education', 'Department of Education', 'Education & Higher Pathways', 'Academic Programs · Higher Pathways', 'Health awareness, clinical skills training, evidence-based study materials, and guidance for USMLE, PLAB, AMC & Gulf licensing.', 'graduation', 1),
  ('medical-exchange', 'Department of Medical Exchange', 'Medical Exchange', 'SUSI · UGRAD · Global Electives', 'International exchange placements, electives, and observership announcements connecting students across borders.', 'globe', 2),
  ('technology', 'Department of Technology & Innovation', 'Technology & Innovation', 'Centralized LMS · AI Study Companion', 'The technology backbone of MEDX - a centralized learning platform with course tracking, certificates, and AI-assisted study tools.', 'cpu', 3),
  ('partnerships', 'Department of Partnerships & External Affairs', 'Partnerships & External Affairs', 'Strategic Collaborations', 'Building and stewarding MEDX''s strategic collaborations with institutions, forums, and organizations worldwide.', 'handshake', 4),
  ('medx-minds', 'Department of MEDX Minds', 'MEDX Minds', 'Mental Health & Wellbeing', 'Dedicated to student mental health - burnout prevention, resilience, peer community, and storytelling.', 'heart', 5)
) as seed(slug, name, short_name, tagline, description, icon_key, sort_order)
where not exists (select 1 from public.departments);

insert into public.regional_representatives (name, role, country, state, city, campus, sort_order)
select * from (values
  ('Abdul Waseh Khan', 'City Representative', 'Pakistan', 'Khyber Pakhtunkhwa', 'Abbottabad', 'AIMC Abbottabad', 0),
  ('Rishmi Ayodhya Sri Wijebandara', 'City Representative', 'Sri Lanka', 'Western Province', 'Colombo', 'Edgehill University UK', 1),
  ('Mahrukh Randhawa', 'City Representative', 'Pakistan', 'Punjab', 'Faisalabad', 'Aziz Fatima Medical College', 2),
  ('Stefanny Yelitzha Lopez Prada', 'City Representative', 'Colombia', 'Santander', 'Bucaramanga', 'UNAB', 3),
  ('Ghulam Dastagir', 'City Representative', 'Pakistan', 'Khyber Pakhtunkhwa', 'D.I. Khan', 'BMC Quetta', 4),
  ('Laksh Anand Lasi', 'City Representative', 'Pakistan', 'Sindh', 'Karachi', 'Bolan Medical College', 5),
  ('Muhammad Abubakar', 'City Representative', 'Pakistan', 'Punjab', 'Sialkot', 'KMSMC Sialkot', 6),
  ('Ibrahim', 'City Representative', 'Canada', 'Unspecified Region', 'Canada', 'General', 7),
  ('Farheen Kausar Khattak', 'Campus Ambassador', 'Pakistan', 'Khyber Pakhtunkhwa', 'Peshawar', 'KMC Peshawar', 8),
  ('Afza Ilyas Kamboh', 'Campus Ambassador', 'Pakistan', 'Balochistan', 'Quetta', 'BMC Quetta', 9),
  ('Aiss Talib', 'Campus Ambassador', 'Pakistan', 'Punjab', 'Multan', 'CMH Multan', 10),
  ('Tooba Maqsood', 'Campus Ambassador', 'Pakistan', 'Punjab', 'Rawalpindi', 'Rawalpindi Medical University', 11),
  ('Fareeha Awan', 'Campus Ambassador', 'Pakistan', 'Punjab', 'Lahore', 'Fatima Jinnah Medical University', 12)
) as seed(name, role, country, state, city, campus, sort_order)
where not exists (select 1 from public.regional_representatives);

-- Preserve existing admin/editor roles. New signups are handled by auth trigger (see phase 1 section).

insert into public.global_officers (name, role, intro, sort_order)
select * from (values
  ('Sangeen Khan Mandokhail', 'Founder & Chief Executive Officer (CEO)', 'Founded MEDX R&Ed to give medical students structured access to research methodology, mentorship, and a global peer network.', 0),
  ('Ifza Zia', 'Co-Founder & Chief Operational Officer (COO)', 'Co-founder overseeing MEDX''s day-to-day operations across departments and chapters.', 1),
  ('Soham Biren', 'Chief Internal Officer (CIO)', 'Co-founder shaping MEDX''s information and technology strategy.', 2),
  ('Smyan Reddy', 'Chief Advisor (CA)', 'Advises MEDX leadership across strategy and program direction.', 3),
  ('Tarooba Khan', 'Chief Research Officer (CRO)', 'Leads MEDX''s research strategy and currently heads SRMA Project-1.', 4),
  ('Aruzhan Maratova', 'Chief Tech Officer (CTO)', 'Leads MEDX''s technology direction, including the centralized LMS.', 5),
  ('Imad Khan', 'Chief Officer MEDX Education (CO.ME)', 'Leads MEDX''s education strategy across academic programs and Higher Pathways guidance.', 6),
  ('Shaikh Kamil', 'Chief External Affairs and Partnerships Officer (CEPO)', 'Leads MEDX''s strategic partnerships and external collaborations.', 7),
  ('Open Position', 'Chief Officer MEDX Minds (Co.MM)', null, 8),
  ('Open Position', 'Chief Officer Medical Exchange (CO.MX)', null, 9)
) as seed(name, role, intro, sort_order)
where not exists (select 1 from public.global_officers);

insert into public.courses (title, category, description, status, registration_url)
select * from (values
  ('SRMA Foundations', 'Research', 'Systematic review and meta-analysis methodology.', 'published', 'https://forms.gle/yJzGnk4DwmWysygv9'),
  ('Manuscript Writing Essentials', 'Research', 'Practical manuscript writing skills for medical research.', 'published', 'https://forms.gle/yJzGnk4DwmWysygv9'),
  ('SPSS for Medical Research', 'Technology', 'A practical introduction to SPSS data analysis.', 'published', 'https://forms.gle/yJzGnk4DwmWysygv9')
) as seed(title, category, description, status, registration_url)
where not exists (select 1 from public.courses);

insert into public.events (title, category, date, time, timezone, location_type, description, status, registration_url, image_path)
select * from (values
  ('ASH Annual Meeting', 'Conference', null::date, null::time, null, 'Virtual', 'MEDX R&Ed is preparing participants for the American Society of Hematology Annual Meeting - one of the premier global conferences in blood disorders research. Apply for mentorship and abstract preparation support.', 'published', 'https://forms.gle/yJzGnk4DwmWysygv9', null),
  ('SVIN Annual Meeting', 'Conference', null::date, null::time, null, 'Virtual', 'Society of Vascular and Interventional Neurology Annual Meeting. MEDX is coordinating participation and abstract submissions for students.', 'published', 'https://forms.gle/yJzGnk4DwmWysygv9', null),
  ('MEDX × NSRI Complete Research Week', 'Workshop', '2026-07-20'::date, '22:00'::time, 'PKT', 'Virtual', '6-day intensive online research program in collaboration with NSRI BUMHS-LC. Covering Cross-Sectional Studies, SPSS Data Analysis, Manuscript Writing, and more. Mentors: Dr. Rida Noor & Abdul Moiz.', 'published', 'https://docs.google.com/forms/d/e/1FAIpQLSfCvfQnpyB96EkLhmeIVv8JZl3VOeSBSQITBiBNa3R5FydsBQ/viewform', 'site/nsri-and-medx-announces-complete-research-week.webp'),
  ('LTE Free Workshop - Letter to the Editor', 'Workshop', '2026-07-18'::date, '22:00'::time, 'PKT', 'Virtual', 'Free session on Letter to the Editor writing - what it is, structure, journal selection, and submission process. Speaker: Imad Khan.', 'published', null, 'site/collaboration-nsri-and-medx-LTE-recap-and-question-and-answer.webp'),
  ('SRMA Free Lecture Series', 'Workshop', null::date, '20:00'::time, 'PKT', 'Virtual', 'Free introductory lectures on systematic review and meta-analysis methodology. Open to all. Sessions are held regularly.', 'published', 'https://forms.gle/yJzGnk4DwmWysygv9', null),
  ('MEDX Website Official Launch', 'Community', null::date, null::time, null, 'Virtual', 'Official MEDX website launch - a live session with the global team and a guest speaker.', 'published', 'https://forms.gle/yJzGnk4DwmWysygv9', null),
  ('Campus Ambassador Recruitment Drive', 'Recruitment', null::date, null::time, null, 'Virtual', 'MEDX is recruiting Campus Ambassadors across institutions worldwide.', 'published', 'https://forms.gle/yJzGnk4DwmWysygv9', 'site/medx-join-us-as-campus-ambassadors.webp'),
  ('Conjunctivitis: A Common Eye Condition Often Mistaken for Dust Allergy', 'Webinar', '2026-12-22'::date, '21:30'::time, 'PKT (UTC+5)', 'Virtual', 'An expert-led educational session exploring conjunctivitis, its causes, clinical presentation, differential diagnosis, and management. The session aims to improve clinical understanding and awareness of one of the most common eye conditions, often mistaken for simple dust allergy.', 'draft', null, '/events/conjunctivitis-dec-22-2026.jpg')
) as seed(title, category, date, time, timezone, location_type, description, status, registration_url, image_path)
where not exists (select 1 from public.events where title = seed.title);

-- ---------------------------------------------------------------------------
-- 8. Media backfills
-- ---------------------------------------------------------------------------

insert into public.media (file_name, bucket_path, mime_type, size_bytes, used_in)
select split_part(name, '/', 2), name,
  coalesce(metadata->>'mimetype', 'application/octet-stream'),
  coalesce((metadata->>'size')::bigint, 0), '[]'::jsonb
from storage.objects
where bucket_id = 'media' and name like 'site/%'
on conflict (bucket_path) do nothing;

update public.achievements
set image_path = (
  select bucket_path from public.media
  where file_name = 'medx-systematic-review-and-meta-analysis-project.webp'
  limit 1
)
where title = '6-Lecture SRMA Workshop Series'
  and image_path is null;

update public.achievements
set image_path = (
  select bucket_path from public.media
  where file_name = 'collaboration-nsri-and-medx-LTE-recap-and-question-and-answer.webp'
  limit 1
)
where title = 'LTE Recap & Interactive Q&A'
  and image_path is null;

update public.achievements
set image_path = (
  select bucket_path from public.media
  where file_name = 'medx-invites-you-to-join-free-workshop-basics-of-research-and-why-srma-mentorship-is-essential.webp'
  limit 1
)
where title = 'Basics of Research & Publication'
  and image_path is null;

update public.achievements
set image_path = (
  select bucket_path from public.media
  where file_name = 'nsri-and-medx-announces-complete-research-week.webp'
  limit 1
)
where title = 'Collaborative Research Week × NSRI BUMHS-LC'
  and image_path is null;

update public.event_banners b
set image_path = (
  select bucket_path from public.media m
  where m.file_name = case b.label
    when 'Global Main Officer Recruitment' then 'medx-calls-main-officers.webp'
    when 'City Representative Slots Open' then 'medx-announces-slots-for-city-representative.webp'
    when 'Campus Ambassador Recruitment' then 'medx-join-us-as-campus-ambassadors.webp'
    when 'MEDX Minds - Speakers & Storytellers' then 'medx-minds-join-us-as-speakers-or-story-tellers.webp'
  end
  limit 1
)
where b.image_path is null;

update public.events
set image_path = (
  select bucket_path from public.media
  where file_name = 'nsri-and-medx-announces-complete-research-week.webp'
  limit 1
)
where title = 'MEDX × NSRI Complete Research Week'
  and image_path is null;

update public.events
set image_path = (
  select bucket_path from public.media
  where file_name = 'collaboration-nsri-and-medx-LTE-recap-and-question-and-answer.webp'
  limit 1
)
where title = 'LTE Free Workshop - Letter to the Editor'
  and image_path is null;

update public.events
set image_path = (
  select bucket_path from public.media
  where file_name = 'medx-join-us-as-campus-ambassadors.webp'
  limit 1
)
where title = 'Campus Ambassador Recruitment Drive'
  and image_path is null;

-- ---------------------------------------------------------------------------
-- 9. Officer hierarchy backfills
-- ---------------------------------------------------------------------------

update public.global_officers
set level_key = case
  when sort_order < 100 then 'executive'
  when sort_order < 200 then 'director'
  when sort_order < 300 then 'head'
  when sort_order < 400 then 'mentor'
  else 'mentor'
end
where level_key is null
  and scope = 'global';

update public.global_officers
set person_key = case
  when lower(trim(name)) = 'open position'
    then regexp_replace(lower(name), '[^a-z0-9]+', '', 'g')
      || '|'
      || regexp_replace(lower(coalesce(role, '')), '[^a-z0-9]+', '', 'g')
  else regexp_replace(lower(coalesce(name, '')), '[^a-z0-9]+', '', 'g')
end
where person_key is null
  and name is not null;


-- ---------------------------------------------------------------------------
-- 12. Phase 1: events, registrations, memberships, notifications (additive)
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column if not exists whatsapp_contact text,
  add column if not exists campus text,
  add column if not exists country text,
  add column if not exists city text,
  add column if not exists phone text,
  add column if not exists avatar_path text,
  add column if not exists bio text,
  add column if not exists headline text,
  add column if not exists institution text,
  add column if not exists degree_program text,
  add column if not exists year_of_study text,
  add column if not exists linkedin_url text,
  add column if not exists instagram_url text,
  add column if not exists member_code text,
  add column if not exists profile_public boolean not null default false;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_role_check') then
    alter table public.profiles
      add constraint profiles_role_check
      check (role is null or role in ('user','member','editor','department_admin','admin','super_admin'));
  end if;
end $$;

create or replace function public.next_profile_member_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare v text;
begin
  loop
    v := 'MX-' || lpad(floor(random() * 1000000)::text, 6, '0');
    exit when not exists (select 1 from public.profiles where member_code = v);
  end loop;
  return v;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare mc text;
begin
  mc := public.next_profile_member_code();
  insert into public.profiles (id, email, full_name, role, member_code)
  values (
    new.id,
    new.email,
    nullif(coalesce(new.raw_user_meta_data->>'full_name', ''), ''),
    'member',
    mc
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(public.profiles.full_name, excluded.full_name),
        member_code = coalesce(public.profiles.member_code, excluded.member_code),
        role = coalesce(public.profiles.role, excluded.role),
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- backfill profiles for existing auth users without touching existing roles
insert into public.profiles (id, email, full_name, role)
select id, email, nullif(coalesce(raw_user_meta_data->>'full_name',''),''), 'member'
from auth.users
on conflict (id) do update
  set email = excluded.email,
      full_name = coalesce(public.profiles.full_name, excluded.full_name),
      role = coalesce(public.profiles.role, 'member'),
      updated_at = now();

-- assign member codes to existing profiles that don't have one
do $$
declare r record; mc text;
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='profiles' and column_name='member_code'
  ) then
    for r in select id from public.profiles where member_code is null loop
      loop
        mc := 'MX-' || lpad(floor(random() * 1000000)::text, 6, '0');
        exit when not exists (select 1 from public.profiles where member_code = mc);
      end loop;
      update public.profiles set member_code = mc where id = r.id and member_code is null;
    end loop;
  end if;
end $$;

alter table public.events
  add column if not exists slug text,
  add column if not exists format text,
  add column if not exists event_type text,
  add column if not exists speaker_name text,
  add column if not exists speaker_title text,
  add column if not exists registration_open boolean not null default false,
  add column if not exists price_amount numeric(12,2),
  add column if not exists currency text not null default 'PKR',
  add column if not exists payment_enabled boolean not null default false,
  add column if not exists member_price_amount numeric(12,2),
  add column if not exists member_free boolean not null default false,
  add column if not exists who_can_register text not null default 'everyone',
  add column if not exists registration_deadline timestamptz,
  add column if not exists seat_limit integer,
  add column if not exists certificate_enabled boolean not null default false,
  add column if not exists recording_enabled boolean not null default false;

update public.events
set slug = coalesce(nullif(slug, ''), regexp_replace(lower(coalesce(title, id::text)), '[^a-z0-9]+', '-', 'g'))
where slug is null or slug = '';

create unique index if not exists events_slug_key on public.events(slug);
create index if not exists events_slug_status_idx on public.events(slug, status);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'events_who_can_register_check') then
    alter table public.events add constraint events_who_can_register_check
      check (who_can_register in ('everyone','members_only'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'events_seat_limit_check') then
    alter table public.events add constraint events_seat_limit_check
      check (seat_limit is null or seat_limit > 0);
  end if;
end $$;

create table if not exists public.event_private_settings (
  event_id uuid primary key references public.events(id) on delete cascade,
  join_link text,
  payment_instructions text,
  recording_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.event_private_settings enable row level security;
drop policy if exists "Admins can manage event private settings" on public.event_private_settings;
create policy "Admins can manage event private settings"
on public.event_private_settings for all to authenticated
using (public.can_manage_content())
with check (public.can_manage_content());

create table if not exists public.settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.settings enable row level security;
drop policy if exists "Public can read settings" on public.settings;
create policy "Public can read settings" on public.settings for select using (true);
drop policy if exists "Admins can manage settings" on public.settings;
create policy "Admins can manage settings" on public.settings for all to authenticated
using (public.is_super_admin()) with check (public.is_super_admin());

insert into public.settings (key, value)
values
  ('membership.price_amount', '{"value": null}'::jsonb),
  ('membership.currency', '{"value": "PKR"}'::jsonb),
  ('membership.duration_months', '{"value": null}'::jsonb),
  ('membership.is_lifetime', '{"value": false}'::jsonb),
  ('membership.applications_open', '{"value": false}'::jsonb),
  ('membership.payment_instructions', '{"value": ""}'::jsonb)
on conflict (key) do nothing;

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  registration_code text unique,
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  whatsapp_contact text not null,
  campus text not null,
  country text not null,
  city text not null,
  amount_due numeric(12,2) not null default 0,
  currency text not null default 'PKR',
  payment_status text not null default 'not_required' check (payment_status in ('not_required','pending','approved','rejected')),
  transaction_id text,
  payment_proof_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  certificate_enabled boolean not null default false,
  certificate_verification_id text,
  certificate_issued_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, user_id)
);
create index if not exists registrations_event_idx on public.registrations(event_id, created_at desc);
create index if not exists registrations_user_idx on public.registrations(user_id, created_at desc);

create table if not exists public.membership_applications (
  id uuid primary key default gen_random_uuid(),
  application_code text unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  whatsapp_contact text not null,
  campus text not null,
  country text not null,
  city text not null,
  amount_due numeric(12,2) not null default 0,
  currency text not null default 'PKR',
  payment_status text not null default 'pending' check (payment_status in ('pending','approved','rejected')),
  transaction_id text,
  payment_proof_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists membership_applications_user_idx on public.membership_applications(user_id, created_at desc);

alter table public.membership_applications add column if not exists is_lifetime boolean;
alter table public.membership_applications add column if not exists duration_months integer;

create table if not exists public.membership_periods (
  id uuid primary key default gen_random_uuid(),
  member_code text unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  application_id uuid references public.membership_applications(id) on delete set null,
  start_date timestamptz not null,
  expiry_date timestamptz not null,
  status text not null default 'active' check (status in ('active','expired','revoked')),
  created_at timestamptz not null default now()
);
create index if not exists membership_periods_user_idx on public.membership_periods(user_id, expiry_date desc);

alter table public.membership_periods add column if not exists is_lifetime boolean not null default false;
alter table public.membership_periods alter column expiry_date drop not null;
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'membership_periods_lifetime_expiry_chk'
      and conrelid = 'public.membership_periods'::regclass
  ) then
    alter table public.membership_periods
      add constraint membership_periods_lifetime_expiry_chk
      check ((is_lifetime and expiry_date is null) or (not is_lifetime and expiry_date is not null));
  end if;
end $$;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

alter table public.registrations enable row level security;
alter table public.membership_applications enable row level security;
alter table public.membership_periods enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "Users can read own registrations" on public.registrations;
create policy "Users can read own registrations" on public.registrations for select to authenticated using (user_id = auth.uid());
drop policy if exists "Admins can read registrations" on public.registrations;
create policy "Admins can read registrations" on public.registrations for select to authenticated using (public.can_manage_content());
drop policy if exists "Admins can update registrations" on public.registrations;
create policy "Admins can update registrations" on public.registrations for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists "Users can read own membership applications" on public.membership_applications;
create policy "Users can read own membership applications" on public.membership_applications for select to authenticated using (user_id = auth.uid());
drop policy if exists "Admins can read membership applications" on public.membership_applications;
create policy "Admins can read membership applications" on public.membership_applications for select to authenticated using (public.can_manage_content());
drop policy if exists "Admins can update membership applications" on public.membership_applications;
create policy "Admins can update membership applications" on public.membership_applications for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists "Users can read own membership periods" on public.membership_periods;
create policy "Users can read own membership periods" on public.membership_periods for select to authenticated using (user_id = auth.uid());
drop policy if exists "Admins can read membership periods" on public.membership_periods;
create policy "Admins can read membership periods" on public.membership_periods for select to authenticated using (public.can_manage_content());
drop policy if exists "Admins can manage membership periods" on public.membership_periods;
create policy "Admins can manage membership periods" on public.membership_periods for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists "Users can read own notifications" on public.notifications;
create policy "Users can read own notifications" on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can update own notifications" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "Admins can read notifications" on public.notifications;
create policy "Admins can read notifications" on public.notifications for select to authenticated using (public.can_manage_content());


-- profile self-update
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid() and (role = (select role from public.profiles p where p.id = auth.uid())));

-- Public avatars bucket (profile photos; user-owned paths)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/jpg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public avatar files are readable" on storage.objects;
create policy "Public avatar files are readable" on storage.objects for select
using (bucket_id = 'avatars');
drop policy if exists "Users can upload own avatars" on storage.objects;
create policy "Users can upload own avatars" on storage.objects for insert to authenticated
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can update own avatars" on storage.objects;
create policy "Users can update own avatars" on storage.objects for update to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can delete own avatars" on storage.objects;
create policy "Users can delete own avatars" on storage.objects for delete to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Private proofs bucket (images/PDF only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proofs', 'proofs', false, 10485760, array['image/jpeg','image/jpg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can upload own proofs" on storage.objects;
create policy "Users can upload own proofs" on storage.objects for insert to authenticated
with check (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can read own proofs" on storage.objects;
create policy "Users can read own proofs" on storage.objects for select to authenticated
using (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Admins can read proofs" on storage.objects;
create policy "Admins can read proofs" on storage.objects for select to authenticated
using (bucket_id = 'proofs' and public.can_manage_content());
drop policy if exists "Users can update own proofs" on storage.objects;
create policy "Users can update own proofs" on storage.objects for update to authenticated
using (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);

-- Helpers / RPCs
create or replace function public.has_active_membership(p_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.membership_periods mp
    where mp.user_id = p_user_id
      and mp.status = 'active'
      and (mp.is_lifetime = true or mp.expiry_date > now())
  );
$$;

create or replace function public.create_notification(p_user_id uuid, p_type text, p_title text, p_body text, p_data jsonb default '{}'::jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  insert into public.notifications(user_id,type,title,body,data) values (p_user_id,p_type,p_title,p_body,coalesce(p_data,'{}'::jsonb)) returning id into v_id;
  -- email hook (phase 1 no-op): integrate provider here later
  return v_id;
end; $$;

create or replace function public.next_registration_code()
returns text language plpgsql security definer set search_path = public as $$
declare v text;
begin
  loop
    v := 'MEDX-REG-' || lpad((floor(random()*900000)+100000)::text, 6, '0');
    exit when not exists (select 1 from public.registrations where registration_code = v);
  end loop;
  return v;
end; $$;

create or replace function public.next_member_code()
returns text language plpgsql security definer set search_path = public as $$
declare v text;
begin
  loop
    v := 'MEDX-MEM-' || lpad((floor(random()*900000)+100000)::text, 6, '0');
    exit when not exists (select 1 from public.membership_periods where member_code = v);
  end loop;
  return v;
end; $$;

create or replace function public.calculate_event_amount(p_event_id uuid, p_user_id uuid)
returns table(amount_due numeric, currency text, requires_payment boolean) language plpgsql stable security definer set search_path = public as $$
declare e record; v_amount numeric;
begin
  select * into e from public.events where id = p_event_id;
  if not found then raise exception 'Event not found'; end if;
  if e.member_free and public.has_active_membership(p_user_id) then
    v_amount := 0;
  elsif public.has_active_membership(p_user_id) and e.member_price_amount is not null then
    v_amount := e.member_price_amount;
  else
    v_amount := coalesce(e.price_amount, 0);
  end if;
  amount_due := coalesce(v_amount,0);
  currency := coalesce(e.currency,'PKR');
  requires_payment := e.payment_enabled and coalesce(v_amount,0) > 0;
  return next;
end; $$;

create or replace function public.get_public_event(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select to_jsonb(e) - 'created_by' from public.events e
  where e.slug = p_slug and e.status = 'published'
  limit 1;
$$;

create or replace function public.get_event_access(p_slug text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e record; r record; uid uuid; is_admin boolean; unlocked boolean;
begin
  uid := auth.uid();
  select * into e from public.events where slug = p_slug and status = 'published';
  if not found then return null; end if;
  is_admin := public.is_super_admin() or public.can_manage_content();
  if uid is not null then
    select * into r from public.registrations reg where reg.event_id = e.id and reg.user_id = uid limit 1;
  end if;
  unlocked := is_admin or (r.id is not null and r.status = 'approved');
  return jsonb_build_object(
    'event', to_jsonb(e) - 'created_by',
    'registration', case when r.id is null then null else jsonb_build_object('id',r.id,'registration_code',r.registration_code,'status',r.status,'payment_status',r.payment_status,'amount_due',r.amount_due,'currency',r.currency,'certificate_enabled',r.certificate_enabled) end,
    'access', jsonb_build_object(
      'unlocked', unlocked,
      'join_link', case when unlocked then (select join_link from public.event_private_settings s where s.event_id = e.id) else null end,
      'recording_url', case when unlocked and e.recording_enabled then (select recording_url from public.event_private_settings s where s.event_id = e.id) else null end,
      'payment_instructions', case when uid is not null then (select payment_instructions from public.event_private_settings s where s.event_id = e.id) else null end
    )
  );
end; $$;

create or replace function public.submit_event_registration(
  p_event_id uuid, p_name text, p_email text, p_whatsapp text, p_campus text, p_country text, p_city text, p_transaction_id text default null, p_payment_proof_path text default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid; e record; calc record; reg public.registrations; v_status text; v_payment_status text;
begin
  uid := auth.uid();
  if uid is null then raise exception 'Authentication required'; end if;
  select * into e from public.events where id = p_event_id and status = 'published';
  if not found then raise exception 'Event not available'; end if;
  if not e.registration_open then raise exception 'Registration is closed'; end if;
  if e.who_can_register = 'members_only' and not public.has_active_membership(uid) then raise exception 'Active membership required'; end if;
  if e.registration_deadline is not null and now() > e.registration_deadline then raise exception 'Registration deadline has passed'; end if;
  if exists (select 1 from public.registrations where event_id = p_event_id and user_id = uid) then raise exception 'You have already registered for this event'; end if;
  if e.seat_limit is not null and (select count(*) from public.registrations where event_id = p_event_id and status in ('pending','approved')) >= e.seat_limit then raise exception 'No seats available'; end if;

  select * into calc from public.calculate_event_amount(p_event_id, uid);
  if calc.requires_payment then
    if coalesce(trim(p_transaction_id),'') = '' or coalesce(trim(p_payment_proof_path),'') = '' then
      raise exception 'Payment proof and transaction ID are required';
    end if;
    v_status := 'pending'; v_payment_status := 'pending';
  else
    v_status := 'approved'; v_payment_status := 'not_required';
  end if;

  insert into public.registrations (
    registration_code,event_id,user_id,name,email,whatsapp_contact,campus,country,city,amount_due,currency,payment_status,transaction_id,payment_proof_path,status,approved_by,approved_at,certificate_enabled
  ) values (
    public.next_registration_code(), p_event_id, uid, trim(p_name), trim(p_email), trim(p_whatsapp), trim(p_campus), trim(p_country), trim(p_city),
    calc.amount_due, calc.currency, v_payment_status, nullif(trim(p_transaction_id),''), nullif(trim(p_payment_proof_path),''),
    v_status, case when v_status='approved' then uid else null end, case when v_status='approved' then now() else null end, coalesce(e.certificate_enabled,false)
  ) returning * into reg;

  perform public.create_notification(uid, 'registration_submitted', 'Registration submitted', 'Your registration for '||e.title||' was submitted ('||reg.registration_code||').', jsonb_build_object('registration_id',reg.id,'event_id',e.id,'status',reg.status));
  if reg.status = 'approved' then
    perform public.create_notification(uid, 'registration_approved', 'Registration approved', 'Your registration for '||e.title||' is approved. Access is unlocked in your dashboard.', jsonb_build_object('registration_id',reg.id,'event_id',e.id,'status',reg.status));
  end if;
  return to_jsonb(reg);
end; $$;

create or replace function public.review_event_registration(p_registration_id uuid, p_action text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid; reg record; e record;
begin
  uid := auth.uid();
  if not public.is_super_admin() then raise exception 'Not authorized'; end if;
  if p_action not in ('approve','reject') then raise exception 'Invalid action'; end if;
  select r.*, ev.title as event_title into reg from public.registrations r join public.events ev on ev.id=r.event_id where r.id=p_registration_id for update;
  if not found then raise exception 'Registration not found'; end if;
  update public.registrations
    set status = case when p_action='approve' then 'approved' else 'rejected' end,
        payment_status = case when p_action='approve' and payment_status='pending' then 'approved' when p_action='reject' and payment_status='pending' then 'rejected' else payment_status end,
        approved_by = uid,
        approved_at = now(),
        updated_at = now()
    where id = p_registration_id;
  select r.*, ev.title as event_title into reg from public.registrations r join public.events ev on ev.id=r.event_id where r.id=p_registration_id;
  if p_action='approve' then
    perform public.create_notification(reg.user_id,'registration_approved','Registration approved','Your registration for '||reg.event_title||' was approved. Access is unlocked.', jsonb_build_object('registration_id',reg.id,'event_id',reg.event_id,'status','approved'));
  else
    perform public.create_notification(reg.user_id,'registration_rejected','Registration update','Your registration for '||reg.event_title||' was not approved. Please contact MEDX for details.', jsonb_build_object('registration_id',reg.id,'event_id',reg.event_id,'status','rejected'));
  end if;
  return to_jsonb(reg);
end; $$;

create or replace function public.submit_membership_application(
  p_name text, p_email text, p_whatsapp text, p_campus text, p_country text, p_city text, p_transaction_id text default null, p_payment_proof_path text default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid;
  app public.membership_applications;
  price numeric;
  cur text;
  months int;
  is_life boolean;
  apps_open boolean;
  pay_instructions text;
begin
  uid := auth.uid(); if uid is null then raise exception 'Authentication required'; end if;
  select (value->>'value')::numeric into price from public.settings where key='membership.price_amount';
  select coalesce(nullif(value->>'value',''), 'PKR') into cur from public.settings where key='membership.currency';
  select (value->>'value')::int into months from public.settings where key='membership.duration_months';
  select coalesce((value->>'value')::boolean, false) into is_life from public.settings where key='membership.is_lifetime';
  select coalesce((value->>'value')::boolean, false) into apps_open from public.settings where key='membership.applications_open';
  select coalesce(value->>'value','') into pay_instructions from public.settings where key='membership.payment_instructions';

  is_life := coalesce(is_life, false);
  apps_open := coalesce(apps_open, false);
  if not apps_open then raise exception 'Membership applications are not open yet'; end if;
  if price is null or price <= 0 then raise exception 'Membership price is not configured yet'; end if;
  if coalesce(trim(pay_instructions),'') = '' then raise exception 'Membership payment instructions are not configured yet'; end if;
  if not is_life and (months is null or months <= 0) then raise exception 'Membership duration is not configured yet'; end if;
  if exists (select 1 from public.membership_applications where user_id=uid and status='pending') then raise exception 'You already have a pending membership application'; end if;
  if public.has_active_membership(uid) then raise exception 'You already have an active membership'; end if;
  if coalesce(trim(p_transaction_id),'')='' or coalesce(trim(p_payment_proof_path),'')='' then raise exception 'Payment proof and transaction ID are required'; end if;

  insert into public.membership_applications(
    application_code,user_id,name,email,whatsapp_contact,campus,country,city,amount_due,currency,payment_status,transaction_id,payment_proof_path,status,is_lifetime,duration_months
  ) values (
    'MEDX-APP-'||lpad((floor(random()*900000)+100000)::text,6,'0'),
    uid, trim(p_name), trim(p_email), trim(p_whatsapp), trim(p_campus), trim(p_country), trim(p_city),
    price, coalesce(cur,'PKR'), 'pending', nullif(trim(p_transaction_id),''), nullif(trim(p_payment_proof_path),''), 'pending',
    is_life, case when is_life then null else months end
  ) returning * into app;

  perform public.create_notification(
    uid,
    'membership_submitted',
    'Membership application submitted',
    'Your MEDX membership application was submitted ('||app.application_code||'). Use your account email and full name as the payment reference.',
    jsonb_build_object('application_id',app.id,'application_code',app.application_code,'status',app.status)
  );
  return to_jsonb(app);
end; $$;

create or replace function public.review_membership_application(p_application_id uuid, p_action text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid;
  app record;
  months int;
  is_life boolean;
  start_at timestamptz;
  expiry_at timestamptz;
  mem_code text;
begin
  uid := auth.uid(); if not public.is_super_admin() then raise exception 'Not authorized'; end if;
  if p_action not in ('approve','reject') then raise exception 'Invalid action'; end if;
  select * into app from public.membership_applications where id=p_application_id for update;
  if not found then raise exception 'Application not found'; end if;
  if app.status <> 'pending' then raise exception 'Application already reviewed'; end if;
  if p_action='reject' then
    update public.membership_applications set status='rejected', payment_status='rejected', approved_by=uid, approved_at=now(), updated_at=now() where id=p_application_id returning * into app;
    perform public.create_notification(app.user_id,'membership_rejected','Membership update','Your MEDX membership application was not approved. Please contact MEDX for details.', jsonb_build_object('application_id',app.id,'status','rejected'));
    return to_jsonb(app);
  end if;

  -- Snapshot terms: prefer application snapshot; fall back to current settings for old pending rows.
  is_life := app.is_lifetime;
  months := app.duration_months;
  if is_life is null then
    select coalesce((value->>'value')::boolean, false) into is_life from public.settings where key='membership.is_lifetime';
    if not is_life then
      select (value->>'value')::int into months from public.settings where key='membership.duration_months';
    else
      months := null;
    end if;
  end if;

  if coalesce(is_life,false) = false and (months is null or months <= 0) then
    raise exception 'Membership duration is not configured';
  end if;

  start_at := now();
  expiry_at := case when coalesce(is_life,false) then null else now() + make_interval(months => months) end;
  mem_code := public.next_member_code();

  insert into public.membership_periods(member_code,user_id,application_id,start_date,expiry_date,status,is_lifetime)
  values (mem_code, app.user_id, app.id, start_at, expiry_at, 'active', coalesce(is_life,false));

  update public.membership_applications
  set status='approved', payment_status='approved', approved_by=uid, approved_at=now(), updated_at=now(),
      is_lifetime = coalesce(is_life,false),
      duration_months = case when coalesce(is_life,false) then null else months end
  where id=p_application_id returning * into app;

  perform public.create_notification(
    app.user_id,
    'membership_approved',
    'Membership approved',
    case when coalesce(is_life,false)
      then 'Your MEDX membership is active ('||mem_code||'). Lifetime access (no expiry).'
      else 'Your MEDX membership is active ('||mem_code||').'
    end,
    jsonb_build_object('application_id',app.id,'member_code',mem_code,'status','approved','is_lifetime',coalesce(is_life,false))
  );
  return to_jsonb(app);
end; $$;

create or replace function public.get_my_dashboard()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid;
begin
  uid := auth.uid(); if uid is null then raise exception 'Authentication required'; end if;
  return jsonb_build_object(
    'profile', (select to_jsonb(p) from public.profiles p where p.id=uid),
    'registrations', coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from (
      select r.id,r.registration_code,r.status,r.payment_status,r.amount_due,r.currency,r.created_at,r.certificate_enabled,r.certificate_verification_id,
             e.slug as event_slug,e.title as event_title,e.date as event_date,e.time as event_time,e.timezone as event_timezone,e.format as event_format
      from public.registrations r join public.events e on e.id=r.event_id where r.user_id=uid
    ) x), '[]'::jsonb),
    'membership_applications', coalesce((select jsonb_agg(to_jsonb(m) order by m.created_at desc) from public.membership_applications m where m.user_id=uid), '[]'::jsonb),
    'active_membership', (
      select to_jsonb(mp) from public.membership_periods mp
      where mp.user_id=uid and mp.status='active' and (mp.is_lifetime = true or mp.expiry_date > now())
      order by mp.is_lifetime desc, mp.expiry_date desc nulls first
      limit 1
    ),
    'membership_settings', jsonb_build_object(
      'price_amount', (select (value->>'value')::numeric from public.settings where key='membership.price_amount'),
      'currency', (select coalesce(nullif(value->>'value',''), 'PKR') from public.settings where key='membership.currency'),
      'duration_months', (select (value->>'value')::int from public.settings where key='membership.duration_months'),
      'is_lifetime', (select coalesce((value->>'value')::boolean,false) from public.settings where key='membership.is_lifetime'),
      'applications_open', (select coalesce((value->>'value')::boolean,false) from public.settings where key='membership.applications_open'),
      'payment_instructions', (select coalesce(value->>'value','') from public.settings where key='membership.payment_instructions')
    ),
    'notifications', coalesce((select jsonb_agg(to_jsonb(n) order by n.created_at desc) from public.notifications n where n.user_id=uid limit 20), '[]'::jsonb)
  );
end; $$;

grant execute on function public.get_public_event(text) to anon, authenticated;
grant execute on function public.get_event_access(text) to anon, authenticated;
grant execute on function public.submit_event_registration(uuid,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.review_event_registration(uuid,text) to authenticated;
grant execute on function public.submit_membership_application(text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.review_membership_application(uuid,text) to authenticated;
create or replace function public.get_public_member_card(p_member_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  with code as (
    select trim(p_member_code) as v
  ),
  mp as (
    select * from public.membership_periods
    where member_code = (select v from code)
    order by (status = 'active' and (is_lifetime = true or expiry_date > now())) desc, is_lifetime desc, expiry_date desc nulls first
    limit 1
  ),
  prof as (
    select p.* from public.profiles p, code
    where p.member_code = code.v
    limit 1
  )
  select case
    when exists (select 1 from mp) then (
      select jsonb_build_object(
        'found', true,
        'member_code', mp.member_code,
        'status', case
          when mp.status = 'active' and (mp.is_lifetime = true or mp.expiry_date > now()) then 'active'
          when mp.status = 'active' then 'expired'
          else mp.status
        end,
        'start_date', mp.start_date,
        'expiry_date', mp.expiry_date,
        'is_lifetime', coalesce(mp.is_lifetime, false),
        'profile_public', coalesce(p.profile_public, false),
        'profile', jsonb_build_object(
          'full_name', p.full_name,
          'avatar_path', p.avatar_path,
          'headline', case when coalesce(p.profile_public,false) then p.headline else null end,
          'bio', case when coalesce(p.profile_public,false) then p.bio else null end,
          'institution', case when coalesce(p.profile_public,false) then p.institution else null end,
          'campus', case when coalesce(p.profile_public,false) then p.campus else null end,
          'country', case when coalesce(p.profile_public,false) then p.country else null end,
          'city', case when coalesce(p.profile_public,false) then p.city else null end,
          'linkedin_url', case when coalesce(p.profile_public,false) then p.linkedin_url else null end,
          'instagram_url', case when coalesce(p.profile_public,false) then p.instagram_url else null end
        )
      )
      from mp left join public.profiles p on p.id = mp.user_id
      limit 1
    )
    when exists (select 1 from prof) then (
      select jsonb_build_object(
        'found', true,
        'member_code', p.member_code,
        'status', 'member',
        'start_date', p.created_at,
        'expiry_date', null,
        'is_lifetime', false,
        'profile_public', coalesce(p.profile_public, false),
        'profile', jsonb_build_object(
          'full_name', p.full_name,
          'avatar_path', p.avatar_path,
          'headline', case when coalesce(p.profile_public,false) then p.headline else null end,
          'bio', case when coalesce(p.profile_public,false) then p.bio else null end,
          'institution', case when coalesce(p.profile_public,false) then p.institution else null end,
          'campus', case when coalesce(p.profile_public,false) then p.campus else null end,
          'country', case when coalesce(p.profile_public,false) then p.country else null end,
          'city', case when coalesce(p.profile_public,false) then p.city else null end,
          'linkedin_url', case when coalesce(p.profile_public,false) then p.linkedin_url else null end,
          'instagram_url', case when coalesce(p.profile_public,false) then p.instagram_url else null end
        )
      )
      from prof p
      limit 1
    )
    else jsonb_build_object('found', false)
  end;
$$;

grant execute on function public.get_my_dashboard() to authenticated;
grant execute on function public.get_public_member_card(text) to anon, authenticated;

-- Backfill: event private settings rows
insert into public.event_private_settings(event_id)
select id from public.events on conflict (event_id) do nothing;
-- ---------------------------------------------------------------------------
-- 13. Reload PostgREST's schema cache
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 11. Admin account setup (run manually after creating the Auth user)
-- ---------------------------------------------------------------------------
--
-- Super admin:
-- insert into public.profiles (id, email, full_name, role, department_slug)
-- select id, email, coalesce(raw_user_meta_data->>'full_name', email), 'super_admin', null
-- from auth.users
-- where email = 'owner@example.com'
-- on conflict (id) do update
--   set role = excluded.role,
--       department_slug = excluded.department_slug;
--
-- Department admin (research, education, medical-exchange, technology,
-- partnerships, medx-minds):
-- update public.profiles
-- set role = 'department_admin', department_slug = 'research'
-- where email = 'research-head@example.com';

-- VisitMoz admin data schema and access policies
-- Run this script once in Supabase Dashboard > SQL Editor.
-- Access is enforced by PostgreSQL RLS, not only by the admin interface.

create table if not exists public.visitmoz_content (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('destination', 'stay', 'partner', 'ad', 'content')),
  title text not null check (char_length(trim(title)) between 1 and 140),
  category text not null check (char_length(trim(category)) between 1 and 80),
  location text,
  description text,
  image_url text,
  status text not null default 'draft' check (status in ('published', 'draft', 'active', 'expired')),
  featured boolean not null default false,
  starts_at date,
  ends_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint visitmoz_ad_dates_valid check (starts_at is null or ends_at is null or ends_at >= starts_at)
);

create table if not exists public.visitmoz_settings (
  key text primary key check (char_length(key) between 1 and 80),
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace function public.visitmoz_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists visitmoz_content_updated_at on public.visitmoz_content;
create trigger visitmoz_content_updated_at before update on public.visitmoz_content
for each row execute function public.visitmoz_set_updated_at();
drop trigger if exists visitmoz_settings_updated_at on public.visitmoz_settings;
create trigger visitmoz_settings_updated_at before update on public.visitmoz_settings
for each row execute function public.visitmoz_set_updated_at();

alter table public.visitmoz_content enable row level security;
alter table public.visitmoz_settings enable row level security;

-- Only the explicitly authorized, authenticated admin identity can access or mutate these tables.
drop policy if exists "VisitMoz admin manages content" on public.visitmoz_content;
create policy "VisitMoz admin manages content" on public.visitmoz_content
for all to authenticated
using (lower((select auth.jwt() ->> 'email')) = 'guidomousinho654@gmail.com')
with check (lower((select auth.jwt() ->> 'email')) = 'guidomousinho654@gmail.com');

drop policy if exists "VisitMoz admin manages settings" on public.visitmoz_settings;
create policy "VisitMoz admin manages settings" on public.visitmoz_settings
for all to authenticated
using (lower((select auth.jwt() ->> 'email')) = 'guidomousinho654@gmail.com')
with check (lower((select auth.jwt() ->> 'email')) = 'guidomousinho654@gmail.com');

grant select, insert, update, delete on public.visitmoz_content to authenticated;
grant select, insert, update, delete on public.visitmoz_settings to authenticated;

insert into public.visitmoz_settings (key, value)
values ('languages', '{"enabled":["pt"]}'::jsonb)
on conflict (key) do nothing;

-- Content hub for Midhula Farm Hut: public Instagram Reel links and editorial blog posts.
-- Run once in Supabase SQL Editor. Public users can read only published content.
create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  title text not null check (length(title) between 3 and 140),
  excerpt text not null default '' check (length(excerpt) <= 320),
  body text not null default '' check (length(body) <= 30000),
  cover_image text check (cover_image is null or (cover_image ~ '^https://')),
  category text not null default 'Fish Care' check (length(category) <= 40),
  seo_title text check (seo_title is null or length(seo_title) <= 160),
  seo_description text check (seo_description is null or length(seo_description) <= 320),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
create index if not exists blog_posts_public_idx on public.blog_posts(published, created_at desc);
alter table public.blog_posts enable row level security;
drop policy if exists "public published blog read" on public.blog_posts;
create policy "public published blog read" on public.blog_posts for select to anon, authenticated using (published = true);
drop policy if exists "admin blog read" on public.blog_posts;
create policy "admin blog read" on public.blog_posts for select to authenticated using (is_admin());
drop policy if exists "admin blog insert" on public.blog_posts;
create policy "admin blog insert" on public.blog_posts for insert to authenticated with check (is_admin());
drop policy if exists "admin blog update" on public.blog_posts;
create policy "admin blog update" on public.blog_posts for update to authenticated using (is_admin()) with check (is_admin());
drop policy if exists "owner blog delete" on public.blog_posts;
create policy "owner blog delete" on public.blog_posts for delete to authenticated using (is_owner());
grant select on public.blog_posts to anon;
grant select, insert, update, delete on public.blog_posts to authenticated;
grant select, insert, update, delete on public.blog_posts to service_role;

create table if not exists public.instagram_reels (
  id uuid primary key default gen_random_uuid(),
  reel_url text not null check (reel_url ~ '^https://(www\.)?instagram\.com/reel/[A-Za-z0-9_-]+/?([?].*)?$'),
  caption text not null default '' check (length(caption) <= 180),
  product_slug text check (product_slug is null or product_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);
create index if not exists instagram_reels_public_idx on public.instagram_reels(published, sort_order, created_at desc);
alter table public.instagram_reels enable row level security;
drop policy if exists "public reels read" on public.instagram_reels;
create policy "public reels read" on public.instagram_reels for select to anon, authenticated using (published = true);
drop policy if exists "admin reels read" on public.instagram_reels;
create policy "admin reels read" on public.instagram_reels for select to authenticated using (is_admin());
drop policy if exists "admin reels insert" on public.instagram_reels;
create policy "admin reels insert" on public.instagram_reels for insert to authenticated with check (is_admin());
drop policy if exists "admin reels update" on public.instagram_reels;
create policy "admin reels update" on public.instagram_reels for update to authenticated using (is_admin()) with check (is_admin());
drop policy if exists "owner reels delete" on public.instagram_reels;
create policy "owner reels delete" on public.instagram_reels for delete to authenticated using (is_owner());
grant select on public.instagram_reels to anon;
grant select, insert, update, delete on public.instagram_reels to authenticated;
grant select, insert, update, delete on public.instagram_reels to service_role;

create or replace function public.touch_content_updated() returns trigger language plpgsql as
$$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists blog_posts_touch on public.blog_posts;
create trigger blog_posts_touch before update on public.blog_posts for each row execute function public.touch_content_updated();

-- Reels require a display caption/title; add a compatible column for the Admin interface.
alter table public.instagram_reels add column if not exists title text not null default 'Midhula Farm Hut Reel';
-- Ensure published posts can be read through the server-side service client (service_role bypasses RLS).


-- Official Instagram API sync controls and imported media metadata.
alter table public.instagram_reels
  add column if not exists instagram_media_id text,
  add column if not exists source text not null default 'manual' check (source in ('manual','instagram_api')),
  add column if not exists media_type text,
  add column if not exists thumbnail_url text,
  add column if not exists media_timestamp timestamptz;
create unique index if not exists instagram_reels_media_id_uidx
  on public.instagram_reels(instagram_media_id) where instagram_media_id is not null;

create table if not exists public.instagram_sync_settings (
  id integer primary key check (id = 1),
  auto_sync_enabled boolean not null default false,
  website_display_enabled boolean not null default true,
  last_synced_at timestamptz,
  last_sync_status text,
  last_sync_error text,
  account_username text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
insert into public.instagram_sync_settings (id) values (1) on conflict (id) do nothing;
alter table public.instagram_sync_settings enable row level security;
drop policy if exists "admin instagram sync settings read" on public.instagram_sync_settings;
create policy "admin instagram sync settings read" on public.instagram_sync_settings for select to authenticated using (is_admin());
drop policy if exists "owner instagram sync settings update" on public.instagram_sync_settings;
create policy "owner instagram sync settings update" on public.instagram_sync_settings for update to authenticated using (is_owner()) with check (is_owner());
grant select, update on public.instagram_sync_settings to authenticated;
grant select, insert, update on public.instagram_sync_settings to service_role;

-- Midhula Farm Hut: database schema for the future admin panel (not connected to the homepage yet).
-- Run in the Supabase SQL editor. Admin writes need a row in admin_users for the signed-in user.
create extension if not exists "pgcrypto";

create table categories (
  id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique,
  sort_order int not null default 0, visible boolean not null default true, created_at timestamptz default now()
);
create table fish_species (
  id uuid primary key default gen_random_uuid(), category_id uuid references categories(id) on delete set null,
  name text not null, slug text not null unique, scientific_name text, description text,
  quantity int, price numeric(10,2), special_price numeric(10,2), show_price boolean not null default true,
  featured boolean not null default false, available boolean not null default true, status text not null default 'draft' check (status in ('draft','published')),
  seo_title text, seo_description text, created_at timestamptz default now(), updated_at timestamptz default now()
);
create index on fish_species (category_id); create index on fish_species (status, featured);
create table fish_images (
  id uuid primary key default gen_random_uuid(), fish_id uuid not null references fish_species(id) on delete cascade,
  original_path text not null, optimized_path text, thumb_path text, focal_x real default .5, focal_y real default .5,
  is_main boolean not null default false, sort_order int not null default 0
);
create table fish_videos (
  id uuid primary key default gen_random_uuid(), fish_id uuid references fish_species(id) on delete cascade,
  title text, description text, path text not null, thumb_path text, enabled boolean not null default true, sort_order int not null default 0, on_homepage boolean not null default false
);
create table fish_360_media (
  id uuid primary key default gen_random_uuid(), fish_id uuid references fish_species(id) on delete cascade,
  title text, kind text not null check (kind in ('panorama','video','glb')), path text not null, enabled boolean not null default true, on_homepage boolean not null default false
);
create table aquarium_settings (id int primary key default 1 check (id = 1), enabled boolean not null default true, decoration text not null default 'natural', max_fish int not null default 30);
create table homepage_sections (key text primary key, enabled boolean not null default true, sort_order int not null default 0, heading text, body text, image_path text);
create table instagram_posts (
  id text primary key, permalink text not null, media_type text, media_url text, thumb_url text, caption text, posted_at timestamptz,
  hidden boolean not null default false, manual boolean not null default false
);
create table website_settings (
  id int primary key default 1 check (id = 1), show_prices boolean not null default true, enable_special_prices boolean not null default false,
  enquiry_only boolean not null default false, whatsapp text not null default '918129120437', instagram_enabled boolean not null default false,
  instagram_auto_sync boolean not null default false, instagram_max_posts int not null default 12
);
insert into website_settings default values; insert into aquarium_settings default values;
create table admin_users (user_id uuid primary key references auth.users(id) on delete cascade, role text not null default 'admin');

create or replace function is_admin() returns boolean language sql stable security definer as
$$ select exists (select 1 from admin_users where user_id = auth.uid()) $$;

-- Row level security: the public reads published rows only, admins do everything.
do $$ declare t text; begin
  foreach t in array array['categories','fish_species','fish_images','fish_videos','fish_360_media','aquarium_settings','homepage_sections','instagram_posts','website_settings','admin_users'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "admin all" on %I for all using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;
create policy "public categories" on categories for select using (visible);
create policy "public images" on fish_images for select using (exists (select 1 from fish_species f where f.id = fish_id and f.status = 'published'));
create policy "public videos" on fish_videos for select using (enabled);
create policy "public 360" on fish_360_media for select using (enabled);
create policy "public sections" on homepage_sections for select using (enabled);
create policy "public instagram" on instagram_posts for select using (not hidden);
create policy "public aquarium" on aquarium_settings for select using (true);
-- fish_species and website_settings are NOT readable directly by the public: prices must never leak when hidden.
-- The public reads fish through this view, which returns price only while price display is ON for the site and the fish.
create or replace view public_fish with (security_invoker = false) as
select f.id, f.category_id, f.name, f.slug, f.scientific_name, f.description, f.quantity, f.featured, f.available, f.seo_title, f.seo_description,
  case when s.show_prices and not s.enquiry_only and f.show_price then f.price end as price,
  case when s.show_prices and s.enable_special_prices and not s.enquiry_only and f.show_price then f.special_price end as special_price
from fish_species f cross join website_settings s where f.status = 'published';
grant select on public_fish to anon, authenticated;
create or replace view public_settings with (security_invoker = false) as select show_prices, enquiry_only, whatsapp, instagram_enabled from website_settings;
grant select on public_settings to anon, authenticated;

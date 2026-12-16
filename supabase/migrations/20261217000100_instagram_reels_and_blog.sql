-- Instagram Reel embeds and editorial blog content for Midhula Farm Hut.
-- Run this migration in Supabase SQL Editor before using the new Admin screens.
create table if not exists public.instagram_reels (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 100),
  reel_url text not null check (reel_url ~* '^https?://(www\\.)?instagram\\.com/(reel|p)/[A-Za-z0-9_-]+/?([?].*)?$'),
  product_slug text check (product_slug is null or product_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists instagram_reels_public_idx on public.instagram_reels(published, sort_order, created_at desc);
alter table public.instagram_reels enable row level security;
drop policy if exists "reels public read" on public.instagram_reels;
create policy "reels public read" on public.instagram_reels for select to anon, authenticated using (published = true);
drop policy if exists "reels admin read" on public.instagram_reels;
create policy "reels admin read" on public.instagram_reels for select to authenticated using (public.is_admin());
drop policy if exists "reels admin insert" on public.instagram_reels;
create policy "reels admin insert" on public.instagram_reels for insert to authenticated with check (public.is_admin());
drop policy if exists "reels admin update" on public.instagram_reels;
create policy "reels admin update" on public.instagram_reels for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "reels owner delete" on public.instagram_reels;
create policy "reels owner delete" on public.instagram_reels for delete to authenticated using (public.is_owner());
revoke all on public.instagram_reels from anon, authenticated;
grant select on public.instagram_reels to anon, authenticated;
grant insert, update, select, delete on public.instagram_reels to authenticated;

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  title text not null check (char_length(title) between 3 and 140),
  excerpt text check (excerpt is null or char_length(excerpt) <= 280),
  body text not null check (char_length(body) between 1 and 30000),
  cover_image text check (cover_image is null or (cover_image ~* '^https://[^ ]+$' and char_length(cover_image) <= 1000)),
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
create index if not exists blog_posts_public_idx on public.blog_posts(published, published_at desc);
alter table public.blog_posts enable row level security;
drop policy if exists "blog public read" on public.blog_posts;
create policy "blog public read" on public.blog_posts for select to anon, authenticated using (published = true);
drop policy if exists "blog admin read" on public.blog_posts;
create policy "blog admin read" on public.blog_posts for select to authenticated using (public.is_admin());
drop policy if exists "blog admin insert" on public.blog_posts;
create policy "blog admin insert" on public.blog_posts for insert to authenticated with check (public.is_admin());
drop policy if exists "blog admin update" on public.blog_posts;
create policy "blog admin update" on public.blog_posts for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "blog owner delete" on public.blog_posts;
create policy "blog owner delete" on public.blog_posts for delete to authenticated using (public.is_owner());
revoke all on public.blog_posts from anon, authenticated;
grant select on public.blog_posts to anon, authenticated;
grant insert, update, select, delete on public.blog_posts to authenticated;
drop trigger if exists instagram_reels_touch on public.instagram_reels;
create trigger instagram_reels_touch before update on public.instagram_reels for each row execute function public.touch_updated();
drop trigger if exists instagram_reels_audit on public.instagram_reels;
create trigger instagram_reels_audit after insert or update or delete on public.instagram_reels for each row execute function public.log_change();
drop trigger if exists blog_posts_touch on public.blog_posts;
create trigger blog_posts_touch before update on public.blog_posts for each row execute function public.touch_updated();
drop trigger if exists blog_posts_audit on public.blog_posts;
create trigger blog_posts_audit after insert or update or delete on public.blog_posts for each row execute function public.log_change();
grant select, insert, update, delete on public.instagram_reels, public.blog_posts to service_role;

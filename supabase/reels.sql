-- ===== Instagram reels shown on the website, with the fish in each one orderable =====
create table if not exists reels (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Za-z0-9_-]{5,40}$'),
  kind text not null default 'reel' check (kind in ('reel','p','tv')),
  title text not null default '' check (length(title) <= 120),
  product_slugs text[] not null default '{}' check (cardinality(product_slugs) <= 12),
  published boolean not null default true,
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table reels enable row level security;
drop policy if exists "reels read" on reels;   create policy "reels read" on reels for select to authenticated using (is_admin());
drop policy if exists "reels insert" on reels; create policy "reels insert" on reels for insert to authenticated with check (is_admin());
drop policy if exists "reels update" on reels; create policy "reels update" on reels for update to authenticated using (is_admin()) with check (is_admin());
drop policy if exists "reels delete" on reels; create policy "reels delete" on reels for delete to authenticated using (is_admin());
revoke all on reels from anon, authenticated;
grant select, insert, update, delete on reels to authenticated;
grant all on reels to service_role;
drop trigger if exists reels_touch on reels; create trigger reels_touch before update on reels for each row execute function touch_updated();
drop trigger if exists reels_audit on reels; create trigger reels_audit after insert or update or delete on reels for each row execute function log_change();
-- orders that start from a reel are counted separately
alter table leads drop constraint if exists leads_source_check;
alter table leads add constraint leads_source_check check (source in ('card','info','floating','nav','footer','reel','other'));

-- ===== Automatic Instagram sync + on/off switches for website sections =====
alter table settings
  add column if not exists show_reels boolean not null default true,
  add column if not exists show_reviews boolean not null default true,
  add column if not exists show_follow boolean not null default true,
  add column if not exists show_how boolean not null default true,
  add column if not exists ig_sync boolean not null default false,
  add column if not exists ig_auto_publish boolean not null default true,
  add column if not exists ig_max int not null default 8 check (ig_max between 1 and 12),
  add column if not exists ig_last_sync timestamptz,
  add column if not exists ig_last_status text check (ig_last_status is null or length(ig_last_status) <= 300);
alter table reels
  add column if not exists source text not null default 'manual' check (source in ('manual','instagram')),
  add column if not exists ig_id text;
create unique index if not exists reels_ig_id_key on reels (ig_id) where ig_id is not null;
alter table reels add column if not exists extra_names text[] not null default '{}' check (cardinality(extra_names) <= 6);
alter table reels add column if not exists video_path text check (video_path is null or video_path ~ '^[A-Za-z0-9._-]{5,120}$');
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reel-videos','reel-videos',true,52428800,array['video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public=true, file_size_limit=52428800, allowed_mime_types=array['video/mp4','video/webm','video/quicktime'];
drop policy if exists "reel videos admin insert" on storage.objects;
create policy "reel videos admin insert" on storage.objects for insert to authenticated with check (bucket_id='reel-videos' and is_admin());
drop policy if exists "reel videos admin update" on storage.objects;
create policy "reel videos admin update" on storage.objects for update to authenticated using (bucket_id='reel-videos' and is_admin());
drop policy if exists "reel videos admin delete" on storage.objects;
create policy "reel videos admin delete" on storage.objects for delete to authenticated using (bucket_id='reel-videos' and is_admin());

-- Reviews: the owner can add a review a real customer sent by WhatsApp / Instagram etc. (with their permission). Shows where it came from.
alter table reviews add column if not exists source text check (source is null or source in ('whatsapp','instagram','youtube','google','in person','website'));
alter table reviews add column if not exists added_by uuid references auth.users(id);
alter table reviews add column if not exists reviewed_on date;
drop trigger if exists reviews_audit on reviews; create trigger reviews_audit after insert or update or delete on reviews for each row execute function log_change();
grant insert (name, place, rating, body, status, source, added_by, reviewed_on) on reviews to authenticated;
drop policy if exists "reviews admin add" on reviews;
create policy "reviews admin add" on reviews for insert to authenticated with check (is_admin() and status = 'approved' and added_by = auth.uid() and source is not null);

-- ===== Offers (header ticker + offer posts), review photos/videos =====
-- Applied live as migrations "offers_and_settings_grants" and "review_media_additive". Also grants the toggle columns that the admin Settings/Reels pages save.
-- (see the migrations in the Supabase project for the exact statements)

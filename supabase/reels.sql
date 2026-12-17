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

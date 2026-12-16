-- ===== Editable pages + anonymous visitor insights =====
-- Editable pages (About, Privacy, Refund and return, Terms and any you add). Pages the owner never edits use the text built into the website.
create table if not exists site_pages (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 60),
  title text not null check (length(title) between 2 and 100),
  body text not null check (length(body) <= 20000),
  published boolean not null default true,
  in_footer boolean not null default true,
  sort_order int not null default 100,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table site_pages enable row level security;
drop policy if exists "pages read" on site_pages;   create policy "pages read" on site_pages for select to authenticated using (is_admin());
drop policy if exists "pages insert" on site_pages; create policy "pages insert" on site_pages for insert to authenticated with check (is_admin());
drop policy if exists "pages update" on site_pages; create policy "pages update" on site_pages for update to authenticated using (is_admin()) with check (is_admin());
drop policy if exists "pages delete" on site_pages; create policy "pages delete" on site_pages for delete to authenticated using (is_owner());
revoke all on site_pages from anon, authenticated;
grant select, insert, update, delete on site_pages to authenticated;
grant all on site_pages to service_role;
drop trigger if exists site_pages_touch on site_pages; create trigger site_pages_touch before update on site_pages for each row execute function touch_updated();
drop trigger if exists site_pages_audit on site_pages; create trigger site_pages_audit after insert or update or delete on site_pages for each row execute function log_change();

-- Anonymous events from the public site: which fish were opened, liked, how long they were looked at, and searches that found nothing.
-- No names, no phone numbers, no IP addresses: "visitor" is a salted hash that changes every day.
create table if not exists product_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('view','like','unlike','dwell','nosearch')),
  product_slug text check (product_slug is null or length(product_slug) <= 80),
  seconds int check (seconds is null or seconds between 0 and 600),
  term text check (term is null or length(term) <= 40),
  device text,
  visitor text not null
);
create index if not exists product_events_created_idx on product_events (created_at desc);
create index if not exists product_events_slug_idx on product_events (product_slug, kind);
create index if not exists product_events_visitor_idx on product_events (visitor, created_at desc);
alter table product_events enable row level security;
drop policy if exists "events read" on product_events;   create policy "events read" on product_events for select to authenticated using (is_admin());
drop policy if exists "events delete" on product_events; create policy "events delete" on product_events for delete to authenticated using (is_owner());
revoke all on product_events from anon, authenticated;
grant select, delete on product_events to authenticated;
grant all on product_events to service_role;

create or replace function admin_insights(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare since timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)));
        r jsonb;
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  select jsonb_build_object(
    'visitors', (select count(distinct visitor) from product_events where created_at >= since),
    'views',    (select count(*) from product_events where kind = 'view' and created_at >= since),
    'likes',    (select greatest(0, count(*) filter (where kind = 'like') - count(*) filter (where kind = 'unlike')) from product_events where kind in ('like','unlike') and created_at >= since),
    'avg_seconds', (select coalesce(round(avg(seconds)), 0) from product_events where kind = 'dwell' and created_at >= since),
    'orders',   (select count(*) from leads where created_at >= since),
    'fish', coalesce((select jsonb_agg(x) from (
        select jsonb_build_object(
          'slug', product_slug,
          'views', count(*) filter (where kind = 'view'),
          'visitors', count(distinct visitor) filter (where kind = 'view'),
          'likes', greatest(0, count(*) filter (where kind = 'like') - count(*) filter (where kind = 'unlike')),
          'seconds', coalesce(sum(seconds) filter (where kind = 'dwell'), 0),
          'avg_seconds', coalesce(round(avg(seconds) filter (where kind = 'dwell')), 0)) x
        from product_events where created_at >= since and product_slug is not null
        group by product_slug order by count(*) filter (where kind = 'view') desc limit 80) t), '[]'::jsonb),
    'orders_by_fish', coalesce((select jsonb_object_agg(product_slug, c) from (select product_slug, count(*) c from leads where created_at >= since and product_slug is not null group by 1) q), '{}'::jsonb),
    'missed', coalesce((select jsonb_agg(jsonb_build_object('term', term, 'n', n)) from (select lower(term) term, count(*) n from product_events where kind = 'nosearch' and created_at >= since group by 1 order by 2 desc limit 25) m), '[]'::jsonb),
    'daily', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'visitors', v) order by d) from (select (created_at at time zone 'Asia/Kolkata')::date d, count(distinct visitor) v from product_events where created_at >= since group by 1) z), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function admin_insights(int) from public, anon;
grant execute on function admin_insights(int) to authenticated, service_role;

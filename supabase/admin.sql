-- Midhula Farm Hut: admin panel database (Phase 1). Run once in Supabase: SQL Editor -> New query -> paste -> Run.
--
-- Security model
--   * Every table has row level security ON and NO policy for the public (anon) role, so the public API key can read nothing.
--   * The public website reads products and settings on the SERVER with the service key, and writes leads the same way.
--   * Admin screens run as the signed-in user. Only users listed in admin_users can read or write anything.
--   * 'owner' can do everything. 'staff' can work on products and leads but cannot change settings, admins or read the audit log.
--   * audit_log is append-only: nobody (not even the owner) can edit or delete rows from the app.
create extension if not exists pgcrypto;

create table if not exists admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'staff' check (role in ('owner','staff')),
  created_at timestamptz not null default now()
);

-- When settings.require_mfa is on, a password-only session (aal1) is NOT an admin, even if it talks to the database directly.
create or replace function mfa_ok() returns boolean language plpgsql stable security definer set search_path = public, auth, pg_temp as
$$ begin
  return coalesce((select not require_mfa from public.settings where id = 1), true) or coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
end $$;
create or replace function is_admin() returns boolean language sql stable security definer set search_path = public, auth, pg_temp as
$$ select mfa_ok() and exists (select 1 from public.admin_users where user_id = auth.uid()) $$;
create or replace function is_owner() returns boolean language sql stable security definer set search_path = public, auth, pg_temp as
$$ select mfa_ok() and exists (select 1 from public.admin_users where user_id = auth.uid() and role = 'owner') $$;
revoke all on function is_admin(), is_owner(), mfa_ok() from public, anon;
grant execute on function is_admin(), is_owner(), mfa_ok() to authenticated, service_role;

-- Products. Rows are "overrides" of the products already in the website code (matched by slug), or brand new products (is_custom).
create table if not exists products (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  is_custom boolean not null default false,
  name text check (name is null or length(name) between 1 and 80),
  cat text check (cat is null or length(cat) between 1 and 30),
  price numeric(10,2) check (price is null or (price >= 0 and price <= 1000000)),
  offer_price numeric(10,2) check (offer_price is null or (offer_price >= 0 and offer_price <= 1000000)),
  show_price boolean,
  stock int check (stock is null or (stock >= 0 and stock <= 100000)),
  availability text not null default 'in_stock' check (availability in ('in_stock','few_left','out_of_stock','coming_soon')),
  published boolean not null default true,
  description text check (description is null or length(description) <= 1000),
  image_path text check (image_path is null or (length(image_path) <= 200 and image_path ~ '^[a-z0-9-]+-[0-9a-f]{12}\.(jpg|png|webp)$')),
  sort_order int not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  check (not is_custom or (name is not null and cat is not null))
);

-- Site settings: exactly one row.
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  whatsapp text not null default '918129120437' check (whatsapp ~ '^[0-9]{10,15}$'),
  message_template text not null default 'Hi Midhula Farm Hut, I''m interested in: {product}{price}. Is it available?' check (length(message_template) <= 500 and position('{product}' in message_template) > 0),
  order_button_text text not null default 'Order on WhatsApp' check (length(order_button_text) between 1 and 30),
  show_prices boolean not null default true,
  enquiry_only boolean not null default false,
  floating_whatsapp boolean not null default true,
  require_mfa boolean not null default false, -- turn on by SQL only, after every admin has enrolled an authenticator
  announcement text check (announcement is null or length(announcement) <= 200),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
insert into settings (id) values (1) on conflict do nothing;

-- Leads: one row each time a visitor taps an order / WhatsApp button. Written by the server only.
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  product_slug text check (product_slug is null or length(product_slug) <= 80),
  product_name text check (product_name is null or length(product_name) <= 80),
  source text not null default 'other' check (source in ('card','info','floating','nav','footer','other')),
  device text check (device in ('mobile','desktop')),
  status text not null default 'new' check (status in ('new','contacted','won','lost')),
  note text check (note is null or length(note) <= 1000),
  follow_up date,
  contact_name text check (contact_name is null or length(contact_name) <= 80),
  contact_phone text check (contact_phone is null or length(contact_phone) <= 20),
  ip_hash text check (ip_hash is null or length(ip_hash) <= 64)
);
create index if not exists leads_created_idx on leads (created_at desc);
create index if not exists leads_ip_idx on leads (ip_hash, created_at desc);
create index if not exists leads_status_idx on leads (status, created_at desc);

-- Audit log: who changed what. Append-only.
create table if not exists audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete set null,
  action text not null check (length(action) <= 60),
  detail jsonb
);

-- Audit log is written by the database itself, so it cannot be skipped or faked by going around the website.
create or replace function log_change() returns trigger language plpgsql security definer set search_path = public, auth, pg_temp as
$$ begin
  if auth.uid() is not null then
    insert into audit_log(user_id, action, detail) values (auth.uid(), tg_table_name || '.' || lower(tg_op), case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end);
  end if;
  return null;
end $$;
revoke all on function log_change() from public, anon, authenticated;

create or replace function touch_updated() returns trigger language plpgsql as
$$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists products_touch on products; create trigger products_touch before update on products for each row execute function touch_updated();
drop trigger if exists products_audit on products; create trigger products_audit after insert or update or delete on products for each row execute function log_change();
drop trigger if exists settings_audit on settings; create trigger settings_audit after update on settings for each row execute function log_change();
drop trigger if exists leads_audit on leads; create trigger leads_audit after update or delete on leads for each row execute function log_change();
drop trigger if exists settings_touch on settings; create trigger settings_touch before update on settings for each row execute function touch_updated();

-- Row level security
alter table admin_users enable row level security;
alter table products enable row level security;
alter table settings enable row level security;
alter table leads enable row level security;
alter table audit_log enable row level security;
-- (re-running this file is safe: policies are dropped and recreated)
drop policy if exists "admin_users read" on admin_users;
create policy "admin_users read" on admin_users for select to authenticated using (user_id = auth.uid() or is_owner());
drop policy if exists "products admin" on products;
drop policy if exists "products read" on products; drop policy if exists "products insert" on products; drop policy if exists "products update" on products; drop policy if exists "products delete" on products;
create policy "products read" on products for select to authenticated using (is_admin());
create policy "products insert" on products for insert to authenticated with check (is_admin());
create policy "products update" on products for update to authenticated using (is_admin()) with check (is_admin());
create policy "products delete" on products for delete to authenticated using (is_owner());
drop policy if exists "settings read" on settings;
create policy "settings read" on settings for select to authenticated using (is_admin());
drop policy if exists "settings owner write" on settings;
create policy "settings owner write" on settings for update to authenticated using (is_owner()) with check (is_owner());
drop policy if exists "leads read" on leads;
create policy "leads read" on leads for select to authenticated using (is_admin());
drop policy if exists "leads update" on leads;
create policy "leads update" on leads for update to authenticated using (is_admin()) with check (is_admin());
drop policy if exists "leads owner delete" on leads;
create policy "leads owner delete" on leads for delete to authenticated using (is_owner());
drop policy if exists "audit insert" on audit_log;
drop policy if exists "audit owner read" on audit_log;
create policy "audit owner read" on audit_log for select to authenticated using (is_owner());

-- Nothing for the public role, ever.
revoke all on admin_users, products, settings, leads, audit_log from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
grant select on admin_users to authenticated;
grant select, insert, update, delete on products to authenticated;
grant select, update on settings to authenticated;
grant select, update, delete on leads to authenticated;
grant select on audit_log to authenticated;
-- leads columns an admin may change (the visitor-supplied columns stay read-only)
revoke update on leads from authenticated;
grant update (status, note, follow_up, contact_name, contact_phone) on leads to authenticated;
revoke update on settings from authenticated;
grant update (whatsapp, message_template, order_button_text, show_prices, enquiry_only, floating_whatsapp, announcement, updated_by) on settings to authenticated;

-- Product photos: public can view, only admins can upload / replace / delete. 4 MB, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 4194304, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 4194304, allowed_mime_types = array['image/jpeg','image/png','image/webp'];
drop policy if exists "product images admin insert" on storage.objects;
create policy "product images admin insert" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and is_admin());
drop policy if exists "product images admin update" on storage.objects;
create policy "product images admin update" on storage.objects for update to authenticated using (bucket_id = 'product-images' and is_admin());
drop policy if exists "product images admin delete" on storage.objects;
create policy "product images admin delete" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and is_admin());

-- Optional, recommended once EVERY admin has set up an authenticator app (/admin/mfa). Makes the database itself refuse password-only sessions:
--   update settings set require_mfa = true where id = 1;
-- (To undo, run the same with false in the SQL Editor.)
--
-- AFTER you create your login user (Authentication -> Users -> Add user), make yourself the owner:
--   insert into admin_users (user_id, role) select id, 'owner' from auth.users where email = 'YOUR-EMAIL-HERE';

-- Custom product types (categories). The built-in types live in the website code; these are extra ones added from the admin panel.
create table if not exists categories (
  key text primary key check (key ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(key) <= 30),
  label text not null check (length(label) between 1 and 40),
  blurb text check (blurb is null or length(blurb) <= 80),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
alter table categories enable row level security;
drop policy if exists "categories read" on categories; create policy "categories read" on categories for select to authenticated using (is_admin());
drop policy if exists "categories insert" on categories; create policy "categories insert" on categories for insert to authenticated with check (is_admin());
drop policy if exists "categories update" on categories; create policy "categories update" on categories for update to authenticated using (is_admin()) with check (is_admin());
drop policy if exists "categories delete" on categories; create policy "categories delete" on categories for delete to authenticated using (is_owner());
revoke all on categories from anon, authenticated;
grant select, insert, delete on categories to authenticated;
grant update (label, blurb, sort_order) on categories to authenticated;
drop trigger if exists categories_audit on categories; create trigger categories_audit after insert or update or delete on categories for each row execute function log_change();

-- Product photos: up to 6 uploaded photos per product (shown on the website card, gallery and order message).
create table if not exists product_photos (
  id uuid primary key default gen_random_uuid(),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  path text not null unique check (path ~ '^[a-z0-9-]+-[0-9a-f]{12}\.(jpg|png|webp)$'),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);
create index if not exists product_photos_slug_idx on product_photos (slug, sort_order, created_at);
alter table product_photos enable row level security;
drop policy if exists "photos read" on product_photos; create policy "photos read" on product_photos for select to authenticated using (is_admin());
drop policy if exists "photos insert" on product_photos; create policy "photos insert" on product_photos for insert to authenticated with check (is_admin());
drop policy if exists "photos delete" on product_photos; create policy "photos delete" on product_photos for delete to authenticated using (is_admin());
revoke all on product_photos from anon, authenticated;
grant select, insert, delete on product_photos to authenticated;
drop trigger if exists product_photos_audit on product_photos; create trigger product_photos_audit after insert or delete on product_photos for each row execute function log_change();

-- Guards enforced by the database itself (safe against two people clicking at once).
create or replace function guard_last_owner() returns trigger language plpgsql set search_path = public, pg_temp as
$$ begin
  if old.role = 'owner' and (tg_op = 'DELETE' or new.role <> 'owner') then
    perform pg_advisory_xact_lock(7001);
    if not exists (select 1 from public.admin_users where role = 'owner' and user_id <> old.user_id) then
      raise exception 'There must always be at least one owner';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
revoke all on function guard_last_owner() from public, anon, authenticated;
drop trigger if exists admin_users_guard on admin_users;
create trigger admin_users_guard before update or delete on admin_users for each row execute function guard_last_owner();

create or replace function guard_photo_cap() returns trigger language plpgsql set search_path = public, pg_temp as
$$ begin
  perform pg_advisory_xact_lock(hashtext('photos:' || new.slug));
  if (select count(*) from public.product_photos where slug = new.slug) >= 6 then
    raise exception 'A product can have up to 6 uploaded photos';
  end if;
  return new;
end $$;
revoke all on function guard_photo_cap() from public, anon, authenticated;
drop trigger if exists product_photos_cap on product_photos;
create trigger product_photos_cap before insert on product_photos for each row execute function guard_photo_cap();

-- Server key access. The public website reads products/settings and records leads through the server-only secret key.
grant select, insert, update, delete on admin_users, products, settings, leads, audit_log, categories, product_photos to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------------------------------------------------------------------------------------------
-- Customer reviews. Visitors can only SUBMIT a review (through the site's own /api/review, which uses the
-- service key); it stays 'pending' until an admin approves it. Nobody on the admin side can create or edit
-- review text, so reviews on the site can only be words a real visitor wrote.
-- ---------------------------------------------------------------------------------------------
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 40),
  place text check (place is null or char_length(place) <= 40),
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 10 and 600),
  status text not null default 'pending' check (status in ('pending','approved','hidden')),
  ip_hash text
);
create index if not exists reviews_status_created on reviews(status, created_at desc);
create index if not exists reviews_ip_created on reviews(ip_hash, created_at);
alter table reviews enable row level security;
drop policy if exists "reviews read" on reviews;
create policy "reviews read" on reviews for select to authenticated using (is_admin());
drop policy if exists "reviews moderate" on reviews;
create policy "reviews moderate" on reviews for update to authenticated using (is_admin()) with check (is_admin());
drop policy if exists "reviews owner delete" on reviews;
create policy "reviews owner delete" on reviews for delete to authenticated using (is_owner());
revoke all on reviews from anon, authenticated;
grant select, delete on reviews to authenticated;
grant update (status) on reviews to authenticated;
grant select, insert, update, delete on reviews to service_role;
drop trigger if exists reviews_audit on reviews; create trigger reviews_audit after update or delete on reviews for each row execute function log_change();

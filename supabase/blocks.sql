-- Editable homepage text blocks (Why us, Good to know, FAQ). Public reads through the server only; only admins write.
create table if not exists site_blocks (
  key text primary key check (key in ('why','good','faq')),
  body text not null check (char_length(body) between 1 and 8000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
alter table site_blocks enable row level security;
drop policy if exists "site_blocks admin all" on site_blocks;
create policy "site_blocks admin all" on site_blocks for all to authenticated using (is_admin()) with check (is_admin());
drop trigger if exists site_blocks_touch on site_blocks;
create trigger site_blocks_touch before update on site_blocks for each row execute function touch_updated();

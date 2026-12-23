-- create products
--
-- Catalog for sevenpetals.shop (Requirements 1.1, 1.5, 5.5).
-- Anyone can read active products. Only the owner, listed in private.admins, can
-- read inactive products and write.

create schema if not exists private;

-- Owner accounts. The private schema is not served by the data API.
-- Add the owner in each environment after creating the user:
--   id=$(aws amplifygen3 backend user get --env <env> --email <owner-email> --query Id --output text)
--   aws amplifygen3 db query "insert into private.admins (user_id) values ('$id')" --env <env>
create table private.admins (
  user_id    text primary key references auth."user"(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table private.admins enable row level security;

-- True when the signed-in caller is an owner. Runs as its owner so that callers
-- never need access to private.admins.
create function private.is_admin() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from private.admins a where a.user_id = (select auth.uid())) $$;
revoke execute on function private.is_admin() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

create table public.products (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name          text not null check (length(name) between 1 and 200),
  description   text not null default '',
  price_sgd     numeric(10,2) not null check (price_sgd >= 0),
  photo_url     text,
  active        boolean not null default true,
  display_order integer not null default 0,
  updated_at    timestamptz not null default now()
);
create index products_active_order_idx on public.products (display_order) where active;

create function private.set_updated_at() returns trigger
  language plpgsql set search_path = ''
  as $$ begin new.updated_at := now(); return new; end $$;
create trigger products_set_updated_at before update on public.products
  for each row execute function private.set_updated_at();

alter table public.products enable row level security;

create policy "products_select_active" on public.products for select
  to anon, authenticated using (active);
create policy "products_select_admin" on public.products for select
  to authenticated using ((select private.is_admin()));
create policy "products_insert_admin" on public.products for insert
  to authenticated with check ((select private.is_admin()));
create policy "products_update_admin" on public.products for update
  to authenticated using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy "products_delete_admin" on public.products for delete
  to authenticated using ((select private.is_admin()));

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

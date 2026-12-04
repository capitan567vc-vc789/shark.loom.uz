-- SHARKLOOM Supabase schema and access policies.
-- Product-management policies allow only the authenticated admin@sharkloom.uz account.

create extension if not exists pgcrypto;

create or replace function public.is_sharkloom_admin()
returns boolean
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@sharkloom.uz';
$$;

revoke all on function public.is_sharkloom_admin() from public;
grant execute on function public.is_sharkloom_admin() to authenticated;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  category text not null check (category in ('Erkaklar', 'Ayollar', 'Poyabzal', 'Aksessuarlar')),
  price bigint not null check (price > 0),
  sizes text[] not null default '{}',
  description text not null default '',
  image_url text,
  created_at timestamptz not null default now()
);

alter table public.products
  add column if not exists description text not null default '',
  add column if not exists old_price bigint,
  add column if not exists images text[] not null default '{}';

alter table public.products enable row level security;
grant select on public.products to anon, authenticated;
grant insert, delete on public.products to authenticated;

drop policy if exists "Anyone can read products" on public.products;
create policy "Anyone can read products"
  on public.products for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products"
  on public.products for insert
  to authenticated
  with check (public.is_sharkloom_admin());

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
  on public.products for delete
  to authenticated
  using (public.is_sharkloom_admin());

-- A public bucket allows visitors to retrieve product images; writes remain admin-only.
insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Anyone can read product images" on storage.objects;
create policy "Anyone can read product images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'products');

drop policy if exists "Admins can upload product images" on storage.objects;
create policy "Admins can upload product images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'products' and public.is_sharkloom_admin());

drop policy if exists "Admins can delete product images" on storage.objects;
create policy "Admins can delete product images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'products' and public.is_sharkloom_admin());

-- Persistent per-IP order throttling for the public checkout Edge Function.
create table if not exists public.order_rate_limits (
  ip_hash text primary key,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0),
  updated_at timestamptz not null default now()
);

alter table public.order_rate_limits enable row level security;
revoke all on public.order_rate_limits from anon, authenticated;

create or replace function public.consume_order_rate_limit(
  p_ip_hash text,
  p_limit integer default 5,
  p_window_seconds integer default 60
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_count integer;
begin
  if p_ip_hash is null or p_ip_hash = '' or p_limit < 1 or p_window_seconds < 1 then
    raise exception 'Invalid rate limit parameters';
  end if;

  insert into public.order_rate_limits (ip_hash, window_started_at, request_count, updated_at)
  values (p_ip_hash, now(), 1, now())
  on conflict (ip_hash) do update
  set
    window_started_at = case
      when public.order_rate_limits.window_started_at <= now() - (p_window_seconds * interval '1 second')
      then now()
      else public.order_rate_limits.window_started_at
    end,
    request_count = case
      when public.order_rate_limits.window_started_at <= now() - (p_window_seconds * interval '1 second')
      then 1
      else public.order_rate_limits.request_count + 1
    end,
    updated_at = now()
  returning request_count into current_count;

  return current_count <= p_limit;
end;
$$;

revoke all on function public.consume_order_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_order_rate_limit(text, integer, integer) to service_role;

-- Enable realtime for product inserts/deletes so every open storefront updates immediately.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'products'
  ) then
    alter publication supabase_realtime add table public.products;
  end if;
end;
$$;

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
  category text not null,
  price bigint not null check (price > 0),
  sizes text[] not null default '{}',
  description text not null default '',
  image_url text,
  created_at timestamptz not null default now()
);

alter table public.products
  add column if not exists description text not null default '',
  add column if not exists old_price bigint,
  add column if not exists images text[] not null default '{}',
  add column if not exists subcategory text not null default '',
  add column if not exists brand text not null default '',
  add column if not exists stock integer not null default 0 check (stock >= 0),
  add column if not exists colors text[] not null default '{}',
  add column if not exists attributes jsonb not null default '{}'::jsonb;

alter table public.products drop constraint if exists products_category_check;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique(category_id, name)
);

alter table public.categories enable row level security;
alter table public.subcategories enable row level security;
grant select on public.categories to anon, authenticated;
grant select on public.subcategories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant insert, update, delete on public.subcategories to authenticated;

drop policy if exists "Anyone can read categories" on public.categories;
create policy "Anyone can read categories"
  on public.categories for select to anon, authenticated using (true);

drop policy if exists "Anyone can read subcategories" on public.subcategories;
create policy "Anyone can read subcategories"
  on public.subcategories for select to anon, authenticated using (true);

drop policy if exists "Admins can manage categories" on public.categories;
create policy "Admins can manage categories"
  on public.categories for all to authenticated
  using (public.is_sharkloom_admin())
  with check (public.is_sharkloom_admin());

drop policy if exists "Admins can manage subcategories" on public.subcategories;
create policy "Admins can manage subcategories"
  on public.subcategories for all to authenticated
  using (public.is_sharkloom_admin())
  with check (public.is_sharkloom_admin());

insert into public.categories (name, sort_order) values
  ('Kiyimlar', 1), ('Poyabzal', 2), ('Aksessuarlar', 3), ('Elektronika', 4),
  ('Uy va oshxona', 5), ('Go‘zallik va parvarish', 6), ('Sport', 7), ('Bolalar', 8)
on conflict (name) do nothing;

insert into public.subcategories (category_id, name, sort_order)
select c.id, s.name, s.sort_order
from public.categories c
cross join lateral (
  values
    ('Erkaklar kiyimi', 1), ('Ayollar kiyimi', 2), ('Bolalar kiyimi', 3),
    ('Ustki kiyimlar', 4), ('Futbolkalar', 5), ('Shimlar', 6), ('Hoodie va svitshotlar', 7)
) as s(name, sort_order)
where c.name = 'Kiyimlar'
on conflict (category_id, name) do nothing;

insert into public.subcategories (category_id, name, sort_order)
select c.id, s.name, s.sort_order
from public.categories c
cross join lateral (
  values ('Erkaklar poyabzali',1), ('Ayollar poyabzali',2), ('Bolalar poyabzali',3),
         ('Krossovkalar',4), ('Kundalik poyabzallar',5)
) as s(name, sort_order)
where c.name = 'Poyabzal'
on conflict (category_id, name) do nothing;

insert into public.subcategories (category_id, name, sort_order)
select c.id, s.name, s.sort_order
from public.categories c
cross join lateral (
  values ('Soatlar',1), ('Sumkalar',2), ('Ko‘zoynaklar',3), ('Hamyonlar',4), ('Kamarlar',5)
) as s(name, sort_order)
where c.name = 'Aksessuarlar'
on conflict (category_id, name) do nothing;

insert into public.subcategories (category_id, name, sort_order)
select c.id, s.name, s.sort_order
from public.categories c
cross join lateral (
  values ('Smartfonlar',1), ('Quloqchinlar',2), ('Kompyuter aksessuarlari',3),
         ('Gadjetlar',4), ('Smart qurilmalar',5)
) as s(name, sort_order)
where c.name = 'Elektronika'
on conflict (category_id, name) do nothing;

update public.products
set category = 'Kiyimlar',
    subcategory = case when category = 'Ayollar' then 'Ayollar kiyimi' else 'Erkaklar kiyimi' end
where category in ('Erkaklar', 'Ayollar');

update public.products
set subcategory = 'Krossovkalar'
where category = 'Poyabzal' and coalesce(subcategory, '') = '';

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

-- Guest orders are written only by the server-side order Edge Function.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default (
    'SL-' ||
    to_char(clock_timestamp() at time zone 'Asia/Tashkent', 'YYMMDD') ||
    '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
  ),
  idempotency_key uuid not null unique,
  customer_name text not null check (char_length(customer_name) between 2 and 100),
  phone text not null check (phone ~ '^\+[1-9][0-9]{6,14}$'),
  address text not null check (char_length(address) between 5 and 500),
  latitude double precision,
  longitude double precision,
  note text not null default '' check (char_length(note) <= 1000),
  total bigint not null default 0 check (total >= 0),
  status text not null default 'NEW'
    check (status in ('NEW', 'CONFIRMED', 'DELIVERING', 'COMPLETED', 'CANCELLED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  notification_sent_at timestamptz,
  constraint orders_location_coordinates_check check (
    (latitude is null and longitude is null) or
    (latitude between -90 and 90 and longitude between -180 and 180)
  )
);

alter table public.orders drop constraint if exists orders_phone_check;
alter table public.orders drop constraint if exists orders_phone_e164_check;
alter table public.orders add constraint orders_phone_e164_check
  check (phone ~ '^\+[1-9][0-9]{6,14}$');

alter table public.orders add column if not exists latitude double precision;
alter table public.orders add column if not exists longitude double precision;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'orders_location_coordinates_check'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_location_coordinates_check check (
        (latitude is null and longitude is null) or
        (latitude between -90 and 90 and longitude between -180 and 180)
      );
  end if;
end;
$$;

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null check (char_length(product_name) between 1 and 120),
  quantity integer not null check (quantity between 1 and 99),
  size text not null check (char_length(size) between 1 and 24),
  unit_price bigint not null check (unit_price > 0),
  product_image_url text,
  line_total bigint generated always as (quantity * unit_price) stored
);

alter table public.order_items add column if not exists product_image_url text;

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists order_items_order_id_idx on public.order_items (order_id);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
revoke all on public.orders, public.order_items from anon, authenticated;
grant select on public.orders, public.order_items to authenticated;
grant update (status) on public.orders to authenticated;
grant all on public.orders, public.order_items to service_role;

drop policy if exists "Admins can read orders" on public.orders;
create policy "Admins can read orders"
  on public.orders for select
  to authenticated
  using (public.is_sharkloom_admin());

drop policy if exists "Admins can update order status" on public.orders;
create policy "Admins can update order status"
  on public.orders for update
  to authenticated
  using (public.is_sharkloom_admin())
  with check (public.is_sharkloom_admin());

drop policy if exists "Admins can read order items" on public.order_items;
create policy "Admins can read order items"
  on public.order_items for select
  to authenticated
  using (public.is_sharkloom_admin());

create or replace function public.set_order_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_order_updated_at on public.orders;
create trigger set_order_updated_at
  before update on public.orders
  for each row
  execute function public.set_order_updated_at();

drop function if exists public.create_guest_order(uuid, text, text, text, text, jsonb);

create or replace function public.create_guest_order(
  p_request_id uuid,
  p_customer_name text,
  p_phone text,
  p_address text,
  p_latitude double precision,
  p_longitude double precision,
  p_note text,
  p_items jsonb
)
returns table (order_id uuid, order_number text, created_at timestamptz, created boolean)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  saved_order public.orders%rowtype;
  item record;
begin
  if p_request_id is null
    or char_length(trim(coalesce(p_customer_name, ''))) not between 2 and 100
    or p_phone is null
    or p_phone !~ '^\+[1-9][0-9]{6,14}$'
    or char_length(trim(coalesce(p_address, ''))) not between 5 and 500
    or ((p_latitude is null) <> (p_longitude is null))
    or (p_latitude is not null and p_latitude not between -90 and 90)
    or (p_longitude is not null and p_longitude not between -180 and 180)
    or char_length(coalesce(p_note, '')) > 1000
    or p_items is null
    or jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'Invalid guest order';
  end if;

  begin
    insert into public.orders (
      idempotency_key, customer_name, phone, address, latitude, longitude, note
    ) values (
      p_request_id, trim(p_customer_name), p_phone, trim(p_address),
      p_latitude, p_longitude, coalesce(trim(p_note), '')
    )
    returning * into saved_order;
  exception when unique_violation then
    select * into saved_order
    from public.orders
    where public.orders.idempotency_key = p_request_id;
    if not found then
      raise;
    end if;
    return query select saved_order.id, saved_order.order_number, saved_order.created_at, false;
    return;
  end;

  for item in
    select *
    from jsonb_to_recordset(p_items) as order_item(
      product_id uuid,
      product_name text,
      quantity integer,
      size text,
      unit_price bigint,
      product_image_url text
    )
  loop
    if item.product_id is null
      or char_length(trim(coalesce(item.product_name, ''))) not between 1 and 120
      or item.quantity not between 1 and 99
      or char_length(trim(coalesce(item.size, ''))) not between 1 and 24
      or item.unit_price is null
      or item.unit_price <= 0 then
      raise exception 'Invalid guest order item';
    end if;

    insert into public.order_items (
      order_id, product_id, product_name, quantity, size, unit_price, product_image_url
    ) values (
      saved_order.id, item.product_id, trim(item.product_name), item.quantity,
      trim(item.size), item.unit_price, item.product_image_url
    );
  end loop;

  update public.orders
  set total = (
    select coalesce(sum(order_items.line_total), 0)
    from public.order_items
    where public.order_items.order_id = saved_order.id
  )
  where id = saved_order.id
  returning * into saved_order;

  return query select saved_order.id, saved_order.order_number, saved_order.created_at, true;
end;
$$;

revoke all on function public.create_guest_order(uuid, text, text, text, double precision, double precision, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.create_guest_order(uuid, text, text, text, double precision, double precision, text, jsonb)
  to service_role;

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

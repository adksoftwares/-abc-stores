-- ABC STORES initial schema
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text not null default '',
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price >= price),
  image_urls text[] not null default '{}',
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  product_id uuid references public.products(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade,
  discount_percent numeric(5,2) check (discount_percent between 0 and 100),
  fixed_price numeric(12,2) check (fixed_price is null or fixed_price >= 0),
  free_delivery boolean not null default false,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint promotion_target_check check (product_id is not null or category_id is not null or (product_id is null and category_id is null))
);

create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'ABC STORES',
  whatsapp_number text not null default '94757561740',
  delivery_fee numeric(12,2) not null default 350 check (delivery_fee >= 0),
  free_delivery_enabled boolean not null default false,
  currency_code text not null default 'LKR',
  updated_at timestamptz not null default now()
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  subscription jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.promotions enable row level security;
alter table public.store_settings enable row level security;
alter table public.push_subscriptions enable row level security;

create policy "admins can read admin list" on public.admin_users
for select to authenticated using (user_id = (select auth.uid()));

create policy "public can read active categories" on public.categories
for select to anon, authenticated using (active = true);
create policy "admins manage categories" on public.categories
for all to authenticated using (exists(select 1 from public.admin_users a where a.user_id = (select auth.uid())))
with check (exists(select 1 from public.admin_users a where a.user_id = (select auth.uid())));

create policy "public can read active products" on public.products
for select to anon, authenticated using (is_active = true);
create policy "admins manage products" on public.products
for all to authenticated using (exists(select 1 from public.admin_users a where a.user_id = (select auth.uid())))
with check (exists(select 1 from public.admin_users a where a.user_id = (select auth.uid())));

create policy "public can read current promotions" on public.promotions
for select to anon, authenticated using (is_active = true and starts_at <= now() and (ends_at is null or ends_at > now()));
create policy "admins manage promotions" on public.promotions
for all to authenticated using (exists(select 1 from public.admin_users a where a.user_id = (select auth.uid())))
with check (exists(select 1 from public.admin_users a where a.user_id = (select auth.uid())));

create policy "public can read store settings" on public.store_settings
for select to anon, authenticated using (true);
create policy "admins manage store settings" on public.store_settings
for all to authenticated using (exists(select 1 from public.admin_users a where a.user_id = (select auth.uid())))
with check (exists(select 1 from public.admin_users a where a.user_id = (select auth.uid())));

create policy "admins read push subscriptions" on public.push_subscriptions
for select to authenticated using (exists(select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "public can register push subscription" on public.push_subscriptions
for insert to anon, authenticated with check (true);
create policy "admins delete push subscriptions" on public.push_subscriptions
for delete to authenticated using (exists(select 1 from public.admin_users a where a.user_id = (select auth.uid())));

grant select on public.categories, public.products, public.promotions, public.store_settings to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.promotions, public.store_settings to authenticated;
grant select, delete on public.push_subscriptions to authenticated;
grant insert on public.push_subscriptions to anon, authenticated;
grant select on public.admin_users to authenticated;

insert into public.store_settings (id, store_name, whatsapp_number, delivery_fee)
values (1, 'ABC STORES', '94757561740', 350)
on conflict (id) do nothing;

insert into public.categories (name, slug, sort_order) values
('Rings','rings',1),('Earrings','earrings',2),('Bracelets','bracelets',3),('Cosmetics','cosmetics',4)
on conflict (slug) do nothing;

-- After creating the first admin user in Supabase Auth, run:
-- insert into public.admin_users (user_id) values ('AUTH_USER_UUID');


-- قاعدة بيانات طلباتي: نفّذ هذا الملف في Supabase SQL Editor
create extension if not exists pgcrypto;

create table if not exists public.store_settings (
  id boolean primary key default true check (id = true),
  store_name text not null default 'طلباتي',
  description text not null default 'تصفح منتجاتنا واختر ما يناسبك',
  logo_url text,
  cover_url text,
  contact_phone text not null default '',
  contact_address text not null default '',
  contact_email text not null default '',
  theme text not null default 'green' check (theme in ('green','blue','brown','gold','pink')),
  currency text not null default 'ل.س',
  updated_at timestamptz not null default now()
);

alter table public.store_settings
  drop constraint if exists store_settings_theme_check,
  alter column theme set default 'green',
  add constraint store_settings_theme_check check (theme in ('green','blue','brown','gold','pink'));

insert into public.store_settings(id) values(true) on conflict(id) do nothing;

alter table public.store_settings
  add column if not exists contact_phone text not null default '',
  add column if not exists contact_address text not null default '',
  add column if not exists contact_email text not null default '';

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  image_url text,
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.categories
  add column if not exists image_url text;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  description text default '',
  image_url text,
  media jsonb not null default '[]'::jsonb,
  price numeric(12,2) not null default 0 check(price >= 0),
  offer_price numeric(12,2) check(offer_price is null or offer_price >= 0),
  is_offer boolean not null default false,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products
  add column if not exists media jsonb not null default '[]'::jsonb;

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null unique,
  password_hash text,
  region text,
  address_text text,
  latitude double precision,
  longitude double precision,
  favorite_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.customers
  add column if not exists password_hash text,
  add column if not exists region text,
  add column if not exists favorite_ids jsonb not null default '[]'::jsonb;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  address_text text,
  latitude double precision,
  longitude double precision,
  status text not null default 'new' check(status in ('new','accepted','preparing','ready','delivered','cancelled')),
  total numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(12,2) not null,
  quantity int not null check(quantity > 0),
  image_url text
);

create table if not exists public.offer_campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text default '',
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.offer_campaign_customers (
  campaign_id uuid references public.offer_campaigns(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete cascade,
  primary key(campaign_id, customer_id)
);

-- صلاحيات القراءة العامة للمنيو والإعدادات؛ الكتابة الإدارية تتطلب تسجيل دخول.
alter table public.store_settings enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.offer_campaigns enable row level security;
alter table public.offer_campaign_customers enable row level security;

drop policy if exists "public read store settings" on public.store_settings;
create policy "public read store settings" on public.store_settings for select using (true);
drop policy if exists "public read active categories" on public.categories;
create policy "public read active categories" on public.categories for select using (active = true);
drop policy if exists "public read active products" on public.products;
create policy "public read active products" on public.products for select using (active = true);
drop policy if exists "admin manage settings" on public.store_settings;
create policy "admin manage settings" on public.store_settings for all to authenticated using (true) with check (true);
drop policy if exists "admin manage categories" on public.categories;
create policy "admin manage categories" on public.categories for all to authenticated using (true) with check (true);
drop policy if exists "admin manage products" on public.products;
create policy "admin manage products" on public.products for all to authenticated using (true) with check (true);
drop policy if exists "admin read customers" on public.customers;
create policy "admin read customers" on public.customers for select to authenticated using (true);
drop policy if exists "admin read orders" on public.orders;
create policy "admin read orders" on public.orders for select to authenticated using (true);
drop policy if exists "admin read order items" on public.order_items;
create policy "admin read order items" on public.order_items for select to authenticated using (true);
drop policy if exists "admin manage campaigns" on public.offer_campaigns;
create policy "admin manage campaigns" on public.offer_campaigns for all to authenticated using (true) with check (true);
drop policy if exists "admin manage campaign customers" on public.offer_campaign_customers;
create policy "admin manage campaign customers" on public.offer_campaign_customers for all to authenticated using (true) with check (true);

-- الطلبات العامة تنشأ عبر Edge Function آمنة فقط، لا تفتح insert مباشرة للزوار.
-- أنشئ Storage bucket باسم menu-images واجعله عاماً لصور المنتجات والشعار والغلاف.

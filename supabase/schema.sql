-- MINDORA initial Supabase schema
-- Apply this file in Supabase SQL Editor. Do not expose service-role keys in the browser.

create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique,
  category text not null,
  description text not null default '',
  price numeric(12,2) not null default 0 check (price >= 0),
  currency text not null default 'NGN' check (currency in ('NGN','USD')),
  cover text,
  file_path text,
  published boolean not null default false,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text not null default 'website',
  status text not null default 'active' check (status in ('active','unsubscribed')),
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  reference text not null unique,
  amount numeric(12,2) not null check (amount >= 0),
  currency text not null check (currency in ('NGN','USD')),
  status text not null default 'pending' check (status in ('pending','paid','failed','refunded')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  unit_price numeric(12,2) not null check (unit_price >= 0)
);

create table if not exists public.download_grants (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.order_items(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  email text not null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.download_grants enable row level security;

drop policy if exists "Published products are publicly readable" on public.products;
create policy "Published products are publicly readable"
on public.products for select to anon, authenticated using (published = true);

drop policy if exists "Visitors can subscribe to newsletter" on public.newsletter_subscribers;
create policy "Visitors can subscribe to newsletter"
on public.newsletter_subscribers for insert to anon, authenticated
with check (length(email) <= 320 and position('@' in email) > 1 and status = 'active');

-- No public policies are created for orders, order items, or download grants.
-- Payment verification and private download delivery must run server-side
-- using Supabase Edge Functions and secrets, never a browser-supplied status.

-- MINDORA production schema. Review and run once in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.products (
 id uuid primary key default gen_random_uuid(), title text not null, category text not null,
 description text not null default '', price numeric(12,2) not null check(price>=0), currency text not null default 'NGN' check(currency in ('NGN','USD')),
 price_usd numeric(12,2) check(price_usd is null or price_usd>=0), cover_url text, file_path text,
 featured boolean not null default false, published boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.products add column if not exists price_usd numeric(12,2);
alter table public.products add column if not exists cover text;
alter table public.products add column if not exists cover_url text;
alter table public.products add column if not exists file_path text;
alter table public.products add column if not exists featured boolean not null default false;
alter table public.products add column if not exists published boolean not null default false;
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(), reference text not null unique,
 product_id uuid references public.products(id), email text not null, status text not null default 'pending' check(status in ('pending','paid','failed','refunded')),
 currency text not null check(currency in ('NGN','USD')), amount numeric(12,2) not null default 0, amount_minor bigint not null check(amount_minor>0),
 paystack_transaction_id text, paid_at timestamptz, created_at timestamptz not null default now()
);
alter table public.orders add column if not exists product_id uuid references public.products(id);
alter table public.orders add column if not exists amount numeric(12,2) not null default 0;
alter table public.orders add column if not exists amount_minor bigint;
alter table public.orders add column if not exists paid_at timestamptz;
alter table public.orders add column if not exists paystack_transaction_id text;

create table if not exists public.newsletter_subscribers (
 id uuid primary key default gen_random_uuid(), email text not null unique,
 source text default 'website', subscribed_at timestamptz not null default now()
);
create table if not exists public.admin_users (
 user_id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz not null default now()
);
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.admin_users enable row level security;
drop policy if exists "Published products are visible" on public.products;
create policy "Published products are visible" on public.products for select to anon,authenticated using (published=true);
drop policy if exists "Admins can view their own admin record" on public.admin_users;
create policy "Admins can view their own admin record" on public.admin_users for select to authenticated using (user_id=(select auth.uid()));
grant select on public.admin_users to authenticated;

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products for all to authenticated
using (exists(select 1 from public.admin_users a where a.user_id=(select auth.uid())))
with check (exists(select 1 from public.admin_users a where a.user_id=(select auth.uid())));
drop policy if exists "Newsletter signup" on public.newsletter_subscribers;
create policy "Newsletter signup" on public.newsletter_subscribers for insert to anon,authenticated with check (length(email)<=320 and position('@' in email)>1);
drop policy if exists "Admins read newsletter" on public.newsletter_subscribers;
create policy "Admins read newsletter" on public.newsletter_subscribers for select to authenticated using (exists(select 1 from public.admin_users a where a.user_id=(select auth.uid())));
drop policy if exists "Users read own orders" on public.orders;
-- Orders are intentionally not exposed to browser clients. Server functions use the service role.
revoke all on public.orders from anon, authenticated;
revoke all on public.admin_users from anon, authenticated;
grant select on public.products to anon,authenticated;
grant insert on public.newsletter_subscribers to anon,authenticated;
grant select,insert,update,delete on public.products to authenticated;
grant select on public.newsletter_subscribers to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('product-files','product-files',false,52428800,array['application/pdf','application/epub+zip','application/zip','audio/mpeg','audio/mp4'])
on conflict(id) do update set public=false;
-- Admin bootstrap: after creating your admin account, replace the email below and run this statement.
-- insert into public.admin_users(user_id) select id from auth.users where email='YOUR_ADMIN_EMAIL';

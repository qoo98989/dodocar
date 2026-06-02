-- dodocar 訂單資料表
-- 在 Supabase SQL Editor 執行一次即可

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  dispatcher_id uuid not null references auth.users(id) on delete cascade,
  driver_id uuid references auth.users(id) on delete set null,

  service_type text not null check (service_type in ('passenger', 'parcel')),

  pickup_address text not null,
  pickup_lat double precision not null,
  pickup_lng double precision not null,
  pickup_place_id text,

  dropoff_address text not null,
  dropoff_lat double precision not null,
  dropoff_lng double precision not null,
  dropoff_place_id text,

  distance_meters integer,
  duration_seconds integer,
  estimated_fare integer,

  note text,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'in_progress', 'completed', 'cancelled')),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_dispatcher_idx on public.orders (dispatcher_id);
create index if not exists orders_driver_idx on public.orders (driver_id);

-- 啟用 RLS
alter table public.orders enable row level security;

-- 派單者可以看自己的訂單
drop policy if exists "dispatcher_select_own" on public.orders;
create policy "dispatcher_select_own" on public.orders
  for select using (auth.uid() = dispatcher_id);

-- 派單者可以建立訂單（只能設自己為 dispatcher）
drop policy if exists "dispatcher_insert" on public.orders;
create policy "dispatcher_insert" on public.orders
  for insert with check (auth.uid() = dispatcher_id);

-- 派單者可以更新/取消自己的訂單
drop policy if exists "dispatcher_update_own" on public.orders;
create policy "dispatcher_update_own" on public.orders
  for update using (auth.uid() = dispatcher_id);

-- 司機可以看所有 pending 訂單，或自己接的訂單
drop policy if exists "driver_select_available_or_own" on public.orders;
create policy "driver_select_available_or_own" on public.orders
  for select using (
    status = 'pending'
    or auth.uid() = driver_id
  );

-- 司機可以接單（更新 driver_id 與 status）
drop policy if exists "driver_accept" on public.orders;
create policy "driver_accept" on public.orders
  for update using (
    -- 接 pending 訂單
    (status = 'pending' and driver_id is null)
    -- 或更新自己接的訂單
    or auth.uid() = driver_id
  );

-- updated_at 自動更新
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at
  before update on public.orders
  for each row execute function public.handle_updated_at();

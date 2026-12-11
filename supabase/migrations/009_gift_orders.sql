-- Goodson: Christmas / festive gift deliveries (goodson.in/christmas).
-- Run once in Supabase > SQL Editor > New query > paste > Run.

create table if not exists public.gift_orders (
  id uuid primary key default gen_random_uuid(),
  razorpay_order_id text unique not null,
  razorpay_payment_id text,
  status text not null default 'created' check (status in ('created', 'paid', 'failed', 'delivered', 'cancelled')),
  occasion text not null default 'christmas',
  amount integer not null,            -- smallest unit (cents)
  currency text not null,

  -- The person booking (usually abroad)
  sender_name text not null,
  sender_email text not null,
  sender_phone text not null,

  -- The parents receiving the gift
  recipient_names text not null,
  recipient_phone text not null,
  address text not null,
  pincode text not null,
  city text,

  delivery_date date not null,
  delivery_slot text not null check (delivery_slot in ('morning', 'evening')),
  gift_choice text not null check (gift_choice in ('cake_egg', 'cake_eggless', 'gift_pack')),
  card_message text not null,
  photo_path text,                    -- file in the private "gift-photos" storage bucket
  notes text,

  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists gift_orders_delivery_idx on public.gift_orders (delivery_date, status);

alter table public.gift_orders enable row level security;

-- Only admins can read orders. The website writes them with the server-only service key.
drop policy if exists "Admins can view gift orders" on public.gift_orders;
create policy "Admins can view gift orders"
  on public.gift_orders for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_admin = true
    )
  );

drop policy if exists "Admins can update gift orders" on public.gift_orders;
create policy "Admins can update gift orders"
  on public.gift_orders for update
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_admin = true
    )
  );

-- Private bucket for the photos printed on the cards. Not public: the admin
-- page shows them through short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gift-photos', 'gift-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

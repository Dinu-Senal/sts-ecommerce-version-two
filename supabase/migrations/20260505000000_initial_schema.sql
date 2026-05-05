-- ============================================================
-- products
-- ============================================================
create table products (
  id               uuid primary key default gen_random_uuid(),
  name             text        not null,
  description      text,
  price_cents      integer     not null check (price_cents >= 0),
  image_url        text,
  stock_quantity   integer     not null default 0 check (stock_quantity >= 0),
  active           boolean     not null default true,
  created_at       timestamptz not null default now()
);

alter table products enable row level security;

-- Public can read active products; no client writes ever.
create policy "Public read active products"
  on products for select
  using (active = true);

-- ============================================================
-- orders
-- ============================================================
create type order_status as enum ('pending', 'paid', 'refunded', 'failed');

create table orders (
  id                uuid         primary key default gen_random_uuid(),
  stripe_session_id text         not null unique,
  status            order_status not null default 'pending',
  total_cents       integer      not null check (total_cents >= 0),
  customer_email    text,
  created_at        timestamptz  not null default now()
);

alter table orders enable row level security;

-- No public access to orders; admin API uses service-role key.

-- ============================================================
-- order_items
-- ============================================================
create table order_items (
  id                    uuid    primary key default gen_random_uuid(),
  order_id              uuid    not null references orders (id) on delete cascade,
  product_id            uuid    not null references products (id) on delete restrict,
  quantity              integer not null check (quantity > 0),
  price_cents_at_purchase integer not null check (price_cents_at_purchase >= 0)
);

alter table order_items enable row level security;

-- No public access; admin API uses service-role key.

-- ============================================================
-- RPC: decrement_stock_atomic
-- Called by the webhook handler inside a transaction.
-- Locks the product row, checks stock, decrements if sufficient.
-- Returns false if stock was insufficient (caller should refund).
-- ============================================================
create or replace function decrement_stock_atomic(
  p_product_id uuid,
  p_quantity   integer
) returns boolean
language plpgsql
security definer
as $$
declare
  v_stock integer;
begin
  select stock_quantity
    into v_stock
    from products
   where id = p_product_id
     for update;

  if v_stock < p_quantity then
    return false;
  end if;

  update products
     set stock_quantity = stock_quantity - p_quantity
   where id = p_product_id;

  return true;
end;
$$;

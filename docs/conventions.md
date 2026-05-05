# Conventions

## Directory Structure

```
app/
  (public)/
    page.tsx                   # catalog (home)
    products/[id]/page.tsx     # product detail
    cart/page.tsx
    checkout/
      success/page.tsx
      cancel/page.tsx
  (admin)/
    admin/
      layout.tsx               # auth gate
      page.tsx                 # orders list
      products/page.tsx        # manage products and stock
      login/page.tsx
  api/
    checkout/route.ts
    webhooks/stripe/route.ts
    admin/
      products/route.ts
      orders/[id]/route.ts
components/
  ui/                          # primitives (button, input, etc.)
  catalog/
  cart/
  admin/
lib/
  supabase/
    server.ts                  # service-role client, server-only
    client.ts                  # anon client for browser
  stripe/
    client.ts
  cart/
    store.ts                   # Zustand
  validation/                  # Zod schemas
  money.ts                     # cent <-> display helpers
supabase/
  migrations/                  # versioned SQL migrations
  seed.sql                     # dev seed data
__tests__/
  fixtures/
    stripe/                    # captured webhook payloads
```

## Database Conventions

- Primary keys: `id uuid primary key default gen_random_uuid()`
- Timestamps: `created_at timestamptz default now()`. Add `updated_at` with a trigger only where needed.
- Soft delete only via `active boolean default true` on `products`. Orders are immutable history — no deletion, ever.
- Money columns: integer cents with a `_cents` suffix (`price_cents`, `total_cents`). Never floats, never `numeric` for money.
- Snake_case for tables and columns.
- Every table has Row Level Security enabled. Public reads on `products` only.

## Schema (Initial)

- `products`: id, name, description, price_cents, image_url, stock_quantity, active, created_at
- `orders`: id, stripe_session_id (UNIQUE), status (pending | paid | refunded | failed), total_cents, customer_email, created_at
- `order_items`: id, order_id, product_id, quantity, price_cents_at_purchase

## API Conventions

- Route handlers in `app/api/*/route.ts`.
- Validate every request body with Zod **before** any other logic.
- Return JSON `{ error: string }` with the appropriate status on failure (400, 401, 404, 500).
- Never leak Supabase or Stripe error objects to the client. Log full detail server-side; return a generic message.
- Webhook routes verify the Stripe signature **before** parsing the body. Reject invalid signatures with 400.

## Pagination

Cursor-based on `created_at` (descending) for the admin orders list. Default page size 25, max 100. Cursor is the ISO timestamp of the last row on the previous page.

## Error Handling

- Server errors: log full detail (without secrets), return generic message.
- Webhook handler: return 200 only on success. Return 500 on transient errors so Stripe retries — but only after the idempotency check has already short-circuited duplicates.
- Client: surface user-actionable errors (out of stock, payment declined). Hide internal details.

## Money Handling

All money is integer cents end to end. Convert at the UI boundary only:

```ts
formatCents(2599) // "$25.99"
parseCents("$25.99") // 2599
```

Helpers live in `lib/money.ts`. Importing this module is the only sanctioned way to format prices.

## Server vs Client Components

- Default to Server Components.
- Use `'use client'` only when interactivity demands it: cart, forms, anything with `useState` or event handlers.
- Never pass the service-role Supabase client to a Client Component. The TypeScript types for the two clients are deliberately distinct to make this hard to do by accident.

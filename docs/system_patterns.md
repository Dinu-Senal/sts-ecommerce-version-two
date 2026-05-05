# System Patterns

## Architecture

Three-tier: Next.js (UI + API routes) → Supabase (Postgres + Auth) → Stripe (payments).

Customer flow: browse catalog → add to cart (client-only state) → submit cart to `/api/checkout` → redirected to Stripe-hosted checkout → Stripe webhook updates order and stock → customer sees confirmation.

## Component Map

- `app/(public)/` — catalog, product detail, cart, checkout success/cancel
- `app/(admin)/admin/` — owner dashboard: products, stock, orders
- `app/api/checkout/route.ts` — creates Stripe Checkout sessions
- `app/api/webhooks/stripe/route.ts` — receives Stripe events; **source of truth for order state**
- `lib/supabase/{server,client}.ts` — Supabase client factories (server uses service role, client uses anon)
- `lib/stripe/client.ts` — Stripe SDK wrapper
- `lib/cart/store.ts` — Zustand store, persisted to `localStorage`

## Key Patterns

### Catalog rendering
Server Components fetch from Supabase using the anon key. RLS allows `SELECT` on `products` where `active = true`. Product detail pages use `generateStaticParams` for SSG where possible.

### Cart state
Client-only Zustand store, persisted to `localStorage`. No server-side cart table. Cart is ephemeral until checkout. Cart items are validated against the database at checkout time — never trust the client's price or stock.

### Checkout flow
1. Client posts cart contents to `POST /api/checkout`.
2. Server fetches each product fresh from Supabase, validates `active`, `stock_quantity >= requested`, and uses the **database price** (not the client's).
3. Server inserts an `orders` row with `status = 'pending'`.
4. Server creates a Stripe Checkout Session with `metadata.order_id` and `line_items` built from the validated products.
5. Server stores `stripe_session_id` on the order row.
6. Client redirects to the Stripe-hosted page.
7. Stripe redirects back to `/checkout/success?session_id=...` — display only, no state mutation.
8. Stripe sends `checkout.session.completed` webhook → handler marks order paid and decrements stock atomically.

### Inventory decrement (critical)
Inside a Postgres transaction (call a Supabase RPC for atomicity):
1. `SELECT stock_quantity FROM products WHERE id = $1 FOR UPDATE`
2. If `stock_quantity < requested`, abort and trigger refund via Stripe API.
3. `UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2`
This serializes concurrent buyers of the last unit. Even though we validate stock at checkout creation, race conditions can still oversell — the webhook is the only place that mutates stock.

### Webhook idempotency
- `orders.stripe_session_id` has a UNIQUE constraint.
- Webhook handler verifies the Stripe signature first, then upserts on `stripe_session_id`. Duplicate deliveries are no-ops.
- Returns 200 only after successful processing. Returns 500 on transient errors so Stripe retries.

### Admin auth
Owner logs in with Supabase Auth (email + password). Middleware in `app/(admin)/admin/layout.tsx` checks the session and redirects to `/admin/login` if absent. API routes under `/api/admin/*` re-verify the session — middleware alone is not sufficient.

## Why These Decisions

- **Hosted Stripe Checkout**: keeps us out of PCI-DSS scope. No card data ever touches our servers or logs.
- **No server-side cart**: simpler, no orphaned-cart cleanup, no DB writes for browsing. Acceptable because abandoned-cart recovery is out of scope.
- **Webhook as source of truth**: the client redirect is unreliable (closed tab, lost connection, ad blockers). Webhooks are guaranteed by Stripe with retries.
- **Database prices at checkout**: prevents a malicious client from posting a manipulated price.
- **`FOR UPDATE` row lock**: the simplest correct concurrency primitive. Postgres handles it; we don't have to think about it after writing the RPC.

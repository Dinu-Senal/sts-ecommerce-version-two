# Technical Context

## Versions

- Node.js 20 LTS
- Next.js 14+ (App Router)
- TypeScript 5.x, strict mode
- React 18+

## Services

- **Supabase**: Postgres, Auth (admin login), Storage (product images).
- **Stripe**: Checkout (hosted), Webhooks. Test mode for dev, live mode for production.
- **Vercel**: deployment target. Webhook endpoint must be a Node runtime route (not Edge) to access the raw request body.

## Environment Variables

Server-only (never `NEXT_PUBLIC_`):
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `SUPABASE_SERVICE_ROLE_KEY`

Client-safe:
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SITE_URL` — used for Stripe `success_url` and `cancel_url`

A `.env.example` file at the repo root documents all required vars. `.env.local` is gitignored.

## Key Dependencies

- `@supabase/ssr`, `@supabase/supabase-js` — server and client factories
- `stripe` — official Node SDK
- `zustand` — cart state (with `persist` middleware for `localStorage`)
- `zod` — runtime validation of all API inputs and webhook payloads
- `tailwindcss` — styling
- `lucide-react` — icons

## Local Development

1. `npm install`
2. Copy `.env.example` to `.env.local`, fill in keys.
3. `supabase start` — local Postgres in Docker.
4. `supabase db reset` — runs migrations and seed.
5. `stripe listen --forward-to localhost:3000/api/webhooks/stripe` — forwards webhooks to local dev. Copy the printed `whsec_...` into `.env.local` as `STRIPE_WEBHOOK_SECRET`.
6. `npm run dev`

## Constraints

- **Single tenant**: one store, one owner. No multi-tenant abstractions, no organizations table.
- **Pickup only**: no shipping addresses, no delivery routing, no carrier integrations.
- **USD only**: no multi-currency support.
- **Webhook route uses Node runtime, not Edge**: Stripe signature verification needs the raw request body, which Edge runtime makes awkward.

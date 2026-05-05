# STS — Convenience Store

Lean e-commerce site for a single convenience store: catalog, cart, Stripe checkout, in-store pickup.

## Stack

Next.js (App Router) · TypeScript · Supabase · Stripe Checkout · Tailwind · Vercel

## Documentation-First Workflow

This project uses Claude Code with a documentation-first workflow. **Read [`CLAUDE.md`](./CLAUDE.md) before making changes.**

Key docs:

- [`docs/system_patterns.md`](./docs/system_patterns.md) — architecture and data flow
- [`docs/tech_context.md`](./docs/tech_context.md) — stack, env vars, dev setup
- [`docs/conventions.md`](./docs/conventions.md) — directory structure, naming, schema
- [`docs/testing.md`](./docs/testing.md) — what to test and how
- [`docs/formatting.md`](./docs/formatting.md) — style rules

Two project-specific Claude Code agents live in `.claude/agents/`:

- `docs-guide` — read before starting work
- `docs-writer` — update docs when patterns change

## Local Setup

See `docs/tech_context.md` for full detail. The short version:

1. `npm install`
2. Copy `.env.example` to `.env.local`, fill in Stripe and Supabase keys
3. `supabase start && supabase db reset`
4. `stripe listen --forward-to localhost:3000/api/webhooks/stripe`
5. `npm run dev`

## Status

Project foundation only. The app itself has not been built yet — open Claude Code and start with the catalog and database schema.
# sts-ecommerce-version-two

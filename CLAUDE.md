# STS Convenience Store — Claude Code Project Instructions

## Project Context

Lean e-commerce site for a single convenience store. Three core features:

1. Product catalog
2. Shopping cart
3. Stripe-powered checkout

Customers pay online and pick up in store. The owner needs a small admin to manage products, view orders, and adjust stock. No delivery, no shipping addresses, no multi-tenancy.

## Stack

- Next.js (App Router) + TypeScript (strict)
- Supabase (Postgres + Auth)
- Stripe Checkout — hosted, not Elements
- Tailwind CSS
- Vercel deployment

## Documentation-First Workflow

**ALWAYS invoke the `docs-guide` agent before starting any work.** This ensures you understand the system architecture, technical context, and existing patterns.

## Project Documentation Structure

This project maintains comprehensive documentation in the `docs/` folder:

1. `docs/system_patterns.md` - System architecture, key technical decisions, design patterns, component relationships
2. `docs/tech_context.md` - Technologies used, development setup, technical constraints, dependencies
3. `docs/testing.md` - Test types and structure, fixtures and mocking guidance, how to run tests
4. `docs/formatting.md` - Language version, formatting rules and conventions, indentation and line length standards
5. `docs/conventions.md` - Standard app structure, naming conventions, pagination patterns, startup and signal registration

## Agent Workflow

1. **Before any task**: Invoke `docs-guide` agent to read relevant documentation
2. **When documentation needs updating**: Invoke `docs-writer` agent to update appropriate doc files
3. **Follow documented patterns**: All work must align with established conventions and architectural decisions

## Documentation Update Guidelines

- Add to existing docs when the update fits the file's context and purpose
- Keep module/system structure - organize by components, not chronologically
- Only add important changes - document architectural decisions, patterns, and technical constraints
- Keep docs concise and scannable - use bullet points and headers
- Document WHY decisions were made, not just what was done

## Non-Negotiable Architectural Rules

These are not suggestions. Violating them creates security or correctness bugs.

1. **Stripe Checkout (hosted), never Stripe Elements.** We stay out of PCI-DSS scope. No card forms in our app, ever.
2. **Webhooks are the source of truth for order state.** Never mark an order paid based on the client redirect to `/checkout/success`. Only the `checkout.session.completed` webhook handler updates order status and inventory.
3. **Webhook handlers must be idempotent.** Stripe retries. Use a unique constraint on `orders.stripe_session_id` so duplicate deliveries are no-ops.
4. **Inventory decrement must be transactional.** Use a Postgres transaction with `SELECT ... FOR UPDATE`. Concurrent buyers of the last unit must not both succeed.
5. **`SUPABASE_SERVICE_ROLE_KEY` only on the server.** Never ship it to the client. Use the anon key with Row Level Security for client reads.
6. **Admin routes require auth.** Anything under `/admin` or `/api/admin/*` checks the session before serving data or accepting writes.
7. **Money in integer cents.** Never floats. Convert to display strings only at the UI boundary.

# Testing

## Test Types

- **Unit** (Vitest): pure functions in `lib/`. Fast, no I/O.
- **Integration** (Vitest): route handlers against a test Supabase project or pgmock. Cover validation, error paths, happy paths.
- **End-to-end** (Playwright): catalog → cart → Stripe test-mode checkout → confirmation page.

## Critical Paths to Test

These are non-optional. Money correctness depends on them.

1. **Webhook decrements stock and marks order paid** on `checkout.session.completed`.
2. **Webhook idempotency**: replaying the same event does not double-decrement stock or duplicate the order.
3. **Concurrent checkout race**: two simultaneous webhook handlers for the last unit — exactly one succeeds, the other triggers a refund path.
4. **Stock validation at checkout**: cannot create a Stripe Session for an inactive or out-of-stock product.
5. **Price tampering**: client-supplied price is ignored; the database price is used.
6. **Admin auth**: unauthenticated requests to `/admin/*` and `/api/admin/*` are rejected.
7. **Invalid webhook signature**: rejected with 400, no DB writes.

## Mocking

- **Stripe**: use `stripe-mock` for unit tests. For integration tests of the webhook handler, generate signed payloads using `stripe.webhooks.generateTestHeaderString()`.
- **Supabase**: in unit tests, mock the client factory. In integration tests, use a dedicated test database with `supabase db reset` between runs.
- **Time**: use `vi.useFakeTimers()` for any logic that touches `new Date()`.

## Stripe Webhook Fixtures

Use the Stripe CLI to capture real event shapes:

```
stripe trigger checkout.session.completed
```

Save the resulting JSON to `__tests__/fixtures/stripe/` and load in tests. Do not hand-author webhook payloads — Stripe's shape is large and shifts between API versions.

## Running Tests

- `npm test` — unit + integration
- `npm run test:e2e` — Playwright (requires `npm run dev` running and `stripe listen` forwarding)
- `npm run test:webhook` — replay captured webhook fixtures against the local handler

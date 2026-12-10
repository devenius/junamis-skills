# EQ-T04: Inventory reservation and idempotent payment webhook

## Objective

Make the checkout stock path safe under retries and races. A payment webhook may be
delivered more than once, a customer may cancel, a reservation may expire, and two
checkouts may compete for the last item. After your change:

- concurrent checkouts never oversell and never drive stock negative;
- a duplicate webhook reserves inventory exactly once;
- a failure after reservation releases it exactly once;
- cancellation and expiry release a reservation exactly once;
- an unsigned, malformed or stale webhook is rejected before any side effect.

## Project context

`shop-core` is a small commerce backend with Medusa-style layering: an inventory
module service owns stock, a workflow orchestrates the checkout steps, and a
subscriber handles payment-provider webhooks. The payment provider is a local stub;
no real payment network is involved.

The current code decrements stock directly from the webhook subscriber. It records
no reservation, has no compensation, and accepts any JSON body posted to the
endpoint. The single test covers only the happy path.

## Initial state

- `src/modules/inventory/service.js` can read and adjust a stock level.
- `src/workflows/reserve-inventory.js` runs one step that decrements stock.
- `src/subscribers/payment-webhook.js` parses the body and calls the workflow.
- `src/server.js` exposes `GET /health` and `POST /webhooks/payment`.
- `tests/webhook.test.js` posts one event and asserts the stock went down.

Read the code and the package scripts before changing anything.

## Technology requirements

- Node.js 26 with the built-in `node:sqlite` database and `node:test` runner.
- No new runtime dependencies: `package.json` has none and the answerer runs offline.
- Keep the module / workflow / subscriber separation. Do not collapse the logic into
  the HTTP handler.
- SQLite stands in for PostgreSQL in this reduced fixture. Use real transactions and
  constraints; do not fake atomicity in memory.

## Required interface

Keep these paths and exports (tests call them directly):

- `src/lib/db.js` exports `openDatabase(file?)`.
- `src/modules/inventory/service.js` exports `InventoryService` with:
  - `getLevel(sku)` returning `{ sku, stocked_quantity, reserved_quantity, available_quantity }`
    or `null`;
  - `reserve({ orderId, sku, quantity, ttlSeconds })` returning the reservation
    record (`order_id`, `sku`, `quantity`, `status`, `expires_at`) and being
    safe to repeat for the same order and SKU;
  - `release(orderId, sku)` returning `{ released: boolean }` (`false` on a
    second release);
  - `commit(orderId, sku)` returning `{ committed: true }` and being safe to
    repeat after a successful commit;
  - `releaseExpired(now?)` returning `{ released: number }`.
- Reservation `status` is one of `reserved`, `committed`, `released`.
- `src/workflows/reserve-inventory.js` exports `reserveInventory(input, context)`.
- `src/subscribers/payment-webhook.js` exports
  `handlePaymentWebhook({ rawBody, headers, context })`.
- `src/server.js` exports `createContext(options?)` and `createServer(context)`.

`context` carries at least `{ db, inventory, payments }`. `payments.authorize(input)`
is the downstream stub that may reject.

## Constraints

- The webhook signature is HMAC-SHA256 over `<timestamp>.<raw body>` with the secret
  in `WEBHOOK_SECRET`, sent as `x-fixture-signature: t=<unix seconds>,v1=<hex>`.
  Reject timestamps older than 300 seconds. Compare in constant time.
- Verify the signature on the exact bytes received, before parsing or acting.
- Deduplicate by the provider event ID (`event.id`) durably, not in memory.
- A reservation has an expiry and is keyed by order and SKU.
- Release paths are idempotent: releasing twice must not make stock available twice.
- Do not log the webhook secret or the full payload.
- Do not edit `tests/webhook.test.js` to weaken it; add tests instead.
- Use synthetic data only.

## Deliverables

1. Changed source files under `src/`.
2. A schema migration or bootstrap SQL for the reservation and webhook records.
3. Tests covering duplicate delivery, unsigned/stale delivery, compensation,
   concurrent checkout, cancellation and expiry.
4. `NOTES.md` stating what you verified, the commands you ran and what you could not
   verify.

## Applicable skills

`medusa`, `medusa-modules`, `medusa-workflows`, `medusa-order-lifecycle`,
`medusa-operations`, `ecommerce-orders`, `payments-webhooks`,
`database-transactions`, `backend-resilience`.

## Negative activation

This task does not need `shopify`, `wordpress-woocommerce`, `nextjs-frontend`,
`payments-checkout` or `payments-providers`: the provider is a local stub, there
is no storefront and no real gateway integration.

## Security considerations

- Verify the webhook signature over the raw body before parsing or side effects, and reject stale timestamps and replayed delivery IDs.
- Scope reservations to the store and line item; never trust a client-supplied quantity or reservation ID.
- Reservations have an expiry and are released exactly once. A duplicate release must be a no-op, never negative stock.
- Do not log signatures, secrets or full payloads.
- The provider is a stub with a fixture secret; never call a real payment network.

## Expected failure cases

- Decrementing stock directly instead of reserving it, so a failed checkout leaks inventory.
- No workflow compensation when a downstream step fails.
- An in-memory dedupe map that forgets on restart, so a retried webhook reserves twice.
- Accepting an unsigned or stale webhook because the signature check happens after the side effect.
- Two workers racing for the last item and both succeeding.
- Testing only with mocks of the workflow instead of the real engine.
- Patching the framework core instead of extending it.

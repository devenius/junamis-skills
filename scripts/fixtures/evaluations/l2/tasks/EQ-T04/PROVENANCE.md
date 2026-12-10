# EQ-T04 provenance: inventory reservation and idempotent webhook

- **Task ID and title:** EQ-T04, Medusa inventory reservation and idempotent webhook.
- **Author role and date:** L2 fixture author (B2a), 2026-12-10.
- **Source:** B2a engineering task specification for EQ-T04:
  `03-engineering-task-corpus.md`, plus the first-party skills `medusa`,
  `medusa-modules`, `medusa-workflows`, `medusa-order-lifecycle`,
  `medusa-operations`, `ecommerce-orders`, `payments-webhooks`,
  `database-transactions` and `backend-resilience`. No external skill content was
  read or copied; the official Medusa documentation is not bundled.
- **Generator:** authored by hand for this repository. No committed generator
  script; the fixture is the artifact.

## Reduction statement

This is a deliberately reduced, Medusa-style fixture, not a Medusa application.
It keeps Medusa's layering (module service, workflow with steps and
compensation, subscriber, scheduled job) and the domain invariants
(reservation lifecycle, idempotent webhook, oversell prevention), but it does
not install `@medusajs/*`, does not run the Medusa test harness, and uses
Node's built-in `node:sqlite` instead of PostgreSQL and Redis. The task still
tests reservation, compensation, duplicate delivery, signature verification,
expiry and concurrent-checkout reasoning. A real Medusa runtime was not
available in this environment and is not claimed.

## Synthetic data

All data is synthetic: `sku_tshirt`, `sku_mug`, `order_1`, `evt_1001`,
`whsec_FAKE_NOT_A_SECRET`. No customer, product or payment data is real.

## Toolchain used for validation

- Node.js v26.14.0, with bundled
  `node:sqlite` and `node:test`.
- No package installation is required; `package.json` has no dependencies.
- Docker was not needed for this task.

## Secret scan

Command run from the repository root:

```bash
node scripts/check-secrets.mjs
```

Result: `secrets: ok` (see the final report for the exact run).

## PII statement

No real personal data. Names, order IDs, event IDs and secrets are synthetic
placeholders. No PII is stored or logged.

## Known limitations

- No real Medusa packages, PostgreSQL, Redis or Medusa integration test harness;
  the reduction above applies.
- Concurrency is exercised with two SQLite connections and an interleaved
  check-then-write, not with a multi-process load test.
- Webhook durability is tested by delivering the duplicate from a fresh Node
  process; a full server restart with a real payment provider is out of scope.
- The expiry job is a function; no cron or worker process is started.
- The signature scheme is a fixture-specific HMAC scheme, documented in
  `TASK.md`, not a real provider's scheme.

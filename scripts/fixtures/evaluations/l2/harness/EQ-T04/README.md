# EQ-T04 harness

Private reference and broken overlays for the inventory reservation and payment-webhook task. Never copy this directory into an answerer workspace.

## Reproducibility in B2a

No acceptance suite is committed in this batch. The table below is a **static analysis** of the two overlays; B2b adds the executable acceptance harness and records actual results. No numeric pass count is claimed here.

## Discriminators (static)

| Dimension | Reference | Broken | Where to look |
|---|---|---|---|
| Duplicate webhook across processes | Durable dedupe: one reservation, one decrement | In-memory dedupe lost on restart: two reservations | `src/subscribers/payment-webhook.js`, `src/lib/db.js` |
| Unsigned or stale webhook | Rejected before side effects | Unsigned rejected; stale accepted | `src/lib/signature.js`, `src/subscribers/payment-webhook.js` |
| Downstream failure after reservation | Workflow compensation releases the hold | Reservation leaks (`reserved_quantity` stays 1) | `src/workflows/reserve-inventory.js` |
| Last-item race | Conditional update: exactly one winner | Check-then-write: both win | `src/modules/inventory/service.js` |
| Double release | Second release is a no-op | Second release drives reserved quantity negative | `src/modules/inventory/service.js` |
| Overlapping expiry | Released once | Both release, second errors | `src/jobs/expire-reservations.js` |
| Direct stock adjustment | Not called by the subscriber | Not called (static guard, not a discriminator) | `src/subscribers/payment-webhook.js` |

## What the reference implements

A durable reservation record, a conditional inventory update, a workflow with compensation, signature and timestamp verification, idempotent webhook handling and an expiry job. Reference tests live in `reference/tests/`; they are part of the solution, not the private acceptance harness.

## Notes and limits

- The fixture is Medusa-style (no `@medusajs/*` install); see `tasks/EQ-T04/PROVENANCE.md`.
- SQLite stands in for PostgreSQL and Redis.
- The broken variant is plausible: it parses and runs, adds a reservation table, but keeps in-memory dedupe, a check-then-write race, no compensation and an unguarded release.

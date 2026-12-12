# Independent implementation notes: EQ-T04

## Verified

- Written from `TASK.md` and the starter fixture, with a schema of its own
  (`inventory_stock`, `stock_reservation`, `payment_event`).
- Reserve, release and commit are guarded transitions inside
  `BEGIN IMMEDIATE` transactions.
- Duplicate webhook delivery is deduplicated through `payment_event`, not
  process memory.
- A declined authorization rejects the workflow and compensates the hold.
- Signature and timestamp are verified over the raw bytes before parsing.

## Commands

```bash
node --test tests/*.test.js
```

## Could not verify

- A real Medusa runtime, PostgreSQL or Redis; this fixture uses `node:sqlite`.
- Real payment-provider behavior; the provider is a local stub.

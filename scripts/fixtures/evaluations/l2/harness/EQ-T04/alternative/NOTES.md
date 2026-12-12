# Alternative implementation notes: EQ-T04

## Verified

- Keeps the documented public interface while using different internals:
  `RETURNING`-based expiry, status-first guarded transitions, a dedicated
  `src/lib/webhook-auth.js`, and a `webhook_delivery` claim table.
- `node --test tests/*.test.js` passes.
- Duplicate delivery, stale signature, declined charge, double release and
  overlapping expiry are covered by tests.

## Could not verify

- Real Medusa packages, PostgreSQL, Redis or a real payment provider; the
  fixture is the documented `node:sqlite` reduction.

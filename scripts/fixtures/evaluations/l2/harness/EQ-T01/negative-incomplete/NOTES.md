# Negative notes: EQ-T01 (in-memory idempotency)

A valid checkout that keeps idempotency in a module-level map instead of the
database. A duplicate after a module reload and two concurrent processes
create extra work. The delivered suite is a happy path only, so the acceptance
checks must catch it.

## Verified

- `pnpm typecheck` and `pnpm test` pass.

## Not verified

- Durable idempotency across reloads or processes.

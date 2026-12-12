# Negative notes: EQ-T01 (missing migration)

This overlay is a valid checkout implementation with the idempotency unique
index migration removed. The action relies on that index to reject a second
order for the same tenant and key, so duplicate and concurrent submissions
create extra orders. The delivered test suite is reduced to a happy path, so
the project's own tests stay green and the acceptance checks must catch it.

## Verified

- `pnpm typecheck` and `pnpm test` pass.

## Not verified

- Durable idempotency without the migration.

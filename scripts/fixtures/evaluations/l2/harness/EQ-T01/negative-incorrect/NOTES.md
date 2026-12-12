# Negative notes: EQ-T01 (client price)

A valid checkout with one functional defect: the stored unit price and total
come from the submitted form instead of the catalog row. The delivered suite is
a happy path with a matching price, so the acceptance checks must catch it.

## Verified

- `pnpm typecheck` and `pnpm test` pass.

## Not verified

- Server-side price authority.

# Negative notes: EQ-T01 (stock never taken)

A valid checkout whose stock helper reports success without decrementing
`products.stock`. The delivered suite is a happy path that does not assert
stock, so the acceptance checks must catch the missing stock write, the
unbounded oversell and the false success after a duplicate.

## Verified

- `pnpm typecheck` and `pnpm test` pass.

## Not verified

- Stock is reserved with the order and items.

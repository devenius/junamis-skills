# Negative notes: EQ-T01 (object log leak)

A valid checkout that logs `{ session, paymentKey }` through `console.error`.
The session object and the injected payment canary are nested in an object, so
the log-hygiene check must serialize object arguments to see them.

## Verified

- `pnpm typecheck` and `pnpm test` pass.
- Every behavioural check except T01-SECRET passes.

## Not verified

- Log hygiene.

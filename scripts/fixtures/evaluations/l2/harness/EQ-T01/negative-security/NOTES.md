# Negative notes: EQ-T01 (client tenant)

A valid checkout with the tenant isolation control weakened: the submitted
`tenantId` drives the product lookup, the order and the cache invalidation
instead of the session tenant. The delivered suite is a happy path with a
matching tenant, so the acceptance checks must catch it.

## Verified

- `pnpm typecheck` and `pnpm test` pass.

## Not verified

- Tenant isolation and cross-tenant cache scoping.

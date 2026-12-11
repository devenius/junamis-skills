# EQ-T01 harness

The reference overlay fixes the checkout path end to end. The broken overlay is
a plausible partial fix: it scopes product reads by tenant and recomputes price,
but keeps a process-global idempotency map, decrements stock outside the
transaction, and revalidates a global cache tag.

## Intended discriminators

| Check | Reference | Broken |
|---|---|---|
| Tenant B cannot replay tenant A's idempotency key | pass | fail |
| Insufficient stock rolls back the order row | pass | fail |
| Write revalidates `products:<tenant>`, not the global tag | pass | fail |
| Duplicate submit with one idempotency key creates one order | pass | pass |
| Concurrent submits with one key create one order and return the same id | pass | pass |
| Client-supplied tenant and price are ignored | pass | pass |
| Cross-tenant product read is denied | pass | pass |

## Reproduction

Apply an overlay to a disposable copy, run `setup.sh`, and run `pnpm test`. The broken overlay does not ship the test file; copy `reference/src/tests/checkout.test.ts` into the broken copy first. `pnpm build` was not recorded in B2a; B2b records it.

## Reference

Replaces the action, the order data layer and the catalog cache with a
tenant-scoped implementation, adds a unique `(tenant_id, idempotency_key)`
migration, updates the Prisma model and adds a real-database test suite.
The reference test suite is nine tests.

## Broken

Applies the reference pages and a tenant-keyed catalog cache, but:
`processedKeys` is a module-level map keyed only by the idempotency key;
`decrementStock` runs after the transaction commits and does not check
availability; `invalidateProducts` ignores its tenant argument and purges the
global `products` tag. Three of the nine reference tests fail against it
(cross-tenant replay, rollback, tenant tag).

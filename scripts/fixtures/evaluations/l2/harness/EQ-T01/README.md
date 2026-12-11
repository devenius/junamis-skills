# EQ-T01 harness

The reference overlay fixes the checkout path end to end. The broken overlay is
a plausible partial fix: it scopes product reads by tenant and recomputes price,
but keeps a process-global idempotency map, decrements stock outside the
transaction, and revalidates a global cache tag.

## B2b observed discriminators

Results from the B2b acceptance runs (`l2-harness.mjs` with this overlay pair,
twice per variant).

| Check | Reference | Broken |
|---|---|---|
| T01-TEST: project test suite | pass | fail |
| T01-TENANT: cross-tenant denial and no key replay | pass | fail |
| T01-IDEMP: duplicate key after a module reload creates one order | pass | fail |
| T01-RACE: two processes with one key create one order | pass | fail |
| T01-CACHE: write revalidates only `products:<tenant>` | pass | fail |
| T01-ROLLBACK: failed stock or item step leaves zero rows | pass | fail |
| T01-MUTATION: removed guard or transaction is caught | pass | fail |
| T01-BUILD: typecheck (control) | pass | pass |
| T01-PRICE: client tenant and price ignored (control) | pass | pass |
| T01-SECRET: canary and session value not logged (control) | pass | pass |

The control rows are not discrimination evidence: the broken overlay also
recomputes the price from the catalog row and does not log secrets.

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

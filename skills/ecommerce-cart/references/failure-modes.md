# Cart failure modes

## When to load this reference

Load when a cart total is wrong, a coupon misbehaves, stock leaks, or concurrent edits corrupt a cart. Each row asks for evidence before a fix.

## Total and pricing failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Total below catalog | Client price trusted | Request payload versus server price | Recompute server-side; reject mismatch |
| One-cent drift | Float or double rounding | Stored line amounts and total | Move to minor units; one rounding layer |
| Discount exceeds subtotal | No cap after stacking | Rule IDs and applied amounts | Cap at eligible subtotal; disable rule |
| Tax on pre-discount amount | Wrong tax basis | Tax request payload | Send discounted amounts; recalculate |
| Currency mixed | Market not resolved | Line currencies | Reject; resolve one market and currency |
| Stale total after edit | Cached total not versioned | Cart version and stored total | Reprice on read; bump version |
| Display differs from charge | Formatting treated as amount | Checkout amount versus cart total | Assert parity in one test |

## Promotion failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Coupon reused | No single-use record | Redemption rows by account | Add unique redemption key; revoke abuse |
| Ineligible cart gets discount | Eligibility checked on client | Server-side rule evaluation | Move eligibility into the repricing path |
| Stacking gives free order | No exclusivity or cap | Applied rule list | Define priority; cap total |
| Expired code works | Time check missing | Rule window and clock | Validate window server-side |
| Discount not refunded correctly | Allocation not persisted | Order line discount shares | Persist shares; refund proportionally |

## Inventory failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Oversell | Read-then-write reservation | Concurrent test result | Conditional decrement or serializable retry |
| Stock stuck reserved | Expiry job late or missing | Reservation expiry and state | Release expired holds; check job |
| Double release | Non-idempotent release | Release events for one hold | Guard by state transition; reconcile |
| Cart shows available, checkout fails | Reservation at checkout only | Reservation policy | Show policy; reserve earlier or warn |
| Negative available | Manual adjustment or bug | Inventory ledger | Stop writes; reconcile to physical count |

## Concurrency and lifecycle failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Last edit wins silently | No version check | Two cart versions | Add optimistic version; return conflict |
| Duplicate lines after merge | Merge not keyed by variant | Merged line list | Merge by variant and personalization; reprice |
| Two active carts | Merge not transactional | Active carts per customer | Close one atomically; make merge idempotent |
| Cart readable by ID | Ownership not enforced | Cross-owner request | Bind to token or customer; return not-found |
| Retry creates two orders | No idempotency key | Checkout attempts | Add durable key; reconcile duplicates |

## Diagnostic order

1. Reproduce with one cart and one variant.
2. Dump the frozen line inputs, applied rule IDs and computed components.
3. Verify the currency and minor units at every step.
4. Check whether the defect is data, rule order, allocation, concurrency or provider response.
5. Repair the smallest layer and re-run the parity and concurrency checks.
6. Report `blocked` if the platform or tax service cannot be queried.

Never claim a payment or order was created as part of a cart test unless it actually was.

## Sources

- Shopify, *Cart* object, Storefront API, accessed 2026-12-08.
- Medusa, *Promotions* documentation, accessed 2026-12-08.
- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08.

# Stock and concurrency

## When to load this reference

Load when a cart must hold stock, when concurrent carts can oversell the last unit, or when cart edits conflict across tabs or devices. Load it before adding a reservation table or a retry loop.

## Reservation models

| Model | Mechanism | Use when | Cost |
|---|---|---|---|
| Decrement on cart add | Reduce available quantity immediately | Low-contention stores | Abandoned carts tie up stock |
| Reservation row with expiry | Insert hold; available = on_hand − reserved − committed | Normal retail | Needs expiry job and reconciliation |
| Reserve at checkout | Conditional decrement when checkout starts | High-demand drops | Cart does not guarantee stock |
| Backorder | Allow negative available with a ship date | Made-to-order | Customer expectation risk |
| Preorder | Separate pool and date | Launch inventory | Reporting must split pools |

Whichever model is chosen, state the oversell policy: never oversell, oversell within a buffer, or accept and backorder. The policy is a business decision, not an implementation detail.

## Reservation invariant

`available = on_hand - reserved - committed` must hold at read time. `reserved` is held by active carts; `committed` is paid-but-unshipped stock and is not available for new carts. A reservation has an owner, variant, quantity, state and `expires_at`. Release transitions are idempotent: releasing twice must not add stock twice.

## Concurrency guards

| Guard | Use when | Handling |
|---|---|---|
| Conditional update | `UPDATE ... SET available = available - :q WHERE available >= :q` | Zero rows means sold out; return a domain result |
| Reservation insert with unique key | One hold per cart and variant | Upsert quantity; do not duplicate holds |
| Version check | Cart or inventory row has a version | Conflict on mismatch; ask the client to refresh |
| Row lock | Short read-modify-write on one hot row | Keep the transaction short; set lock timeout |
| Serializable transaction | Multi-row availability rule | Retry serialization failures at the whole-unit level |
| Idempotency record | Checkout creation may be retried | Same key returns the original result |

Prefer a database-enforced guard over a read-then-write check. The check and the write must be one statement or one serialized transaction.

## Cart edit concurrency

- Every priced mutation increments the cart version.
- A client that sends a stale version gets a conflict with the current cart, not a silent overwrite.
- Quantity set is safer than quantity increment for retries; an increment replays on retry.
- Merge and checkout are idempotent by their own keys.
- Two tabs editing different lines still share a total; reprice the whole cart, not just the changed line.

## Expiry and reconciliation

Run a bounded job that releases expired reservations and marks carts abandoned. Also check expiry on the read path so a late job cannot cause oversell. Reconcile periodically:

- `on_hand` versus physical count;
- active reservations versus reserved quantity;
- released reservations versus stock restored;
- orders versus reservations consumed.

A mismatch is an incident signal, not something to hide with a manual adjustment.

## Test scenarios

1. Two carts reserve the last unit at the same instant; exactly one succeeds.
2. A reservation expires; the unit becomes available exactly once.
3. The expiry job runs twice; no double release.
4. A stale cart version is rejected without losing the other tab's change.
5. Checkout is retried with the same key; one order and one reservation consumption.
6. A payment failure releases the reservation once.

## Sources

- PostgreSQL 19, *Transaction Isolation* and *Explicit Locking*, accessed 2026-12-08.
- Shopify, *InventoryLevel* and inventory states, accessed 2026-12-08.
- Stripe, *Idempotent requests*, accessed 2026-12-08.

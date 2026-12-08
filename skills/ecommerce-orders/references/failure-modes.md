# Order failure modes

## When to load this reference

Load when an order is duplicated, stuck, paid twice, refunded incorrectly or missing from reconciliation. Collect evidence before changing state or money.

## Creation and state failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Two orders from one checkout | No durable idempotency | Checkout attempts and order keys | Add key and unique constraint; reconcile duplicates |
| Order stuck in pending | Webhook missed or status not fetched | Provider object and event log | Fetch provider status; apply verified transition |
| Paid state without capture | Client redirect trusted | Provider status versus local state | Gate on provider confirmation; correct state with audit |
| State moves backward | Out-of-order event applied | Event timestamps and order history | Apply monotonic version; ignore stale event |
| Terminal order edited | Admin override without guard | Audit rows | Add transition guard and approval |
| Missing audit | State updated outside the service | History gaps | Route writes through one transition function |

## Payment failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Double capture | Two workers or retry without key | Capture attempts and keys | Idempotency key; provider check; refund the duplicate |
| Capture after expiry | Window not tracked | Authorization expiry and capture time | New authorization; notify customer |
| Amount mismatch | Local total differs from provider | Both amounts and currency | Stop, reconcile, correct the source |
| Webhook replay applied twice | No event dedupe | Event IDs and effects | Dedupe table; make effect idempotent |
| Signature accepted without verification | Handler trusts payload | Handler code and headers | Verify raw body; reject invalid |
| Secrets in logs | Full payload logged | Log samples | Redact, rotate, add logging tests |

## Refund failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Refund over captured | Cap computed from order total | Captured, refunded, requested | Recompute from captured minus refunded |
| Refund shown as done while pending | Status collapsed | Provider refund status | Model pending and failed; correct message |
| Refund failed silently | Error swallowed | Provider response and local state | Store failed; escalate to support |
| Restock without receipt | Refund and return conflated | Inventory movement and return record | Separate intents; reconcile stock |
| Fee assumed returned | Fee rule invented | Settlement report | Read actual fees; adjust reconciliation |
| Wrong currency | Converted at refund time | Capture and refund currency | Refund in original currency |

## Reconciliation failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Provider payment with no order | Checkout crashed after payment | Provider metadata and local lookup | Create a recovery order or refund; record decision |
| Order with no provider payment | Local state advanced incorrectly | Provider lookup by reference | Correct state; investigate source |
| Payout differs from captured | Fees, refunds or adjustments | Payout report components | Reconcile component by component |
| Timezone boundary mismatch | Window defined inconsistently | Report and query bounds | Use one timezone and closed windows |

## Diagnostic order

1. Identify the order and provider reference.
2. Read the provider object directly; do not rely on cached events.
3. Read local state and full transition history.
4. Compare amounts, currency and timestamps.
5. Decide whether money moved; never guess.
6. Repair with an idempotent, reviewed script and a post-repair reconciliation.

Report `blocked` when provider access, settlement data or test credentials are unavailable. Never claim a payment, capture, refund or reconciliation run succeeded without provider evidence.

## Sources

- Stripe, *Refunds*, *Payment Intents lifecycle*, *Webhooks*, accessed 2026-12-08.
- Shopify, *Order*, *Return* and *Refund* references, accessed 2026-12-08.
- Adyen, *Capture*, *Refund* and *Reversal*, accessed 2026-12-08.

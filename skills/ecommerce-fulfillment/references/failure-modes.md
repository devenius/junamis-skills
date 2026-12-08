# Fulfillment failure modes

## When to load this reference

Load when a shipment, label, tracking update or return is wrong or stuck. Collect the physical and digital evidence before changing quantities.

## Shipment and allocation failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Same unit shipped twice | Non-idempotent fulfillment creation | Fulfillment records and labels | Cancel duplicate label; reconcile cost and stock |
| Overship | No quantity guard | Ordered, allocated, fulfilled per line | Stop pack line; recover or refund |
| Order completed early | Completion checks one shipment | Shipment list versus order lines | Reopen remainder; add all-lines guard |
| Split order shows one tracking | Tracking stored on order, not unit | Fulfillment units | Publish per-unit tracking |
| Allocation race | Read-then-write reserve | Concurrent orders | Conditional update or serializable retry |
| Stock allocated twice | Duplicate allocation intent | Allocation rows | Unique key per order line and location |
| Backorder counted as available | Pool not separated | Available query | Split pools; correct reporting |

## Shipping and tracking failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Duplicate label | Retry after timeout | Carrier label IDs and keys | Query by key; void duplicate |
| Label bought, no shipment | Callback lost | Carrier billing versus local | Create shipment from label record |
| Tracking never updates | Webhook not registered or failing | Carrier event log | Register webhook; poll fallback |
| Delivered reverts to in transit | Out-of-order event | Event timestamps | Monotonic status; ignore stale |
| Wrong address | No validation at pack | Address and carrier rejection | Validate; re-ship or refund per policy |
| Cost mismatch | Rate changed or surcharge | Invoice versus quote | Reconcile; do not silently absorb |

## Return failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Restock before receipt | Refund and return conflated | Return and movement records | Gate restock on receipt; correct stock |
| Double restock | Duplicate receipt | Receipt and movement rows | Idempotent receipt; reverse one |
| Refund without return | Policy gap | Refund and return records | Review exposure; tighten gate |
| Return received, no refund | Queue gap | Return status | Emit refund intent |
| Wrong disposition | Inspection skipped | Condition notes | Quarantine and review |
| Return exceeds fulfilled | No quantity check | Line quantities | Reject; investigate |

## Security and operational failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Cross-site shipment | Location not scoped | Actor and location | Enforce location authorization |
| Forged tracking webhook | Signature not verified | Raw body and header | Verify, reject, rotate secret |
| Address in logs | Verbose logging | Log sample | Redact; add logging test |
| Label URL public | Permissive storage | URL access test | Signed, expiring URL |
| Carrier rate limit | Unbounded polling | 429 responses | Back off; use webhooks |

## Diagnostic order

1. Identify the order line and fulfillment unit.
2. Compare ordered, allocated, fulfilled, returned and restocked quantities.
3. Check carrier records for labels and tracking.
4. Determine physical reality before digital correction.
5. Repair with an idempotent script and a reason.
6. Re-run quantity reconciliation and customer-visible status checks.

Report `blocked` when warehouse, carrier or platform access is unavailable. Never claim a label was purchased or a parcel moved unless the carrier confirmed it.

## Sources

- Shopify, *FulfillmentOrder*, *InventoryLevel* and *Return*, accessed 2026-12-08.
- Stripe, *Refunds*, accessed 2026-12-08.
- Carrier documentation for the detected provider, accessed 2026-12-08.

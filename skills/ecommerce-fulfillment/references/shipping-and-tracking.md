# Shipping and tracking

## When to load this reference

Load when selecting rates, buying labels, recording shipments, or designing tracking ingestion and customer notification. Load it before integrating a carrier or changing tracking state.

## Shipping decisions

| Decision | Safe default | Caveat |
|---|---|---|
| Rate source | Carrier API or rate provider at pack time | Cached rates can expire or change |
| Service level | Customer-selected, fallback to default | Do not silently downgrade |
| Package | Actual packed dimensions and weight | Dimensional weight can exceed actual |
| Label purchase | Idempotency key per shipment | A retry can buy a second label |
| Carrier account | Explicit per location or tenant | Mixing accounts breaks billing |
| International | Duties and tax mode stated | Do not promise delivered duty paid without configuration |
| Signature or insurance | Per value and policy | Adds cost; record the choice |

## Label purchase sequence

1. Validate address and line quantities.
2. Compute package dimensions and weight.
3. Request rates for the service level.
4. Persist a label intent with a key and the selected rate.
5. Purchase the label outside the database transaction.
6. Store label reference, tracking number, carrier and cost.
7. Attach tracking to the fulfillment unit.
8. On timeout, query the carrier by the idempotency key before retrying.

Never print a label without a stored shipment record. Never retry a timed-out purchase blindly.

## Tracking model

| Field | Rule |
|---|---|
| Carrier | Canonical code plus display name |
| Tracking number | Unique per carrier; store as text |
| Tracking URL | Derived or returned by carrier |
| Status | Normalized enum plus raw carrier code |
| Event time | Carrier timestamp, not receipt time |
| Event ID | Deduplicate on this, not on status text |
| Source | Webhook, poll or manual |
| Last updated | Monotonic; ignore older events |

Normalized statuses: label_created, in_transit, out_for_delivery, delivered, exception, returned_to_sender. Keep the raw code for support.

## Webhook and polling

- Verify the carrier's signature on the raw body.
- Return `2xx` quickly and enqueue processing.
- Deduplicate by event ID; carriers retry.
- Apply monotonic transitions; delivered is terminal except for an explicit return.
- Poll as a fallback with a bounded interval and a stop condition.
- Reconcile tracking numbers that never receive events.

## Customer notification

Notify on shipment and on meaningful exceptions, not on every scan. State per-parcel tracking when an order splits. Do not promise a delivery date the carrier did not provide. Notification delivery is best-effort; the tracking record is the source of truth.

## Cost and reconciliation

Reconcile label purchases against carrier invoices:

- purchased labels with no shipment;
- shipments with no label record;
- rate charged versus quoted;
- voided or refunded labels;
- duplicate labels for one unit.

Record the carrier's label ID. A cost mismatch is a finance signal even when the parcel arrived.

## Sources

- Shopify, *Fulfillment* and tracking update mutations, accessed 2026-12-08.
- Carrier API documentation for the carrier detected in the project; read it when the carrier is known, not as a generic source.
- UPU and carrier tracking status conventions, accessed 2026-12-08.

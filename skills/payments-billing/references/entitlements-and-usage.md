# Entitlements and usage

Two directions of the same contract: billing state grants access, and usage becomes billing.

## Entitlements

An entitlement is a feature or limit the product enforces because of a plan.

### Model

| Field | Purpose |
|---|---|
| `subject_id` | User, organization or workspace that holds the entitlement. |
| `feature` | A stable key such as `api_calls`, `seats`, `sso`, `storage_gb`. |
| `value` | Boolean, limit or quantity. |
| `source_type`, `source_id` | The subscription, invoice or manual grant that produced it. |
| `valid_from`, `valid_until` | Window; `valid_until` null only for a truly permanent grant. |
| `computed_at` | When the derivation last ran. |

### Derivation

```
entitlements(subscription, invoice, plan) -> {feature: value}
```

Make it a pure function of provider-backed state plus the plan catalog. Store the result, but be able to recompute it. The stored copy is a cache with a source and an expiry, not the truth.

Rules:

- Never grant from a client action ("user clicked subscribe").
- On every billing event, recompute; on a timer, expire stale grants.
- A downgrade removes features at a defined time; list which and warn first.
- Overrides (sales, support, beta) are explicit records with an owner and expiry, not edits to the cache.
- Enforce limits on the server; the UI is a courtesy.

### Consistency

Three states to keep aligned: the provider's subscription, your invoice/payment records, and your entitlements. A scheduled reconciliation compares them and reports drift. Common drift: a canceled subscription with a live grant, a paid invoice with no grant, a trial that never expired.

### Caching

Entitlement checks run on hot paths. Cache per subject with a short TTL and invalidate on billing events. A stale cache must fail toward the paid state or toward denial consistently, not randomly. Document which.

## Metered usage

Usage-based billing turns events into invoice lines.

### Pipeline

1. **Ingest** an event: `{event_id, subject_id, meter, quantity, timestamp, metadata}`.
2. **Validate** the meter exists, the subject is entitled and the quantity is sane.
3. **Deduplicate** by event ID; a retried ingest must not count twice.
4. **Store** raw events append-only.
5. **Aggregate** per subject, meter and billing period.
6. **Price** the aggregate with tiers, graduations or packages.
7. **Invoice** the period at close, idempotently.
8. **Reconcile** the invoice line to the aggregate and the aggregate to raw events.

### Aggregation models

| Model | Example | Watch |
|---|---|---|
| Sum | API calls | Spikes, abuse. |
| Max | Peak seats or storage | Reset timing. |
| Latest gauge | Current storage | Snapshots, not deltas. |
| Unique | Monthly active users | Deduplication by identity. |

### Pricing models

| Model | Shape | Pitfall |
|---|---|---|
| Per unit | `n * rate` | Rounding at the line. |
| Tiered (graduated) | Each band has its rate | Off-by-one at band edges. |
| Volume | One rate for the total | Cliff behavior surprises customers. |
| Package | Blocks of `k` | Remainder handling. |
| Overage | Included quota then rate | Cap and alert before the bill. |

### Safety

- **Idempotency** at ingest and at invoicing.
- **Caps and alerts**: a runaway integration should not create an unbounded bill; define hard caps, soft alerts or both.
- **Late events**: define how long after period close an event still counts, and whether to adjust the next invoice.
- **Time zone and period boundary** must match the invoice period exactly.
- **Backfills** recompute from raw events, never by editing aggregates.
- **Disputes** need an audit path from invoice line to raw events.

### Tests

- Duplicate event ingested twice; counted once.
- Event just before and just after period close.
- Tier boundary at exactly the band edge.
- Usage spike triggers an alert and a cap.
- Backfill reproduces the same aggregate.
- Entitlement revoked mid-period; usage policy is explicit.
- Downgrade removes a metered feature; in-flight events are handled.

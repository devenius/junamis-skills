# Reconciliation

Proving that what your ledger says happened matches what the provider actually did.

## Three independent signals

Never rely on one path to know the truth about money.

| Signal | Strength | Weakness |
|---|---|---|
| Webhook events | Timely, event-rich | Can be missed, duplicated, reordered or delayed. |
| Polling the provider API | Complete for a known object | Costs rate limit, discovers only what you query. |
| Settlement or payout report | Authoritative for money that moved | Arrives late, batched, may omit fees or adjustments. |

Reconciliation compares all three against the local ledger. If they disagree, the mismatch is recorded and investigated; nothing is overwritten to make the numbers agree.

## The reconciliation loop

1. **Collect.** Persist every verified webhook event in an append-only table keyed by provider event ID. Do the same for polled object snapshots and payout reports.
2. **Normalize.** Map provider statuses, amounts and currencies into the internal model through one adapter. Keep the raw payload for audit.
3. **Match.** Join on provider object ID first, then on your idempotency key or merchant reference. Never match on amount alone.
4. **Classify.** Each local record becomes `matched`, `missing_locally`, `missing_at_provider`, `amount_mismatch`, `currency_mismatch` or `duplicate`.
5. **Resolve.** For missing or mismatched items, re-fetch from the provider before acting. Then create, correct with an auditable entry, or escalate.
6. **Prove.** A payout's net should equal the sum of matched gross amounts minus fees, refunds, chargebacks and adjustments. If it does not, the difference is an explicit line, not a rounding plug.
7. **Alert and report.** Emit counts and oldest unmatched age. A rising backlog is an incident signal.

## Matching keys

| Priority | Key | Notes |
|---|---|---|
| 1 | Provider object ID | Stable per object; store it on create. |
| 2 | Your idempotency key / merchant reference | Sent to the provider; echoed in events. |
| 3 | Payout or settlement ID | For grouping charges into a bank movement. |
| 4 | Amount and currency and date window | Last resort; require all three and expect ambiguity. |

## Handling duplicates

The same economic event can appear more than once:

- two `Event` objects for the same underlying change;
- a retried webhook after the handler already processed it;
- a polled snapshot that overlaps a webhook;
- a charge created twice because a timeout was retried without the same idempotency key.

Deduplicate by event ID for events, and by provider object ID plus economic effect for ledger entries. A refund applied twice is a real loss, so the ledger write itself should carry a unique constraint on `(source_type, source_id, effect)`.

## Out-of-order and stale data

- Apply state by version or sequence, not by arrival time.
- Re-fetch the object when an event is older than your stored state or when a state looks impossible.
- Keep a per-object "last reconciled at" timestamp; stale objects surface.

## Payout reconciliation

The bank deposit is the ground truth for cash:

```
payout_net = gross_charges
           - refunds
           - chargebacks and reversals
           - provider_fees
           + adjustments and reserves
           - currency_conversion
```

Each term is an itemized line from the provider report. If your ledger cannot reproduce this equation, you do not yet know your fees, refunds or disputes. Do not treat "the payout arrived" as proof that every charge was correct.

## Failure signals

| Signal | Likely cause | First response |
|---|---|---|
| Growing `missing_locally` | Webhook endpoint down or misconfigured | Poll the provider, replay events, fix delivery. |
| `missing_at_provider` | Test data in production, or a local-only write | Quarantine; never charge to "fix" it. |
| Persistent amount mismatch | Currency, fee or rounding bug | Stop automated correction; compare raw payloads. |
| Payout short by a constant | Unbooked fees | Add the fee account and backfill. |
| Duplicate ledger entries | Non-idempotent handler | Deduplicate, reverse, add the unique constraint. |
| Reconciliation never finishes | Rate limit or unbounded backfill | Window by date, checkpoint progress, back off. |

## Acceptance

- Every succeeded payment has a provider ID and a ledger entry.
- Every payout is explained line by line, with an explicit residual.
- Every mismatch has a recorded classification and an owner.
- A seeded missing event, duplicate event, out-of-order event and payout shortfall are each detected by the test suite.
- No automated job edits historical ledger rows; corrections are new, linked entries.

# Queues and rate limits

## When to load this reference

Load when mail backs up, one stream starves another, a provider throttles a burst, a new sending domain needs warm-up, or retry concurrency must be sized. It covers the operating model above the broker; broker internals belong to `message-queues` (planned).

## Queue model

| Model | Fits | Cost |
|---|---|---|
| Database job table with row claiming | Existing relational database, moderate volume, transactional handoff | Claim query, indexes, lease column, vacuum pressure |
| Durable broker queue | High fan-out, independent scaling, broker already operated | Enqueue outside the business transaction; reconciliation and dedupe |
| Provider batch endpoint plus local ledger | Bulk mail with provider-native batching | Provider batch semantics and per-message error mapping |
| In-process task | Loss-tolerant internal notices only | Lost on crash or deploy; never for security or receipts |
| Scheduler plus lock | Digests, reports, scheduled campaigns | Duplicate firing without a lock; time-zone bugs |

A transactional outbox is appropriate when the send must be tied to a committed business event. The job row and the business row commit together; a relay publishes later.

## Priority and isolation

| Rule | Implementation |
|---|---|
| Security mail never waits behind bulk | Separate queue, worker pool or provider stream |
| Bulk cannot exhaust provider quota | Per-stream quota or token bucket |
| A poison message cannot block a partition | Bounded attempts, dead letter, per-message isolation |
| A tenant cannot starve others | Per-tenant concurrency or fair queueing |
| A campaign can be paused | Stream-level pause switch, not a global stop |

Priority without reserved capacity is decoration. Reserve worker slots or quota for the highest stream.

## Sizing concurrency

Use measured values:

- provider latency at p50 and p95 for the detected endpoint;
- quota per unit time and burst allowance from the contract;
- worker CPU and memory per send, especially with attachments;
- downstream recipient-domain behavior and deferrals;
- retry amplification during a partial outage.

A starting point is `concurrency ≈ quota_per_second × p95_latency_seconds`, then reduce for headroom. Do not present that formula as a provider limit; it is a local estimate to validate.

## Backpressure

| Signal | Response |
|---|---|
| Provider `429` | Pause claims, honor `Retry-After`, resume gradually |
| Provider `5xx` spike | Reduce concurrency, add jitter, check status page |
| Queue age above target | Shed low-priority work or scale workers within quota |
| Worker saturation | Stop claiming, protect the process, alert |
| Dead-letter growth | Pause the affected stream, inspect, fix, replay deliberately |
| Suppression backlog | Slow the stream; sending ahead of suppression is worse than delay |

Backpressure must propagate to the producer. A queue that accepts unlimited work while the consumer is throttled converts an outage into an unbounded backlog.

## Throttle handling

1. Distinguish provider quota, per-domain rate, per-IP rate and recipient frequency cap.
2. Honor `Retry-After` when supplied.
3. Use exponential backoff with full jitter for the remainder.
4. Reduce concurrency before increasing attempts.
5. Keep a retry budget per stream; do not let retries consume the quota needed for new security mail.
6. Record throttle events as a metric, not only a log line.

## Warm-up and new domains

A new sending domain or IP has no reputation history. The provider's current guidance governs the schedule; do not invent a universal daily volume.

Operational rules:

- Start with the lowest-risk transactional stream and a small recipient cohort.
- Increase gradually while watching deferrals, bounces and complaints.
- Keep marketing off a new domain until transactional authentication is stable.
- Do not "warm up" by sending to purchased or unverified lists.
- Record the planned ramp, the observed signals and the decision to increase.

## Recipient frequency

| Cap | Purpose | Failure if absent |
|---|---|---|
| Per-address per stream | Prevent notification floods | Unsubscribes and complaints |
| Per-address across marketing | Respect attention and law | Complaint spike |
| Per-tenant | Prevent one tenant exhausting quota | Cross-tenant outage |
| Per-domain at the receiver | Avoid deferral from a single mailbox provider | Temporary blocks |

Coalesce where the product allows: one digest instead of ten alerts, one receipt instead of one per line item.

## Drill

1. Fill the bulk queue; confirm security mail still drains within target.
2. Return `429` with and without `Retry-After`; confirm pause and gradual resume.
3. Kill a worker mid-send; confirm the message is retried or reconciled, not lost.
4. Insert a poison message; confirm it leaves the active path after the attempt limit.
5. Exceed the per-tenant cap; confirm other tenants continue.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022 — `429 Too Many Requests` and `Retry-After`. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-08.
- RFC 5321, *SMTP*, October 2008 — temporary versus permanent reply semantics. https://www.rfc-editor.org/rfc/rfc5321.html — accessed 2026-12-08.
- PostgreSQL, *SELECT — The Locking Clause*, living documentation — `FOR UPDATE SKIP LOCKED` for a job table. https://www.postgresql.org/docs/current/sql-select.html — accessed 2026-12-08.
- Twilio SendGrid, *Event Webhook Reference*, modified 2026-11-05 — deferred and dropped event examples. https://www.twilio.com/docs/sendgrid/for-developers/tracking-events/event — accessed 2026-12-08.
- Postmark, *Webhooks overview*, living page — retry and endpoint-health behavior. https://postmarkapp.com/developer/webhooks/webhooks-overview — accessed 2026-12-08.

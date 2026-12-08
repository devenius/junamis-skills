# Operations: retries, dead letters and incidents

## When to load this reference

Load when planning delivery reliability, replaying a backlog, handling a disabled endpoint, or running an incident where payment events were missed or duplicated.

## Retry behavior

Two retry layers exist:

- **Provider retries.** Occur when you do not return `2xx` in time. Schedules differ: Stripe documented retries for up to three days with exponential backoff in live mode and three attempts in sandbox; Paystack documented a different schedule per mode; Flutterwave documented a 60-second timeout and up to three retries when enabled. Confirm the detected provider.
- **Your retries.** Occur when your processing fails after you have acknowledged. Keep them bounded, with backoff and jitter, and a terminal failure that is visible.

Rules:

- Return `2xx` after durable enqueue, not after all work.
- Distinguish retryable (dependency unavailable, lock contention) from terminal (invalid data, unknown event) failures.
- Never retry a non-idempotent effect without a guard.
- A retry is not a new event; preserve the event ID.

## Dead letters

A dead letter is not a trash can; it is a work queue with an owner.

- Store the full event, the error, the attempt count and timestamps.
- Alert on growth and on age.
- Provide a scoped replay that preserves the event ID and goes through the same idempotent path.
- Classify: fixable code bug, malformed event, provider issue, or poison event to quarantine.
- Set a review SLA; an unreviewed dead letter is data loss for the customer.

## Backlog recovery

When events were missed (endpoint disabled, deploy broken, queue down):

1. Establish the window: last successfully processed event to now.
2. List events from the provider for that window, including undelivered ones.
3. Sort chronologically and replay through the normal handler.
4. Keep the event-ID guard on, so overlap with automatic retries is safe.
5. Reconcile affected payments against the provider afterward.
6. Verify that no order is left pending or double-fulfilled.
7. Record the window and the remediation.

Stripe documents listing events with `delivery_success=false` and processing them chronologically; Paystack and Flutterwave expose their own dashboards and APIs. Use the detected provider's mechanism.

## Disabled endpoint

Providers may disable an endpoint after sustained failure. Detection: no events for a period, a dashboard warning, or an alert on delivery failures. Recovery: fix the receiver, re-enable, replay the backlog, and verify.

## Incident runbook

**Detect:** alert on signature-failure spike, backlog age, dead-letter growth, `5xx` rate, or a payment paid at the gateway but pending locally.

**Triage:**

- Is the endpoint receiving at all?
- Are signatures failing (secret mismatch, body parsing) or is processing failing?
- Is the provider having an incident?
- Which event types and which window are affected?

**Contain:**

- Do not disable verification to "get events through".
- If the handler is corrupting state, pause the consumer rather than dropping events.
- Preserve raw events before changing code.

**Recover:**

- Fix, deploy, replay the window with idempotency on.
- Reconcile orders, ledger and entitlements.
- Repair duplicates with compensating entries, not by editing history silently.

**Communicate:** who is affected, what is pending, what has been repaired.

**Post-incident:** root cause, detection gap, and a test that would have caught it.

## Monitoring

Metrics and alerts:

- events received, processed, failed, dead-lettered, by type;
- processing latency and backlog age;
- signature failures;
- duplicate rate;
- reconciliation mismatches and unresolved age;
- endpoint delivery failures from the provider dashboard.

Logs: event ID, type, attempt, outcome, duration. Never the secret, signature or full body.

## Change safety

- Deploy handler changes behind a versioned consumer; keep old events processable.
- Rehearse replay in sandbox or with a scoped window.
- Do not change the API version on a live endpoint without testing event shapes.
- Rotate secrets with overlap and verify before revoking.
- Keep sandbox and live endpoints, secrets and queues separate.

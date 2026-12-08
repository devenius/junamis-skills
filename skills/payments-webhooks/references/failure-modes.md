# Payment webhook failure modes

## When to load this reference

Load when a payment event was missed, duplicated, forged, rejected, stuck or applied out of order, and you need a cause, a detection method and a recovery path.

## Detection and recovery

| Failure | Detection | Cause | Recovery |
|---|---|---|---|
| Forged event accepted | Side effect without a provider record | Missing or wrong verification | Verify before acting; rotate if the secret leaked; audit effects; add an invalid-signature test |
| Valid events rejected | `401` spike, provider delivery failures | Body parsed before verification, wrong secret, wrong mode | Verify raw bytes; check secret and mode; replay |
| Replay accepted | Same event applied twice | No timestamp check or no replay record | Enforce tolerance; store event IDs; make effects idempotent |
| Duplicate side effect | Two emails, credits or fulfillments | No unique event constraint, or non-idempotent effect | Add constraint and idempotent transition; compensate; replay safely |
| Event-level only | Two different events both apply | Guard keyed on event, not object state | Add state/version guard |
| Out-of-order regression | Paid order returns to pending | Older event applied last | Fetch current state; monotonic transitions; defer stale events |
| Missed event | Gateway paid, local pending | Endpoint disabled, deploy error, timeout | Reconcile via API/event list; replay window; verify |
| Handler timeout | Provider retries while work is slow | Synchronous slow work | Acknowledge and enqueue; process async |
| Unbounded retries | Queue grows, no dead letter | No bound or terminal state | Bound, dead-letter, alert, replay tool |
| Dead letter ignored | Silent loss | No owner or alert | Assign, alert, review SLA |
| Shared secret | One leak forges all endpoints | One secret for every endpoint | Per-endpoint secret; rotate |
| Test event in live | Sandbox payment changes production | Shared endpoint or storage | Separate endpoints, secrets, storage; mode tag |
| Amount mismatch | Event amount differs from order | Client-trusted price or currency bug | Recompute server-side; compare with provider; do not fulfill |
| Stale snapshot | Event data older than current object | Processing delay | Re-read the object before value transfer |
| Double credit on replay | Recovery repeats effects | Replay bypassed the idempotent path | Replay through the normal handler, preserving event ID |
| Version drift | Event shape changes after upgrade | Endpoint API version changed | Pin the endpoint version; test in sandbox; handle unknown fields |

## Verification failure triage

When valid events fail signature checks, in order:

1. Is the body raw? Log its length and a hash suffix, never the body.
2. Is the secret the endpoint's, for the correct mode?
3. Is the header the expected one? Log the header names only.
4. Is the timestamp within tolerance? Check the server clock.
5. Is the algorithm right? A SHA256 verifier against a SHA512 scheme never matches.
6. Is the provider signing with a new secret during rotation? Accept a set.

## Duplicate investigation

- Find the event ID and object ID.
- Check the dedupe store and the constraint.
- Check whether the effect has its own unique key.
- Check whether two different events describe the same change.
- Repair with a compensating action and an audit record; do not delete the evidence.

## Missed event investigation

- Compare orders pending locally with payments succeeded at the provider.
- Check endpoint status, delivery logs and the window.
- Replay the window chronologically with idempotency on.
- Reconcile after replay.
- Add an alert that compares pending age with provider state.

## Reporting

State the provider and mode, the affected event types and window, the evidence (event IDs, counts, no secrets), what was replayed or repaired, what remains, and the production actions the owner must perform. Never include the signing secret or full payload.

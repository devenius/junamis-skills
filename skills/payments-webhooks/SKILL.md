---
name: payments-webhooks
description: "Receive payment-gateway events without losing or double-applying money. Use when verifying Stripe, Paystack, Flutterwave or another gateway's webhook signature over the raw body, protecting against replay, making handlers idempotent, handling out-of-order or duplicate events, reconciling webhooks with polling and settlement reports, designing retries and dead letters, or responding to a missed or stuck payment event. Covers the payment-specific parts; general webhook contract design stays in api-design-webhooks."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: payments
  category: product-integrations
  kind: capability
---

# Payment webhooks

## Purpose and activation

Own the receiving side of payment events: prove the event is genuine, apply it at most once, survive duplicates and reordering, reconcile with the provider's API and settlement data, and recover when an event is missed. The deliverable is a verified, idempotent, reconcilable event pipeline with an operational runbook, not a single handler that marks an order paid.

Activate when:

- a payment gateway sends events and the handler trusts them without verification;
- the same `payment_intent.succeeded` or charge event is processed twice;
- an event arrives before the event it logically depends on;
- an order is paid at the gateway but not in your system, or the reverse;
- retries, dead letters or failed deliveries have no owner;
- a webhook secret is shared, unrotated or missing per mode;
- a refund, dispute or subscription event needs to update local state;
- an incident involves missed events, a disabled endpoint or a backlog.

The task belongs here when the question is **what a payment event means, whether it is authentic, and how local money state converges with the gateway**. Generic webhook contract questions belong to `api-design-webhooks`; the checkout state machine belongs to `payments-checkout`.

## When not to use

- **Designing a webhook contract from scratch, including signature scheme and SSRF for outbound deliveries.** Use `api-design-webhooks`; this skill applies the payment provider's scheme.
- **Checkout intent creation, pricing integrity and the state machine.** Use `payments-checkout`.
- **Subscriptions, invoices, dunning and refund policy.** Use `payments-billing`; this skill delivers the events reliably.
- **Provider selection, adapter shape or fees.** Use `payments-providers`.
- **Card-data scope, key storage and log redaction.** Use `payments-security`; this skill focuses on the event path.
- **A generic queue or broker problem unrelated to payments.** Use the message-queue or broker skill.
- **A live gateway outage.** Use `reliability-incident-response` and the provider's status page; this skill supplies the payment-specific recovery.

## Project discovery

Record evidence before changing a handler.

| Area | Evidence to collect |
|---|---|
| Provider and version | Gateway, API version pinned for the endpoint, SDK version, and whether events are snapshot or thin. |
| Signature scheme | Header name, algorithm, signed content, timestamp tolerance, secret per endpoint and mode. |
| Events subscribed | Event types, which are actually handled, and which are ignored. |
| Handler path | Route, raw-body handling, queue, worker, database writes and side effects. |
| Idempotency store | Table or key, uniqueness constraint, retention, and whether it survives worker restarts. |
| Ordering | Whether the provider guarantees any order; sequence or version fields; how stale events are handled. |
| Reconciliation | Polling job, settlement report, event list API, and who reviews mismatches. |
| Retries | Provider retry schedule, your own retry, dead-letter destination, replay tooling. |
| Modes | Sandbox and live endpoints, secrets and data separation. |
| Observability | Event ID and attempt logs, signature-failure alerts, backlog and dead-letter metrics. |
| Acceptance | Valid/invalid/stale/duplicate/out-of-order tests and a reconciliation that closes a gap. |

If the provider's scheme or ordering guarantee is unknown, read its documentation and record the date; do not invent headers or defaults.

## Workflow

1. **Capture the raw body.** Read the exact bytes before any JSON parser. A re-serialized body breaks the signature.
2. **Verify before parsing or acting.** Use the provider's library or documented algorithm, a constant-time compare, and the secret for the endpoint and mode. Reject with `401` and no detail.
3. **Enforce freshness.** Check the signed timestamp against a synchronized clock and the provider's tolerance. Reject stale events, but remember that a retry is re-signed with a new timestamp.
4. **Acknowledge fast, process durably.** Return `2xx` after validating and enqueueing, not after all business work. Keep processing time inside the retry window.
5. **Deduplicate on event ID.** Insert the event ID under a unique constraint before applying effects; a duplicate returns success without repeating side effects.
6. **Apply idempotent effects.** Even with an event-ID guard, use state transitions that are safe to repeat, because two different events can describe the same change.
7. **Do not trust arrival order.** Fetch current state from the provider when an event is ambiguous, and apply monotonic or version-guarded transitions.
8. **Reconcile.** Poll or list events for payments that are pending, compare with settlement reports, and repair mismatches. Webhooks are fast notification; reconciliation is correctness.
9. **Design retries and dead letters.** Bound your own retries, keep failures visible, alert, and provide scoped replay that preserves the event ID.
10. **Handle incidents.** Know how to find missed events, re-enable a disabled endpoint, replay a backlog, and avoid double-crediting during recovery.
11. **Verify.** Exercise a valid, an invalid, a stale, a duplicate and an out-of-order event, plus a reconciliation that fixes a deliberately dropped event.

### Provider signature facts (conditional)

Confirm against the detected provider and current docs before using:

| Provider | Header | Scheme | Freshness |
|---|---|---|---|
| Stripe | `Stripe-Signature` | `t` timestamp plus `v1` HMAC-SHA256 over `t.payload`; ignore other schemes | SDK default tolerance 5 minutes; retries re-signed |
| Paystack | `Paystack-Signature` | `t` plus `v1` keyed HMAC-SHA512 over `t.rawBody`; older `x-paystack-signature` is HMAC-SHA512 of the raw body | 300 seconds |
| Flutterwave v4 | `flutterwave-signature` | Base64 HMAC-SHA256 of the raw body, keyed with the secret hash | No timestamp in the scheme |
| Flutterwave v3 | `verif-hash` | The secret hash itself, not a signature | No timestamp |

These are documented behaviors at the check date, not universal defaults. The exact header, algorithm and tolerance are version-dependent.

## Correctness, security and operations

- **Raw body is mandatory.** Framework body parsers must run after the webhook route or be bypassed for it.
- **Authenticity before meaning.** Never parse and act on an unverified event, even to "look at the type".
- **At-least-once delivery.** Duplicates are normal. The event ID is stable across retries; the timestamp is not.
- **Event ID is not the object ID.** Different events can describe the same payment. Guard both the event and the state transition.
- **Money state is monotonic where possible.** A succeeded payment should not regress because an older `requires_action` event arrived late. Use the provider's authoritative object.
- **Fulfillment is a separate decision.** A signed event is evidence, not a command. Re-read the payment before granting value when the event is not authoritative enough.
- **Amount and currency are re-checked.** Compare the event's amount and currency with the order, and compare with the provider's API.
- **Secrets per endpoint and mode.** Rotate with overlap; accept any active signature during rotation.
- **Respond correctly.** `2xx` stops retries; `4xx` may or may not; a timeout means the provider may retry even if you processed it.
- **Reconciliation is not optional.** Webhooks can be missed, endpoints disabled, or deployments broken. A polling or settlement check closes the gap.
- **Version-dependent.** Event shapes follow the endpoint's API version. Pin and record it.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| No signature check | Forged event fulfills an order | Verify before acting; add an invalid-signature test |
| Parsed body | Valid events fail verification | Verify raw bytes; reorder middleware |
| Non-constant compare | Timing side channel | Use the platform's constant-time function |
| No timestamp check | Captured event replays | Enforce tolerance; keep a replay record |
| Duplicate processing | Two credits, emails or fulfillments | Unique event-ID constraint plus idempotent transition |
| Event-only guard | Two events for one change both apply | Guard the state transition too |
| Order assumption | Older event overwrites newer state | Fetch current state; version or monotonic transition |
| Missed event | Gateway paid, order pending | Reconcile via API/event list; replay; repair |
| Disabled endpoint | No events for a period | Detect, re-enable, replay the backlog |
| Unbounded retry | Queue grows, no dead letter | Bound retries, dead-letter, alert, replay tool |
| Shared secret | One leak forges all events | Per-endpoint secret, rotate |
| Test event in live | Sandbox event changes production | Separate endpoints, secrets and storage; mode tag |
| Handler timeout | Provider retries while work is slow | Acknowledge then process async |
| Blind replay | Recovery double-credits | Replay preserves event ID and uses idempotent effects |

For an incident, establish the window, list affected event IDs, reconcile against the provider, repair with idempotent operations, and record what was replayed.

## Verification and completion criteria

Run the project's checks and distinguish **passed**, **failed** and **not run**:

- **Valid signature:** a correctly signed event is accepted.
- **Invalid signature:** missing, malformed or wrong signature returns `401` without internal detail.
- **Stale timestamp:** outside the tolerance is rejected; inside is accepted.
- **Raw body:** a re-serialized body fails, proving the verifier uses raw bytes.
- **Duplicate:** the same event delivered twice produces one effect.
- **Distinct events, same object:** two events for one payment do not double-apply.
- **Out of order:** a late older event does not regress state.
- **Reconciliation:** a deliberately dropped event is found and repaired from the provider.
- **Retry and dead letter:** failures are visible, alerted and replayable.
- **Rotation:** old and new secrets verify during overlap; a revoked secret fails.
- **Mode isolation:** a sandbox event cannot mutate live data.
- **Logging:** signatures, secrets and full bodies are absent.

Complete when verification is raw-body and constant-time, freshness is enforced, effects are idempotent at both event and state level, ordering is handled explicitly, reconciliation closes gaps, retries and dead letters are bounded and visible, and recovery has been rehearsed. A handler that returns `200` on a forged event is not complete.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- `payments` — family entry point for a broad payment review.
- `api-design-webhooks` — the generic webhook contract, signature design, retries and SSRF.
- `payments-checkout` — intent lifecycle and pricing integrity that the events describe.
- `payments-billing` — subscription, invoice, refund and dispute events.
- `payments-providers` — gateway choice and adapter boundary.
- `payments-security` — PCI scope, key handling and redaction around the event path.
- `backend-background-work`, `backend-resilience` — durable queueing, retries, dead letters and idempotent consumers.
- `database-transactions` — the unique constraint and transaction that make deduplication durable.
- `api-design-webhooks` plus `testing` and `observability-logging` for contract tests and delivery telemetry.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to payment webhooks at this time. Use the detected provider's documentation and the primary sources below; first-party fallback is this skill, `api-design-webhooks` and `backend-background-work`.

## Sources

- Stripe, *Receive Stripe events in your webhook endpoint* (signature, raw body, retries, ordering). https://docs.stripe.com/webhooks — checked 2026-12-08.
- Stripe, *How events work* (thin versus snapshot, retries, ordering). https://docs.stripe.com/events/how-events-work — checked 2026-12-08.
- Stripe, *Payment status updates*. https://docs.stripe.com/payments/payment-intents/verifying-status — checked 2026-12-08.
- Paystack, *Webhooks* (signature headers, 300-second window, retry schedule). https://paystack.com/docs/payments/webhooks/ — checked 2026-12-08.
- Flutterwave, *Webhooks* v4 (signature, timeout, retries). https://developer.flutterwave.com/v4/docs/webhooks — checked 2026-12-08.
- Flutterwave, *Webhooks* (v3 `verif-hash`). https://developer.flutterwave.com/docs/webhooks — checked 2026-12-08.
- RFC 2104, *HMAC*, February 1997. https://www.rfc-editor.org/rfc/rfc2104.html — checked 2026-12-08.
- OWASP, *Webhook Security Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Webhook_Security_Cheat_Sheet.html — checked 2026-12-08.

Provider schemes and event payloads change with API versions. Confirm against the detected endpoint and documentation. The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Signatures](references/signatures.md) | Implementing or reviewing raw-body verification, timestamp tolerance, rotation or provider-specific schemes |
| [Processing](references/processing.md) | Designing idempotency, handling duplicates and out-of-order events, or reconciling with polling and settlement |
| [Operations](references/operations.md) | Planning retries, dead letters, replay, backlog recovery or an incident runbook |
| [Failure modes](references/failure-modes.md) | A missed, duplicated, forged or stuck payment event needs a cause and recovery |
| [Sources](references/sources.md) | Checking the exact provider URL, scheme or date behind a claim |

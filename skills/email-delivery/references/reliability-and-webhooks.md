# Reliability and webhooks

## When to load this reference

Load when a send is duplicated, lost, stuck or ambiguously accepted; when designing attachments; or when provider events must become trustworthy application state. Queue ownership, suppression and failover belong to `email-operations`; this reference covers the provider-facing mechanics.

## Retry budget

| Parameter | Decision to record |
|---|---|
| Attempt limit | Per message and per stream |
| Elapsed limit | Total time before terminal failure |
| Backoff | Exponential with jitter |
| Timeout | Shorter than the caller's deadline |
| Retry owner | Application, provider, or both, with no double counting |
| Ambiguous outcome | Reconciliation method before a resend |
| Terminal state | Where the failure is visible and who triages it |

The provider may retry recipient-level deferrals internally. Application retries are for the provider call, not for a message the provider already accepted.

## Duplicate prevention

Three identifiers, three jobs:

| Identifier | Scope | Use |
|---|---|---|
| Business event key | One logical business action | Idempotency and ledger uniqueness |
| Message id | One rendered message | Correlation and provider lookup |
| Provider event id | One event emission | Webhook dedupe |

A duplicate can arise from:

- the business event being consumed twice;
- the application retrying after a timeout;
- the provider retrying internally;
- the webhook being delivered more than once;
- a manual replay.

Each path needs its own guard. A single `sent` boolean is not enough.

## Ambiguous timeout procedure

1. Look up the business event and recipient in the send ledger.
2. If a provider message id exists, query the provider for its state.
3. If the provider supports an idempotency key, resubmit with the same key and accept the duplicate response.
4. If neither exists, decide explicitly: resend and risk a duplicate, or fail and require a human. Record the choice.
5. Never delete the ledger entry to "clean up" before the provider's dedupe window has passed.

## Attachments

| Control | Rule |
|---|---|
| Type | Allowlist by business need; verify content, not just extension |
| Size | Enforce before submit; read the provider's limit for the plan |
| Count | Bound per message |
| Generation | Server-side from trusted templates or stored files |
| Filename | ASCII-safe, no path traversal, no user-controlled separators |
| Disposition | `attachment` for files, `inline` only for reviewed images |
| Scanning | Malware scan; quarantine on failure |
| Encryption | Do not send password-protected archives; use a link or a separate channel |
| Retention | Store the artifact under the data policy, not forever in an event log |
| Logging | Record hash and scan result, not the content |

If the business need is a document delivery, a short-lived authenticated link is usually safer and easier to revoke than an attachment.

## Webhook contract

For each provider event define:

- event type and version;
- stable event id;
- occurrence time and ingestion time;
- message correlation id;
- recipient and stream;
- authenticity mechanism;
- retry and replay behavior;
- ordering guarantee, or its absence;
- the application's dedupe window;
- the terminal state it may cause.

Events are at-least-once in practice. A duplicate `delivered` or `bounce` must be harmless.

## Authenticity

| Mechanism | Verify | Do not |
|---|---|---|
| HMAC signature | Raw body, timestamp, constant-time compare, freshness window | Parse and re-serialize before verifying |
| Basic auth | TLS, credential rotation, IP restriction where offered | Put the credential in logs or client code |
| OAuth token | Issuer, audience, expiry, scope | Accept a token from another audience |
| IP allowlist | Actual peer or trusted proxy chain | Trust a client-supplied forwarding header |
| Mutual TLS | Client certificate chain and identity | Disable verification to make it work |

Provider behavior differs. Postmark documents no HMAC signing and recommends basic authentication plus IP allowlisting. SendGrid documents signed webhooks and a per-event id. Resend documents request verification. Discover the detected provider's actual mechanism; do not copy another provider's pattern.

## Ordering and state

- Do not assume events arrive in occurrence order.
- Store the event time and type, then apply a monotonic rule or fetch current provider state.
- A late `delivered` must not overwrite a later `bounced` or `complained` state.
- A `deferred` event is not a failure; it is a temporary state with a later outcome.
- A complaint is a strong signal that should suppress the applicable stream even if a delivery event also exists.
- Keep raw events long enough to reconstruct a dispute, subject to PII retention.

## Replay

Replay is a privileged operation:

1. Name the environment, provider and event filter.
2. Dry-run and count the affected messages and recipients.
3. Confirm idempotency and suppression behavior.
4. Require authorization from the stream owner.
5. Replay into a queue, not directly into side effects.
6. Record the replay id, operator, filter and result.

Never replay production events into a test environment with real recipient data.

## Verification drills

| Drill | Expected result |
|---|---|
| Duplicate provider event | One state transition, one suppression write at most |
| Ambiguous timeout | No duplicate send, or a documented accepted duplicate |
| Invalid signature | Rejected before parsing, no state change |
| Stale timestamp | Rejected within the configured window |
| Out-of-order delivered/bounce | Final state reflects the later event, not arrival order |
| Oversized attachment | Rejected before provider submit |
| Provider `429` | Backoff with jitter, no retry storm |
| Replay of one event | Same idempotent outcome and an audit record |

## Sources

- RFC 5321, *SMTP*, October 2008 — reply codes and delivery semantics. https://www.rfc-editor.org/rfc/rfc5321.html — accessed 2026-12-08.
- RFC 9110, *HTTP Semantics*, June 2022 — status codes and `Retry-After`. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-08.
- RFC 6376, *DKIM*, September 2011 — signature survival across relays. https://www.rfc-editor.org/rfc/rfc6376.html — accessed 2026-12-08.
- Twilio SendGrid, *Event Webhook Reference*, modified 2026-11-05 — `sg_event_id` and event types. https://www.twilio.com/docs/sendgrid/for-developers/tracking-events/event — accessed 2026-12-08.
- Postmark, *Webhooks overview*, living page — retry classes, no HMAC signature, basic auth and IP allowlist, duplicate guidance. https://postmarkapp.com/developer/webhooks/webhooks-overview — accessed 2026-12-08.
- Resend, *Webhooks*, living page — verification and replay. https://resend.com/docs/dashboard/webhooks/introduction — accessed 2026-12-08.

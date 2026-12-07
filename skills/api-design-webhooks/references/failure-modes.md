# Webhook failure modes

## When to load this reference

Load when a webhook is forged, replayed, duplicated, delivered out of order, silently dropped or used to reach an internal address. Each row names the evidence to collect before changing the signature scheme, retry policy or receiver.

## Diagnostic table

| Failure | Symptom | Evidence to collect | Recovery |
|---|---|---|---|
| No signature check | A forged event triggers fulfillment or access | Handler code path before parsing; an unsigned test delivery | Verify every delivery first; add an invalid-signature test |
| Body-only signature | A captured delivery replays successfully | Signed fields; presence of a timestamp and event ID | Sign ID, timestamp and raw body; enforce freshness |
| Re-serialized body | Valid deliveries fail verification | Whether the handler parses then re-serializes before verifying | Verify the raw bytes; parse only after verification |
| Non-constant compare | Timing differences or a signing oracle | Comparison function used | Use a constant-time comparison from the crypto library |
| Wrong secret | Every delivery fails after a rotation or deploy | Secret ID/version per endpoint; last successful verify time | Load the correct per-endpoint secret; test overlap |
| Shared secret | One leaked secret can forge other customers' events | Secret-per-endpoint design and storage | Rotate to per-endpoint secrets; revoke the shared one |
| Timestamp ignored | A stale captured request is accepted | Tolerance config and clock source | Enforce a short tolerance with a synchronized clock |
| Tolerance too wide | Replay window is hours long | Configured window | Reduce to the product's tolerance; document it |
| Duplicate processing | Two charges, emails or records | Event ID handling; idempotency store; attempt count | Deduplicate on event ID across the retry horizon; make effects idempotent |
| Timestamp used as key | Every retry is processed again | Idempotency key choice | Use the stable event ID; keep attempt time for freshness only |
| Replay cache too short | A days-later retry is treated as new | Cache retention vs retry schedule | Keep a durable processing record for the whole retry horizon |
| Order assumption | Older event overwrites newer state | Sequence/version fields; arrival order; applied state | Apply only newer versions, or fetch current state before applying |
| Missing event | State never reaches the expected value | Delivery log, dead-letter, provider replay list | Reconcile with the provider; replay the missing event; fix the schedule |
| Unbounded retry | Queue grows; an endpoint is retried forever | Retry count, age, per-endpoint backlog | Bounded schedule, jitter, disable policy, dead-letter |
| Synchronized retries | A provider outage produces a retry storm | Delay distribution and jitter | Add random jitter and cap concurrency |
| Redirect followed | Delivery lands on an unexpected host | `Location` handling | Treat `3xx` as failure; never follow |
| `410` ignored | Events continue to a receiver that opted out | Status handling for `410` | Disable the endpoint and stop sending |
| `429` ignored | Repeated throttling escalates to a block | `Retry-After` handling | Back off and honour the header |
| SSRF | Worker reaches an internal service or metadata endpoint | Resolved IP, connect target, redirect policy, egress network | Validate and pin a public IP, block non-public ranges, isolate egress |
| DNS rebinding | A public name resolves private at connect time | Validation and connection lookups | Resolve once, validate, connect to the exact IP with the original hostname |
| Unverified endpoint | Events go to an unconfirmed URL | Registration and challenge state | Require ownership verification before delivery |
| Slow acknowledgement | Provider retries while work runs inline | Handler duration vs delivery timeout | Acknowledge after durable enqueue; move slow work to a worker |
| Oversized payload | Memory spike or rejected delivery | Size limit and payload size | Bound body size; send thin events or links |
| Secret in logs | A leaked secret appears in log storage | Log fields and redaction rules | Redact secrets and signatures; rotate the exposed secret |
| Dead-letter black hole | Failed events disappear | Dead-letter store, alerting and replay tooling | Make failures visible and replayable; alert on growth |

## Signature triage

| Observed | First question | Common cause |
|---|---|---|
| `401` on every delivery | Did the secret or endpoint ID change? | Wrong secret version, wrong endpoint, shared-secret migration |
| `401` on some deliveries | Are multiple secrets in play? | Rotation overlap not accepted, or one signature scheme only |
| Valid locally, fails in production | Is the raw body the same? | Proxy body rewrite, JSON re-serialization, encoding change |
| Fails only on retries | Is the attempt timestamp being used as the ID? | Wrong idempotency key; timestamp changed |
| Fails after a deploy | Did the body limit or parser change? | Truncated body, different content type, middleware consumed the stream |
| Passes with a test tool, fails with real traffic | Is the verification library reading the same header? | Header case, multiple values, whitespace splitting |

If the receiver cannot say which of these applies, the signature contract is underspecified. Write down the scheme, signed fields, header names, secret format and tolerance before changing code.

## Review checklist

- Signature verification runs on raw bytes before parsing and before any side effect.
- The signed content includes the event ID, delivery timestamp and payload.
- Comparison is constant time; only expected schemes are accepted.
- The timestamp tolerance is short and the clock is synchronized.
- Event IDs are stable across retries and used as the idempotency key.
- A durable processing record covers the full retry horizon, not only the replay cache.
- Ordering guarantees are documented; stale events cannot overwrite newer state.
- Retries are bounded, jittered and multi-day; success is `2xx`; redirects fail.
- `410` disables, `429` backs off, and the dead-letter path is visible and replayable.
- Secrets are per endpoint, rotated with overlap, and redacted from logs.
- Endpoint ownership is verified before delivery.
- SSRF checks cover scheme, both address families, metadata endpoints, DNS pinning, redirects and egress isolation.

## Recovery order

1. Stop the harm: disable the endpoint or the event type, revoke a leaked secret, or block the offending URL.
2. Preserve evidence: the event ID, attempt, headers (redacted), raw body hash, response status, endpoint resolution and delivery log.
3. Classify: authenticity, freshness/duplicate, ordering, delivery/retry, endpoint/SSRF or secret handling.
4. Apply the smallest contract fix; do not widen a replay window to make a test pass.
5. Add a regression test: invalid signature, stale timestamp, duplicate ID, out-of-order event, retry exhaustion or the SSRF list.
6. Re-run the delivery and security checks; record what was not exercised.

## Sources

- Standard Webhooks, *Standard Webhooks Specification*, version 1.0.0 (signature, headers, replay, retries, secret rotation, SSRF). https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md — accessed 2026-12-07.
- RFC 2104, *HMAC: Keyed-Hashing for Message Authentication*, February 1997. https://www.rfc-editor.org/rfc/rfc2104.html — accessed 2026-12-07.
- RFC 9110, *HTTP Semantics*, June 2022 (statuses, redirects, methods). https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 6585, *Additional HTTP Status Codes*, April 2012 (`429`, `Retry-After`). https://www.rfc-editor.org/rfc/rfc6585.html — accessed 2026-12-07.
- OWASP, *Webhook Security Cheat Sheet*, accessed 2026-12-07. https://cheatsheetseries.owasp.org/cheatsheets/Webhook_Security_Cheat_Sheet.html
- OWASP, *Server-Side Request Forgery Prevention Cheat Sheet*, accessed 2026-12-07. https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html
- OWASP, *Secrets Management Cheat Sheet*, accessed 2026-12-07. https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html

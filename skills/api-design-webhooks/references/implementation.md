# Webhook implementation guide

## When to load this reference

Load when the contract is already a webhook and you must produce the event envelope, signature scheme, verification, replay, retry, rotation, endpoint-verification and SSRF rules before a receiver is written.

## 1. Event envelope

| Field | Purpose | Rule |
|---|---|---|
| `type` | Selects the payload schema | Hierarchical, full-stop delimited, `[a-zA-Z0-9_]` identifiers, e.g. `invoice.paid` |
| `timestamp` | When the event occurred | ISO 8601; not the delivery attempt time |
| `data` | Event payload | Full or thin; schema documented and versioned |
| Event ID | Idempotency key | Stable across retries; opaque, non-guessable, no `.` if it is concatenated into the signature |
| Attempt timestamp | Replay protection | Unix seconds; changes on every retry; signed but not the event time |

Thin versus full payloads:

- A **full** payload carries object state, so the consumer needs no follow-up call; it is easier to consume but leaks more and grows stale.
- A **thin** payload carries identifiers and the change; it reduces size and exposure, but the consumer must fetch current state through an authorized read.
- Document the choice per event type. Thin is easier to make future-proof; full is easier to consume. Keep payloads small (roughly under 20 KB) and link large assets.

## 2. Signature scheme

A secure scheme authenticates the payload **and** the metadata that prevents replay.

| Component | Standard Webhooks symmetric default |
|---|---|
| Algorithm | HMAC-SHA256 |
| Signed content | `msg_id.timestamp.payload` |
| Secret | Random 24–64 bytes, base64 encoded with a `whsec_` prefix |
| Signature serialization | `v1,<base64 HMAC>` |
| Header names | `webhook-id`, `webhook-timestamp`, `webhook-signature` |
| Multiple signatures | Space-delimited list, one per active secret |

The header is a list, not one value, so rotation can sign with old and new secrets together. Accept the delivery if any listed signature verifies with a trusted active secret. An asymmetric variant signs `endpoint_id.msg_id.timestamp.payload` with Ed25519 (`v2a`) and can keep the private key in a KMS or HSM.

Sign the exact bytes sent: minify once, sign those bytes, send those bytes. Parsing and re-serializing can change whitespace, key order or unicode escaping and invalidate the signature.

## 3. Verification contract

```text
on POST:
  raw = read_body_bytes()                  # before parsing
  id = header("webhook-id")
  ts = integer(header("webhook-timestamp"))
  sigs = split(header("webhook-signature"))

  reject if id is missing or contains "."
  reject if ts is outside now - tolerance .. now + tolerance
  reject if no signature uses an accepted scheme

  signed = id + "." + ts + "." + raw
  expected = HMAC-SHA256(secret, signed)
  accept if any sig equals expected in constant time
  reject otherwise with 401 and no detail
```

Rules:

- Verify raw bytes before JSON parsing, schema validation or any side effect.
- Use a constant-time comparison (`hmac.compare_digest`, `crypto.timingSafeEqual` or equivalent). Ordinary equality can leak timing and create a signing oracle.
- Accept only expected schemes, and return `401` with a generic body for missing, invalid or stale signatures; do not reveal which check failed.
- During rotation accept any signature matching any active secret; do not require all to match. A body-only provider signature proves integrity but not freshness, so follow its protocol and add idempotency downstream.

## 4. Replay and duplicates

| Control | Purpose | Default |
|---|---|---|
| Timestamp tolerance | Reject a stale captured delivery | Five minutes, with an NTP-synchronized clock |
| Replay cache | Stop the same delivery inside the window | Keep event IDs for at least twice the tolerance (ten minutes for a five-minute window) |
| Durable processing record | Stop duplicates across the whole retry period | Persist event ID with processing state; retain for the maximum retry horizon |
| Idempotency key | Make the side effect safe | Event ID, with a unique constraint or transactional insert |

The replay cache is short-lived; the durable processing record covers retries days later. Neither replaces idempotent downstream effects. Never use the attempt timestamp as the idempotency key.

## 5. Ordering

- Most providers do not guarantee global order. State the guarantee per event type, not per API.
- With a per-subject sequence or version, store it and apply only a newer value; a late older event is ignored or used only to detect a gap.
- Without a sequence, make processing order-independent: fetch current state before applying, or model the event as a fact rather than a delta. Timestamps alone are a weak signal because of skew, retries and batching.

## 6. Retry, backoff and dead-letter

| Attempt | Delay | Time since first attempt |
|---|---|---|
| 1 | immediate | 00:00:00 |
| 2 | 5 seconds | 00:00:05 |
| 3 | 5 minutes | 00:05:05 |
| 4 | 30 minutes | 00:35:05 |
| 5 | 2 hours | 02:35:05 |
| 6 | 5 hours | 07:35:05 |

This is an example from the Standard Webhooks specification; keep the multi-day, exponential, jittered shape and choose values with your consumers.

Delivery rules:

- Add random jitter to every delay so failures do not synchronize into a retry storm.
- Use a short request timeout (roughly 15–30 seconds is common) and acknowledge only after validation and durable enqueue.
- Success is `2xx` only. Do not follow redirects; treat `3xx` as failure. `410` disables the endpoint; `429`/`503` honour `Retry-After`.
- After sustained failure, notify the consumer by another channel, then disable the endpoint. Keep the event visible and replayable.
- A dead-letter record includes the event, endpoint, last response and attempt count. Manual replay preserves the event ID. Cap concurrency per endpoint so one slow consumer does not starve others.

## 7. Secret rotation

| Step | Provider | Consumer |
|---|---|---|
| 1. Generate | Create a new random secret for the endpoint | — |
| 2. Dual sign | Sign each delivery with every active secret; send all signatures | — |
| 3. Load | — | Add the new secret to the trusted set; keep the old one |
| 4. Adopt | Wait until deliveries are verified with the new secret | Accept any matching signature |
| 5. Revoke | Remove the old secret after the overlap | Stop accepting the revoked secret |
| 6. Compromise | Revoke immediately and replace; do not rely on the overlap | Reject the revoked secret at once |

Keep one symmetric secret per endpoint; asymmetric key pairs may be shared per environment. A shared symmetric secret means one leak forges every customer's events. Store secrets in a secrets manager, inject at runtime and redact logs. A suspected compromise revokes immediately instead of using the graceful overlap.

## 8. Endpoint verification

Before delivering events, confirm that the registered URL belongs to the consumer and holds the expected secret.

- Send a signed challenge or nonce and require the consumer to echo it; do not enable delivery until it succeeds.
- Re-verify after an ownership change or a long disable period. Standard Webhooks defines an endpoint-verification extension; use it when both sides support it, otherwise document your own.

## 9. SSRF controls

| Control | Rule |
|---|---|
| Scheme | `https` only |
| Address family | Resolve `A` and `AAAA`; validate every result |
| Destination | Reject loopback, private, link-local, multicast and other non-globally-reachable addresses |
| Metadata | Explicitly block `169.254.169.254`, `fd00:ec2::254`, `metadata.google.internal` and equivalent endpoints |
| DNS rebinding | Resolve once, validate the IP, and connect to that exact IP while preserving the hostname for `Host`, SNI and certificate verification |
| Redirects | Disable, or re-apply every check to the redirect target; the default is to treat `3xx` as failure |
| Egress | Run delivery workers or a proxy in a segment that cannot reach internal services |
| Registration | Validate at registration and again at delivery; a hostname's resolution can change |

Deny-lists are bypass-prone; prefer allow-lists. When a deny-list is unavoidable, normalize the address and include IPv6 and mapped forms. Test `http://`, loopback, private ranges, `169.254.169.254`, IPv6 link-local and a private DNS answer.

## Sources

- Standard Webhooks, *Standard Webhooks Specification*, version 1.0.0. https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md — accessed 2026-12-07.
- RFC 2104, *HMAC: Keyed-Hashing for Message Authentication*, February 1997. https://www.rfc-editor.org/rfc/rfc2104.html — accessed 2026-12-07.
- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 6585, *Additional HTTP Status Codes*, April 2012. https://www.rfc-editor.org/rfc/rfc6585.html — accessed 2026-12-07.
- OWASP, *Webhook Security Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Webhook_Security_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Server-Side Request Forgery Prevention Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html — accessed 2026-12-07.

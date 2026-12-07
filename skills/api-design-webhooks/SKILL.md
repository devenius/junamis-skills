---
name: api-design-webhooks
description: "Use when designing or reviewing a webhook integration: choosing an event payload and event-ID model, verifying HMAC signatures over the raw body with a timestamp window, stopping replays and duplicate processing, defining ordering and retry/backoff, dead-letter and replay handling, rotating per-endpoint secrets, verifying endpoint ownership, and blocking SSRF from callback URLs. Designs the provider and consumer contract; it does not implement the receiving server."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: api-design
  category: product-integrations
  kind: capability
---

# Webhook API design

## Purpose and activation

Design the contract for provider-initiated HTTP callbacks: what event is delivered, how the receiver proves it is genuine, how duplicates and replays are suppressed, how delivery is retried, and how a callback URL is kept from becoming an SSRF primitive. The deliverable is an event and delivery contract plus a verification and retry policy, not a receiver implementation.

Activate when:

- a provider must notify subscribers after an event, rather than answer a synchronous request;
- a subscriber receives webhooks and nobody can say which signature scheme or raw body is verified;
- the same event is processed twice after a retry or a redelivery;
- an attacker can replay a captured delivery because the timestamp is absent or unchecked;
- a delivery worker can be pointed at an internal address or a cloud metadata endpoint;
- a signing secret is shared across endpoints or has no rotation procedure;
- retries are unbounded, unjittered, or silently drop events after a few attempts;
- event order is assumed but the provider gives no ordering guarantee.

The task belongs here when the question is **what a webhook event and delivery promise are, and what a receiver must check**. It does not belong here when the question is how a framework reads the raw body, queues the work or stores the event.

## When not to use

- **Receiving-server implementation.** Raw-body handling, route design, queues and worker mechanics belong to `backend-http-api`, `backend-background-work` and the framework skill; this skill specifies the checks and the contract.
- **Synchronous request/response or a query API.** Use `api-design-rest`; a webhook is not a substitute for an API the consumer can call.
- **Event-bus or message-queue design.** Use `backend-background-work` and the queue's guidance; a webhook is an HTTP delivery channel, not an internal broker.
- **Choosing an API style.** Use `api-design` when the interaction style is still open.
- **Compatibility and retirement of event schemas.** Use `api-design-versioning`; this skill supplies the event version and change rules.
- **Secrets storage and incident response.** Use `security`, `backend-configuration` and the secrets guidance; this skill defines rotation behaviour.
- **Authorization policy for the provider's own API.** Use `security` and authentication skills.
- **A live delivery outage or provider incident.** Stabilize with `reliability` and the provider's status process; resume design work after recovery.

## Project discovery

Record evidence before choosing a signature scheme or a retry policy.

| Area | Evidence to collect |
|---|---|
| Role | Is the team the provider, the consumer, or both? Which side owns the contract? |
| Provider format | Existing signature scheme, headers, timestamp unit, event ID, secret format and payload envelope. |
| Event catalogue | Event types, payload shape, thin versus full data, schema source, versioning and deprecation. |
| Consumers | Endpoints, expected volume, latency tolerance, ability to verify, and which cannot change. |
| Delivery | Retry schedule, backoff, jitter, timeout, success definition, disable policy and manual replay. |
| Duplicates and order | Event-ID stability, timestamp semantics, sequence or version fields, documented ordering guarantees. |
| Signing | Algorithm, key length and storage, per-endpoint or shared secret, rotation and overlap, verification library. |
| Endpoint management | Registration, ownership verification, URL validation, HTTPS policy, redirect policy, static egress IPs. |
| Security boundary | Egress network, proxy, metadata endpoints, rate limits, payload size, content type and schema validation. |
| Observability | Delivery logs, event and attempt IDs, signature-failure alerts, dead-letter visibility and replay tooling. |
| Acceptance | Valid, invalid, stale, duplicate, out-of-order, retry, rotation and SSRF test cases that prove completion. |

If the provider's actual signature format or ordering guarantee is unknown, do not invent one. Read the provider's documented verification scheme and record its date.

## Workflow

1. **Define the event contract.** Name the event type, the event ID (stable across retries), the event occurrence time, the delivery attempt time, the schema version and the data. Choose thin or full payloads deliberately.
2. **Fix the delivery envelope.** Method `POST`, JSON body, the provider's headers, a bounded payload and an explicit success status. Decide whether the receiver acknowledges before or after durable work.
3. **Choose the signature scheme.** Prefer an authenticated scheme that covers the event ID, delivery timestamp and raw body. Standard Webhooks is a sound default; use the provider's scheme where one already exists.
4. **Specify verification.** Verify the raw bytes before parsing, use a constant-time comparison, accept any signature during rotation, and reject an unknown algorithm or scheme. Return `401` without detail.
5. **Set replay protection.** Enforce a timestamp tolerance against a synchronized clock, carry a stable event ID, keep a replay cache for at least twice the tolerance, and persist a processing record across the retry window.
6. **Define ordering.** State whether order is global, per subject, or not guaranteed. Use a sequence or version when the provider supplies one; otherwise make processing idempotent and order-independent, and fetch current state before applying stale events.
7. **Design retries.** Use bounded exponential backoff with jitter, a multi-day schedule, a delivery timeout, `2xx` as success, `410` as stop, and `429`/`Retry-After` as throttle. Treat redirects as failures.
8. **Design dead-letter and replay.** Keep undeliverable events visible, alert on the dead-letter path, and support a scoped manual replay that preserves the event ID.
9. **Rotate secrets safely.** Keep one symmetric secret per endpoint; asymmetric key pairs may be shared per environment. Sign with every active secret during overlap, accept any matching signature, revoke the old secret after adoption, and revoke immediately on compromise.
10. **Verify the endpoint and block SSRF.** Confirm ownership before delivery, allow `https`, resolve and pin the destination, block non-public and metadata addresses, disable redirects, and isolate delivery egress.
11. **Verify and report.** Exercise valid/invalid/stale/duplicate signatures, retry and dead-letter paths, rotation overlap and the SSRF list. Distinguish passed, failed and not run.

### Signature and header contract

| Element | Standard Webhooks default | Contract rule |
|---|---|---|
| Signed content | `msg_id.timestamp.payload` | Concatenate the exact event ID, delivery timestamp and raw body with `.` delimiters |
| Algorithm | HMAC-SHA256, identifier `v1` | Never accept an undocumented algorithm or downgrade |
| Secret | Random 24–64 bytes, base64 with `whsec_` prefix | One per endpoint; store in a secrets manager |
| Event ID header | `webhook-id` | Stable across retries; use as the idempotency key |
| Timestamp header | `webhook-timestamp` (Unix seconds) | Fresh per attempt; enforce a tolerance window |
| Signature header | `webhook-signature` | Space-delimited list; accept if any trusted signature matches |
| Body | JSON in the HTTP body | Verify the raw bytes, then parse; never re-serialize before verification |

### Retry and failure contract

| Response or event | Meaning | Action |
|---|---|---|
| `2xx` | Delivered | Stop retrying; record success |
| `3xx` | Redirect | Treat as failure; never follow to a new host |
| `400`, `401`, `403`, `404`, `422` | Receiver rejected or misconfigured | Retry schedule may continue, but alert on persistent failure |
| `410 Gone` | Receiver no longer wants events | Disable the endpoint; stop sending |
| `429` | Rate limited | Back off, honour `Retry-After` |
| `502`, `503`, `504` | Receiver or gateway under load | Back off and retry with jitter |
| Timeout | No acknowledgement | Treat as failure; the receiver may still have processed it |
| Repeated failure over days | Endpoint unhealthy | Notify the owner by another channel, then disable |

## Correctness, security, performance and operability

### Correctness

- The event ID identifies the event, not the attempt. It stays constant through retries; the delivery timestamp changes per attempt and is part of the signed content.
- Sign the bytes that are sent. Parsing and re-serializing JSON can change whitespace or ordering and invalidate the signature.
- Delivery is at-least-once. Every receiver must assume duplicates; a duplicate that was already processed returns success without repeating side effects.
- Order is not implied by arrival. When the provider exposes a sequence or version, apply it and discard or defer stale events; when it does not, read current state.
- A `2xx` means accepted for processing, not necessarily applied. Acknowledge after validation and durable enqueue, and keep the retry window longer than the processing time.
- A retry reuses the event ID but not the timestamp; a verifier that caches only the timestamp will reject a legitimate retry.

### Security

- Verify the signature before parsing or acting. Use a constant-time comparison; never `==` or a string compare that leaks timing.
- Authenticate the timestamp and the event ID as part of the signed content. A body-only signature does not stop replay of a captured delivery.
- Enforce a short timestamp tolerance (five minutes is a common default) and keep the clock synchronized. Too wide a window weakens replay protection; too narrow causes false rejections.
- Keep a replay cache for at least twice the tolerance and a separate durable processing record for the whole retry period. The cache is not the idempotency store.
- One signing secret per endpoint. A shared secret lets one leak forge deliveries to every customer; a per-endpoint secret limits the blast radius.
- Accept multiple signatures during rotation and accept any match. Reject a signature that is valid only under a revoked secret.
- An endpoint URL supplied by a customer is an outbound request primitive. Allow `https` only, reject non-public and metadata addresses at connect time, disable redirects, and isolate delivery egress from internal services.
- Treat the payload as untrusted even when signed. Enforce a size limit, validate the schema, and use parameterized queries and output encoding downstream.

### Performance and operability

- Use exponential backoff with jitter. Without jitter, a provider outage synchronizes every retry into a new thundering herd.
- Keep the delivery timeout short enough to free workers (roughly 15–30 seconds is a common recommendation) and do the slow work asynchronously.
- Keep payloads small; under roughly 20 KB is a common recommendation. Send a link or a thin event for large data.
- Rate-limit delivery per endpoint and cap concurrent attempts. A single slow endpoint must not starve the rest.
- Log the event ID, attempt, endpoint ID, response status and latency. Never log the full body, signing secret or signature header.
- Alert on signature-failure spikes, sustained 4xx/5xx, dead-letter growth and deliveries from unexpected source ranges.
- Provide a manual replay path and a visible failure list; an un-replayable dead letter is data loss for the consumer.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Missing signature check | A forged event triggers a side effect | Verify on every delivery before parsing; add an invalid-signature test |
| Body-only signature | A captured request replays successfully | Sign event ID, timestamp and raw body; enforce a freshness window |
| Re-serialized body | Verification fails on valid deliveries | Keep and verify the raw bytes; parse only after verification |
| Non-constant compare | Timing side channel or signing oracle | Use a constant-time comparison from the platform crypto library |
| Duplicate processing | Two charges, emails or records after retry | Deduplicate on event ID across the retry window; make effects idempotent |
| Timestamp-only replay cache | A legitimate retry is rejected | Treat event ID as stable and replay cache as separate from attempt time |
| Order assumption | An older event overwrites a newer state | Use sequence/version or fetch current state; make processing order-independent |
| Unbounded retry | Queue grows forever and never dead-letters | Bounded schedule, jitter, disable policy, dead-letter and alert |
| Followed redirect | Delivery reaches an unexpected host | Do not follow redirects; treat `3xx` as failure |
| SSRF | Worker reaches an internal service or metadata endpoint | Resolve and pin a public IP, block non-public ranges, isolate egress |
| Shared secret | One leak forges every customer's events | Per-endpoint secret; rotate and revoke |
| Rotation outage | Deliveries fail during a secret change | Sign with both secrets, accept any match, revoke after adoption |
| Stale signature log | Secret or signature appears in logs | Redact secrets, signatures and bodies at the logging boundary |
| Unverified endpoint | Events go to an unconfirmed URL | Ownership challenge before enabling delivery |
| Silent drop | Failures disappear after N attempts | Dead-letter, alert and manual replay |

## Verification and completion criteria

Run the project's checks and distinguish **passed**, **failed** and **not run**:

- **Valid and invalid signatures:** a correctly signed delivery is accepted; a missing, malformed or wrong signature returns `401` with no internal detail.
- **Freshness:** a timestamp inside the tolerance is accepted; one outside it is rejected; the clock source and tolerance are recorded.
- **Replay:** the same event delivered twice within the window produces one side effect; a delivery already durably queued returns success without repeating its effects.
- **Raw body:** a delivery whose body is re-serialized by the receiver fails verification, proving the verifier uses raw bytes.
- **Rotation:** deliveries signed with old and new secrets both verify during overlap; a revoked secret fails.
- **Retry:** the schedule includes backoff and jitter; `2xx` stops it; `410` disables; `429` honours `Retry-After`; a timeout counts as failure.
- **Order:** an out-of-order event does not corrupt state; sequence or version handling matches the provider's documented guarantee.
- **Dead-letter:** an endpoint that fails for the whole schedule produces a visible, replayable dead-letter record and an alert.
- **SSRF:** `http://`, loopback, private ranges, link-local, metadata hosts, IPv4-mapped IPv6 and a public name resolving to a private address are all rejected at registration or connect time.
- **Endpoint verification:** an unverified endpoint receives nothing; a verified endpoint works.
- **Logging:** secrets, signatures and full bodies are absent from logs.

Complete when the event and signature contract is written, verification is raw-body and constant-time, replay and duplicate handling are durable, ordering is explicit, retries and dead-lettering are bounded, rotation has an overlap, and SSRF controls are tested. A signature check that is only described, not exercised with an invalid and a stale delivery, is not complete.

## Related first-party skills

Load only what the task needs. All five `api-design-*` capabilities are ready in this batch.

| Skill | Load when | Boundary |
|---|---|---|
| `api-design` | The interaction style is still open | Style selection |
| `api-design-rest` | The provider also exposes a synchronous API | REST contract |
| `api-design-versioning` | Event schema versions, deprecation or retirement are involved | Compatibility policy |
| `api-design-graphql`, `api-design-grpc` | A sibling style carries part of the surface | Their contracts |
| `backend-http-api` | Raw body, header and status mechanics must be implemented | Receiver/transport mechanics |
| `backend-background-work` | Durable queueing, retries, workers and replay are implemented | Job and delivery machinery |
| `backend-validation` | Payload schema, size and content-type validation dominate | Boundary validation |
| `backend-resilience` | Timeout, retry and overload behaviour of the sender dominates | Failure budgets |
| `backend-testing` | Fault, replay and signature tests need a harness | Test implementation |
| `security` | Secret storage, SSRF threat modelling or abuse controls dominate | Security review |
| `devops-deployment` | Egress proxies, network isolation or rotation rollout is needed | Deployment |
| `testing` (planned), `observability` (planned) | Strategy or delivery telemetry is missing | Name the gap; do not invent |

## External recommendations

None. Webhook contract design follows the Standard Webhooks specification, RFC 2104, RFC 9110 and the OWASP Cheat Sheet Series; no external skill is required, bundled or implied. First-party fallback: this skill, its references and `backend-http-api` for implementation.

## Sources

- Standard Webhooks, *Standard Webhooks Specification*, version 1.0.0 (payload, signature scheme, headers, verification, retries, SSRF and endpoint verification extension). https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md — accessed 2026-12-07.
- RFC 2104, *HMAC: Keyed-Hashing for Message Authentication*, February 1997. https://www.rfc-editor.org/rfc/rfc2104.html — accessed 2026-12-07.
- RFC 9110, *HTTP Semantics*, June 2022 (methods, statuses, redirects and content negotiation). https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 6585, *Additional HTTP Status Codes*, April 2012 (`429` and `Retry-After`). https://www.rfc-editor.org/rfc/rfc6585.html — accessed 2026-12-07.
- OWASP, *Webhook Security Cheat Sheet* (signature verification, replay, secret rotation, SSRF, endpoint hardening). https://cheatsheetseries.owasp.org/cheatsheets/Webhook_Security_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Server-Side Request Forgery Prevention Cheat Sheet* (deny-list, DNS pinning, connect-time validation). https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Secrets Management Cheat Sheet* (storage, rotation and revocation). https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-07.

The dated register with claim-to-source mapping is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Designing events, signatures, headers, verification, replay windows, ordering, retries, rotation, endpoint verification and SSRF controls |
| [Failure modes](references/failure-modes.md) | A delivery, signature, duplicate, ordering or SSRF symptom needs a cause and a recovery path |
| [Sources](references/sources.md) | Confirming a specification version, RFC date, provider scheme or the source behind a rule |

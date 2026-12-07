# Webhook design sources

## When to load this reference

Load when a webhook recommendation depends on a specification version, an RFC date, a provider's documented scheme or the exact status and redirect rules, or when recording what was reviewed for a delivery decision.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Standard Webhooks Specification | Version 1.0.0 | Payload, HMAC scheme, headers, verification, retries, SSRF, rotation, endpoint verification | Opened 2026-12-07 |
| RFC 2104, *HMAC* | February 1997 | HMAC construction, key length and refresh guidance | Opened 2026-12-07 |
| RFC 9110, *HTTP Semantics* | June 2022 | `POST`, statuses, redirects, content negotiation | Opened 2026-12-07 |
| RFC 6585, *Additional HTTP Status Codes* | April 2012 | `429` and `Retry-After` | Opened 2026-12-07 |
| OWASP Webhook Security Cheat Sheet | Current page, 2026 | Signature, replay, idempotency, rotation, SSRF and endpoint hardening | Opened 2026-12-07 |
| OWASP SSRF Prevention Cheat Sheet | Current page, 2026 | Deny-list, DNS pinning, connect-time validation | Opened 2026-12-07 |
| OWASP Secrets Management Cheat Sheet | Current page, 2026 | Storage and rotation | Opened 2026-12-07 |
| OWASP API Security Top 10 | 2023 edition | API7 server-side request forgery | Opened 2026-12-07 |
| Stripe webhook documentation | Current page, 2026 | Provider example: signature, replay, retries, rotation | Referenced |
| GitHub webhook documentation | Current page, 2026 | Provider example: body-only signature and delivery behavior | Referenced |

## Version-dependent advice

- **Standard Webhooks version.** The spec states version 1.0.0. The symmetric scheme uses `v1`; the asymmetric scheme uses `v2a`, which supersedes the older `v1a` scheme. Do not describe `v1a` as current.
- **Secret format.** Symmetric secrets are random 24–64 bytes, base64 encoded with a `whsec_` prefix; asymmetric keys use `whsk_`/`whpk_`. A provider with a different format keeps its own scheme; do not rewrite it to this one without a migration.
- **Headers.** The standard uses `webhook-id`, `webhook-timestamp` and `webhook-signature`. Providers such as Stripe and GitHub use different header names and signed fields. Follow the provider's documented scheme.
- **Signature list.** A space-delimited list exists to support rotation. A parser that takes only the first value breaks during overlap.
- **Retry schedule.** The specification's table spans about 75 hours. It is an example, not a mandate; keep exponential backoff with jitter and a multi-day horizon.
- **Payload size.** The roughly 20 KB figure is a recommendation, not a protocol limit.
- **Timestamp tolerance.** Five minutes is a common default, not a specification constant. Choose a tolerance and document the clock requirement.
- **Endpoint verification.** The specification provides an extension; older providers use a bespoke challenge. Verify the extension support before claiming conformance.
- **`Retry-After`.** The webhook contract uses ordinary HTTP statuses; `Retry-After` semantics come from RFC 9110 and RFC 6585.

## Claim-to-source map

| Claim | Source |
|---|---|
| HMAC is a keyed message authentication code over a hash function | RFC 2104, §1–2 |
| HMAC keys should be random and periodically refreshed | RFC 2104, §3 |
| Symmetric Standard Webhooks signatures sign `msg_id.timestamp.payload` | Standard Webhooks, *Signature scheme* |
| The signature header is a space-delimited list for rotation | Standard Webhooks, *Webhook headers* |
| Verification uses a constant-time comparison and a timestamp tolerance | Standard Webhooks, *Verifying signatures* |
| Deliveries retry with exponential backoff over multiple days | Standard Webhooks, *Deliverability and reliability* |
| A delivery is successful only on `2xx`; `3xx` is failure | Standard Webhooks, *Delivery success and failure* |
| `410` disables an endpoint; `429` throttles | Standard Webhooks, *Delivery success and failure* |
| Webhook senders are exposed to SSRF through subscriber URLs | Standard Webhooks, *Server-side request forgery (SSRF)* |
| `429` may include `Retry-After` | RFC 6585, §4 |
| A `3xx` redirect permits but does not require the client to follow a new target | RFC 9110, §15.4 |
| DNS validation must cover the address actually connected to | OWASP SSRF Prevention, *Case 2* and *Deny-list* |
| A valid signature proves authenticity, not payload safety | OWASP Webhook Security, *Input Validation* |
| Replay cache retention should be at least twice the timestamp tolerance | OWASP Webhook Security, *Replay Attack Protection* |

## Recording new evidence

Record the specification version, the page date if shown, the section, the URL and the access date. For a provider scheme, record the provider, the exact header names, the signed fields, the secret format and the retry window from the provider's own documentation. Do not cite a search result, a blog summary or a generated snippet as primary evidence. Do not invent a version, a status code, a retry interval or a security guarantee.

## Sources

- Standard Webhooks, *Standard Webhooks Specification*, version 1.0.0. https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md — accessed 2026-12-07.
- Standard Webhooks, *Endpoint Verification* extension. https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/extensions/endpoint-verification.md — accessed 2026-12-07.
- RFC 2104, *HMAC: Keyed-Hashing for Message Authentication*, February 1997. https://www.rfc-editor.org/rfc/rfc2104.html — accessed 2026-12-07.
- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 6585, *Additional HTTP Status Codes*, April 2012. https://www.rfc-editor.org/rfc/rfc6585.html — accessed 2026-12-07.
- OWASP, *Webhook Security Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Webhook_Security_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Server-Side Request Forgery Prevention Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Secrets Management Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*, API7. https://owasp.org/API-Security/editions/2023/en/0xa7-server-side-request-forgery/ — accessed 2026-12-07.
- Stripe, *Receive Stripe events in your webhook endpoint*. https://docs.stripe.com/webhooks — accessed 2026-12-07 (provider example).
- GitHub, *Validating webhook deliveries*. https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries — accessed 2026-12-07 (provider example).

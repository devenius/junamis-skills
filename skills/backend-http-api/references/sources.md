# HTTP API sources and version notes

## When to load this reference

Load when you need the exact standard, draft or framework page behind an HTTP claim, when recording review evidence, or when deciding whether a behaviour is specified, implemented by the deployed server, or merely assumed. The project's own proxy, server and tests outrank every entry here.

## Source register

| Source | Supports | Version/date | Checked |
|---|---|---|---|
| [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) | Methods, status codes, representation metadata, conditional requests, ranges, authentication challenges | June 2022 (STD 97) | 2026-12-07 |
| [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html) | Cache directives, freshness, validators, shared caches | June 2022 | 2026-12-07 |
| [RFC 9112](https://www.rfc-editor.org/rfc/rfc9112.html) | HTTP/1.1 message framing, `Content-Length`, chunked transfer | June 2022 | 2026-12-07 |
| [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html) | `application/problem+json`, problem members, extensions | July 2023 | 2026-12-07 |
| [RFC 6585](https://www.rfc-editor.org/rfc/rfc6585.html) | `428`, `429`, `431` and related status codes | April 2012 | 2026-12-07 |
| [RFC 8288](https://www.rfc-editor.org/rfc/rfc8288.html) | `Link` header and relation-type registry; `deprecation` and `sunset` relations are defined by RFC 9745 and RFC 8594 | October 2017 | 2026-12-07 |
| [RFC 8594](https://www.rfc-editor.org/rfc/rfc8594.html) | `Sunset` header and its HTTP-date format | May 2019 | 2026-12-07 |
| [RFC 9745](https://www.rfc-editor.org/rfc/rfc9745.html) | `Deprecation` header and the `deprecation` link relation | March 2025 | 2026-12-07 |
| [RFC 6265](https://www.rfc-editor.org/rfc/rfc6265.html) | Cookie state, attributes and scope | April 2011 | 2026-12-07 |
| [RFC 9651](https://www.rfc-editor.org/rfc/rfc9651.html) | Structured field syntax used by `Deprecation` | September 2024 | 2026-12-07 |
| [Fetch Standard](https://fetch.spec.whatwg.org/) | CORS protocol, preflight, credentials, exposed headers | Living standard | 2026-12-07 |
| [Idempotency-Key draft](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/) | Key scope, fingerprint, replay, `409`/`422` error handling | draft-09, 2026-11-21 | 2026-12-07 |
| [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) | Verification requirements for input, encoding and data protection | 5.0.0, 2025-05-30 | 2026-12-07 |
| [OWASP API Security Top 10](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) | Resource consumption, property-level authorization, unsafe consumption | 2023 edition | 2026-12-07 |
| [BREACH paper](https://www.breachattack.com/) | Compression side channels over HTTP | 2013 | 2026-12-07 |

## Status of each source

- **Standards Track RFCs are stable.** RFC 9110/9111/9112 obsolete RFC 7230–7235; do not quote the older text as current. RFC 9110 defines `422 Unprocessable Content` and `413 Content Too Large`; older names still appear in framework output.
- **RFC 9745 is newer than many client libraries.** It defines `Deprecation` as a structured field whose value is a date; `Sunset` still uses an HTTP-date. Do not assume a client parses either.
- **The idempotency header is a draft.** `draft-ietf-httpapi-idempotency-key-header-09` expired state and status can change. This skill's `422`/`409` mapping follows the draft but must be documented as project behaviour, not as an RFC requirement.
- **`RateLimit-*` headers are not standardized here.** Prefer `429` plus `Retry-After` unless the project already emits a documented rate-limit header set; do not invent field names.
- **CORS is defined by the Fetch Standard, not by RFC 9110.** Browser enforcement, credential rules and preflight caching are living-standard behaviour.
- **Compression side channels are an attack class, not a single setting.** The BREACH paper explains the mechanism; the mitigation depends on the response content and the server.

## Claims and their sources

| Claim | Source | Caveat |
|---|---|---|
| `201` should carry `Location` | RFC 9110 §15.3.2 | The header is a recommendation in the RFC; the project contract must require it. |
| `204` and `304` carry no content | RFC 9110 §15.3.5, §15.4.5 | A serializer may still write a body; suppress it explicitly. |
| `405` includes `Allow` | RFC 9110 §15.5.6 | Generated responses often omit it. |
| `If-Match` uses strong comparison | RFC 9110 §13.1.1 | Weak validators must not guard writes. |
| `429` may include `Retry-After` | RFC 6585 §4; RFC 9110 §10.2.3 | `Retry-After` is not mandatory; emit it when retry timing is known. |
| Error members are `type`, `title`, `status`, `detail`, `instance` | RFC 9457 §3 | Extensions are allowed; clients must ignore unknown members. |
| `Deprecation` is a structured-field date | RFC 9745 §2 | `Sunset` uses a different date format. |
| `__Host-` requires `Secure`, `Path=/`, no `Domain` | `draft-ietf-httpbis-rfc6265bis` (cookie prefixes); browser documentation | Browser enforcement varies; test the deployed clients. |
| Credentialed CORS must not use `*` | Fetch Standard, CORS protocol | Exact-origin reflection without a `Vary` is also unsafe. |

## Discovery order

1. The project's HTTP tests and captured responses.
2. The deployed server, proxy and CDN configuration and versions.
3. The framework's version-pinned routing, serialization, CORS and cookie documentation.
4. The RFC or living standard for semantics.
5. The draft only as a design reference, clearly labelled.

## Verification log

Record for each claim: source, section, version or page date, access date, and whether it was **documented**, **observed in this project**, or **assumed**. A link without a date is weak evidence for a living page. If a page cannot be opened, keep the claim unverified and say so.

## What this skill does not source

- Resource modelling, status policy or pagination choice: `api-design-rest`.
- Versioning policy and deprecation timelines: `api-design-versioning`.
- Framework-specific handler syntax: the installed framework documentation.
- CDN, load-balancer or reverse-proxy behaviour: the deployed product and version.
- Concrete rate-limit quotas or idempotency retention periods: product decisions, not standards.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022; RFC 9111, *HTTP Caching*, June 2022; RFC 9112, *HTTP/1.1*, June 2022 — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023; RFC 6585, *Additional HTTP Status Codes*, April 2012 — accessed 2026-12-07.
- RFC 8288, *Web Linking*, October 2017; RFC 8594, *Sunset HTTP Header Field*, May 2019; RFC 9745, *Deprecation HTTP Response Header Field*, March 2025 — accessed 2026-12-07.
- RFC 6265, *HTTP State Management Mechanism*, April 2011; RFC 9651, *Structured Field Values for HTTP*, September 2024 — accessed 2026-12-07.
- WHATWG, *Fetch Standard*, CORS protocol, living standard — accessed 2026-12-07.
- IETF HTTPAPI, *The Idempotency-Key HTTP Header Field*, draft-ietf-httpapi-idempotency-key-header-09, 2026-11-21 — draft, accessed 2026-12-07.
- OWASP, *ASVS 5.0.0* (2025-05-30) and *API Security Top 10* (2023) — accessed 2026-12-07.
- Gluck, Neal Harris and Angelo Prado, *BREACH: Reviving the CRIME Attack*, 2013 — accessed 2026-12-07.

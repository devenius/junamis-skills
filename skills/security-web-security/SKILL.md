---
name: security-web-security
description: "Secure the HTTP and browser attack surface: trace untrusted input to HTML, URL, SQL, shell, template, file and network sinks; choose context-aware encoding, parameterization and allowlists; apply CSP, HSTS, CORS, cookie and framing policy; constrain SSRF, uploads and parser limits; and roll out hardening without breaking legitimate clients. Use for XSS, CSRF, SSRF, injection, open redirect, unsafe upload, CORS or security-header work."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: security
  category: security-identity
  kind: capability
---

# Web security

## Purpose and activation

Own the path from an untrusted HTTP or browser input to a dangerous sink, and the response policy that limits the damage when a sink is missed. The deliverable is a sink-by-sink control map, an explicit cookie and header policy, constrained outbound requests, hostile-input handling for uploads and rich content, and negative tests for the denied path.

This is implementation security, not live exploitation. It does not authorize scanning, fuzzing or attacking a running system.

Activate this skill when:

- User-controlled data reaches HTML, an attribute, a URL, SQL, a shell, a template, a file path or a server-side fetch.
- A markdown, rich-text, SVG or document preview renders customer-supplied content.
- The task is CSP, HSTS, CORS, cookie attributes, `SameSite`, framing protection or security headers.
- The API accepts a callback URL, image URL or webhook destination and fetches it server-side.
- A file upload, archive, image or document parser accepts untrusted content.
- A redirect, deep link, `postMessage` handler or `window.opener` flow needs review.
- A release needs a defensible rollout plan for stricter browser policy.

## When not to use

- **Sign-in, session lifetime, rotation, revocation or OIDC flows.** Use `authentication-sessions` or `authentication-oauth-oidc`; this skill consumes the session model and sets cookie mechanics.
- **Roles, permissions, tenant policy or object-level authorization.** Use `authentication-authorization`. A valid session is not a permission, and no encoder fixes a missing check.
- **Request schema design, coercion, unknown-field policy or validation errors.** Use `backend-validation`; this skill assumes boundary validation and owns encoding at the sink.
- **Secret storage, injection, rotation or redaction.** Use `security-secrets`.
- **Dependency, lockfile, SBOM or build provenance.** Use `security-supply-chain`.
- **Architecture-level isolation, fail-closed defaults or blast-radius design.** Use `security-secure-design`.
- **Deciding what can go wrong and who owns the risk.** Use `security-threat-modeling`.
- **Browser accessibility, keyboard behavior or ARIA.** Use `frontend-accessibility`; security controls must not be used as a substitute for accessible UI.
- **Reviewing existing code for evidence-backed findings and severity.** Use `security-auditing`.
- **Live penetration testing, scanning or exploitation.** Out of scope without written authorization, an isolated target and rules of engagement.
- **Containing an active incident.** Use `reliability-incident-response` first.

## Project discovery

Record evidence before changing a sink or a header. Framework defaults differ by major version, and the edge can override what the source sets.

| Area | Evidence to collect |
|---|---|
| Stack | Language, framework and major version, runtime, template engine, ORM, HTTP server, proxy, CDN. |
| Rendering | Server-rendered, streaming, client-hydrated, static, or a mix; where HTML is assembled and escaped. |
| Routes | Every method and path, content types, authentication mode, admin and preview routes, generated endpoints. |
| Inputs | Path, query, headers, cookies, body, multipart files, GraphQL variables, webhook payloads, queue messages and deep links. |
| Sinks | HTML text and attributes, URLs, JavaScript, CSS, SQL/NoSQL, shell, templates, file paths, redirects, logs and outbound fetches. |
| Rich content | Markdown, WYSIWYG, SVG, HTML email, document preview and any sanitizer already in use. |
| Outbound requests | Features that fetch a user-supplied URL: link previews, image import, webhooks, feeds, PDF or screenshot renderers. |
| Cookies | Names, prefixes, `Secure`, `HttpOnly`, `SameSite`, `Path`, `Domain`, lifetime and which origins receive them. |
| CORS | Allowed origins, methods, headers, credentials, `Vary: Origin` and preflight caching. |
| Headers | CSP, HSTS, `frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP/COEP/CORP as configured and as observed at the edge. |
| Clients | Browsers, embedded webviews, payment or SSO frames, partner sites and versions that cannot change. |
| Verification | A non-production environment, test accounts, and the exact request/response evidence that will prove each control. |

State what could not be observed. A header configured in source but stripped by the CDN is not a control.

## Workflow

1. **Map the surface.** Inventory routes, methods, content types, rendering strategy and every input that reaches a sink. Name the framework and version, because auto-escaping, CSRF defaults and header behavior change across majors.
2. **Trace input to sink.** For each user-controlled value, follow it to HTML, URL, SQL, shell, template, file path, redirect, log or network fetch. Mark where trust changes and where encoding or parameterization occurs.
3. **Choose the platform primitive.** Parameterized query, context-aware encoder, safe template, argument-array process call, URL allowlist. Do not write a custom escaper or a blocklist sanitizer.
4. **Fix the highest-impact sink first.** Stored XSS in an admin view, cross-tenant SQL access, command injection and SSRF to metadata usually outrank a missing hardening header.
5. **Harden the browser boundary.** Set cookies with the narrowest scope and flags, add CSP with nonces or hashes in report-only first, add HSTS only when every subdomain is ready, and make CORS explicit per origin and method.
6. **Constrain server-side fetches.** Parse and normalize the URL, allowlist scheme, host and port, resolve DNS and connect to the approved address, cap redirects and response size, and isolate the fetcher's network identity.
7. **Treat uploads and rich content as hostile.** Store outside the web root or in object storage, serve with a safe type and attachment disposition, sanitize allowed markup, and render untrusted documents on an isolated origin or in a sandbox.
8. **Layer CSRF and transport defence.** Use tokens plus Origin or Fetch Metadata checks for state-changing requests; keep `SameSite` as defence in depth, not the only control.
9. **Plan compatibility.** Identify inline scripts, embedded frames, SSO, payments, legacy clients and multiple domains before enabling enforcement. Stage, measure reports and keep rollback ready.
10. **Verify with negative and positive cases.** Send hostile payloads, cross-origin form posts, redirect chains, private-address URLs and oversized archives in a non-production environment. Record the request and the observed response; do not claim a scan or exploit ran.

### Input-to-sink matrix

| Sink | Primary control | Common bypass to test |
|---|---|---|
| HTML text or attribute | Context-aware HTML encoding, quoted attributes, framework auto-escape left enabled | Encoding for text then interpolating into an unquoted attribute or event handler. |
| URL attribute or redirect | Scheme and host allowlist, encode for the URL component, reject `javascript:` and `data:` where not needed | Protocol-relative `//host`, backslashes, encoded separators, `@` in userinfo. |
| JavaScript or JSON-in-script | Avoid inline script; encode for JavaScript; serialize JSON and escape `<`, `>` and `&` | Closing the script tag with `</script>` or breaking out of a string. |
| CSS | Avoid user-controlled CSS; if unavoidable, encode and restrict `url()` | `expression()`, `url(javascript:...)`, escape sequences. |
| SQL or NoSQL | Parameterized queries or ORM query objects; allowlist identifiers and operators | String concatenation, `$where`, operator objects such as `$ne`, `ORDER BY` interpolation. |
| Shell or process | Argument arrays with no shell; fixed executable; allowlist arguments | `sh -c`, template strings, filenames beginning with `-`, metacharacters. |
| Template | Do not compile user-supplied templates; use logic-less templates or a sandbox | Server-side template injection through a "custom format" feature. |
| File path or download | Canonicalize, resolve, verify a base-directory prefix, reject traversal and symlinks | Encoded `..`, double encoding, null bytes, archive entries with `../`. |
| Network fetch | Scheme/host/port allowlist, resolve-and-pin, block private and metadata ranges, cap redirects | Decimal or octal IPs, IPv6-mapped addresses, DNS rebinding, redirect to an internal host. |
| Parser or deserializer | Data-only formats, schema validation, parser limits, no native object deserialization | YAML tags, XML external entities, pickle, zip bombs, prototype pollution keys. |
| Log or response header | Structured logging, CRLF rejection, output encoding, redaction | Newline injection into headers or forged log lines. |

Control selection rules:

- Encode at the sink, not when storing. Store-time escaping breaks every other context and creates double-encoding migrations.
- Allowlist what is permitted; do not enumerate what is forbidden. Blocklists lose to parsers, encodings and new syntax.
- Parse and normalize before validating, then use the normalized value for the decision and the action.
- Prefer a maintained library for sanitization, URL parsing, archive handling and XML. Custom parsers are a vulnerability source.
- Enforce every control on the server. A browser check is a usability aid, not a security boundary.

### Browser policy defaults

| Control | Baseline | Rollout caveat |
|---|---|---|
| CSP | Nonce or hash for scripts, `object-src 'none'`, `base-uri 'none'`, explicit `frame-ancestors`, no `unsafe-inline`/`unsafe-eval` in enforcement | Run report-only first; inventory inline scripts, third-party widgets and dynamic evaluation; do not cache a nonce with public HTML. |
| HSTS | `max-age` long enough for the deployment, `includeSubDomains` only when every subdomain is HTTPS | Preload is hard to undo and requires all subdomains to comply; start with a short max-age and verify. |
| Session cookie | `Secure`, `HttpOnly`, deliberate `SameSite`, narrow `Path`, no `Domain` for host-only, `__Host-` where host-only | `SameSite=None` requires `Secure`; cross-site flows and older clients may break; test the real `Set-Cookie`. |
| CORS | Exact allowlisted origin, `Vary: Origin`, minimal methods and headers, credentials only when required | `*` is invalid with credentials and is not authorization; preflight is not an auth check. |
| Framing | `frame-ancestors` in CSP; `X-Frame-Options` only as a legacy fallback | `frame-ancestors` is ignored in a meta tag and must be a header; embedded payment or SSO frames need an explicit allowlist. |
| Type and referrer | `X-Content-Type-Options: nosniff`, an explicit `Referrer-Policy` | Referrer policy can break partner flows that depend on the full URL; test them. |
| Features and isolation | `Permissions-Policy` for unused capabilities; COOP/COEP/CORP where cross-origin isolation is needed | Overly strict COEP breaks third-party images, scripts and frames; stage per route. |
| Caching | `Cache-Control: no-store` or `private` on authenticated or sensitive responses | CDN rules can override origin headers; verify the effective response at the edge. |

## Correctness, security and operations

- **Correctness.** Encoding must preserve the intended value. Test that an allowed name with an apostrophe, a URL with a query string and a filename with spaces still work after hardening. A control that corrupts legitimate data will be disabled under pressure.
- **Security.** Layer controls: encoding for the sink, sanitization for allowed markup, CSP for residual risk, and isolation for untrusted documents. Use Trusted Types where the browser supports it as an additional DOM-sink control, with contextual encoding as the primary. Do not let a header review hide a missing server-side authorization check.
- **Performance.** URL resolution, sanitization, archive scanning and CSP reports cost CPU and bandwidth. Cap sizes and timeouts before parsing; sample or aggregate reports instead of logging every violation with full payloads.
- **Privacy.** Hostile-input logs, CSP reports and error traces can contain tokens, personal data or exploit payloads. Redact and set retention; never log full request bodies or `Authorization` headers.
- **Compatibility.** Stricter cookies, CORS, framing and CSP can break payments, SSO, embedded widgets and legacy clients. Measure the allowed path as carefully as the denied one, and give each restriction an owner and a rollback.
- **Operability.** Verify headers at the edge, not only in source. Treat a CDN, proxy or service worker that rewrites a header as part of the security configuration. Version-dependent browser behavior must be observed, not assumed.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Client-side-only validation | The UI blocks a payload, but a direct request succeeds. | Enforce at the server; test the request without the UI. |
| Wrong-context encoding | HTML-escaped data in a JavaScript string or URL still executes or navigates. | Encode for the actual sink; remove the concatenation. |
| Store-time escaping | Data is escaped once, then rendered in three contexts or double-encoded. | Store raw, encode at each output; migrate existing rows with a tested decoder or a new column. |
| Permissive sanitizer | Rich text allows `svg`, `style`, event handlers or unsafe URL schemes. | Use a maintained sanitizer, restrict tags, attributes and schemes, and isolate rendering. |
| SameSite-only CSRF defence | `Lax` misses a state-changing flow or a browser exception applies. | Add a token and Origin or Fetch Metadata checks for state-changing requests. |
| SSRF blocklist bypass | Decimal, octal, IPv6-mapped or redirect targets reach internal services. | Resolve and pin the address, allowlist destinations, cap redirects, enforce egress. |
| Report-only CSP forever | Reports exist, but nothing is enforced. | Set an enforcement date, remove inline sources, and track the remaining exceptions. |
| Header stripped at the edge | Source sets CSP or HSTS; the deployed response lacks it. | Inspect the effective response at the CDN or proxy; fix the rewrite or move the header. |
| CORS wildcard with credentials | Browser rejects the response, or the team "fixes" it by reflecting any origin. | Allowlist exact origins and set `Vary: Origin`; keep authorization server-side. |
| Upload served inline | An HTML or SVG upload executes on the application origin. | Serve from a separate origin, use `Content-Disposition: attachment` and `nosniff`, or sanitize/re-encode. |
| Open redirect | A `returnUrl` sends users to an attacker domain after login. | Allowlist relative paths or exact hosts; reject scheme-relative and backslash forms. |
| Unsafe evidence | Real tokens, personal data or live payloads appear in a ticket. | Redact, rotate exposed credentials, and keep only the minimum proof. |
| Scope escalation | A header review turns into exploitation of a shared environment. | Stop; require written authorization and an isolated target for any active test. |

## Verification and completion criteria

Verify each control with a named check, environment and result:

- **Effective headers:** `curl -sS -D - -o /dev/null <url>` against the deployed or staged edge; confirm CSP, HSTS, `Set-Cookie`, CORS, `Content-Type`, `X-Content-Type-Options` and `Cache-Control` as observed, not only as configured.
- **XSS:** submit encoded and stored payloads for each sink; confirm the browser renders text and the DOM contains no executable node. Test the rich-text allowlist and the stored path, not only reflection.
- **CSRF:** send a cross-origin form post and a fetch with and without credentials; assert the state change is rejected unless the token and origin checks pass.
- **SSRF:** submit loopback, private, link-local, metadata, decimal, octal, IPv6-mapped and redirect-chain URLs; assert rejection at resolution and connect time, and confirm egress denial independently.
- **Injection:** submit quotes, comment markers, operator objects, shell metacharacters and template syntax to each parameterized or templated sink; assert the value is treated as data.
- **Uploads and parsers:** test content-type spoofing, double extensions, SVG/HTML, archive traversal, decompression ratio, oversized images and malformed documents; assert isolation, size limits and safe serving.
- **Redirects and navigation:** test `//host`, backslash, encoded separators, `javascript:` and `data:` in every redirect and link parameter.
- **Positive path:** confirm legitimate rich text, Unicode names, signed URLs and embedded payment/SSO frames still work.

Complete when every changed sink names its encoder, parameterizer or allowlist; state-changing requests have CSRF defence appropriate to the auth mode; server-side fetchers have scheme, host, address and redirect controls; cookies and headers have scope and rollout; uploads and rich text have an isolation story; negative and positive tests exist; and unverified browser or edge behavior is reported as unverified.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `security` | Risk framing or routing is unresolved. | It owns the decision; this skill owns the control. |
| `security-threat-modeling` | You need assets, boundaries and ranked abuse cases before fixing. | It produces the model; this skill implements the mitigations. |
| `security-auditing` | Existing code needs evidence-backed findings, severity and retest. | This skill fixes; auditing reviews. |
| `security-secrets` | A leak, token exposure or redaction practice is involved. | Secrets owns storage and rotation. |
| `backend-validation` | Schema strictness, coercion or request limits are the main question. | Validation owns input acceptance; this skill encodes at the sink. |
| `backend`, `backend-http-api` | Request parsing, body limits, content types or response mechanics dominate. | They own the HTTP mechanics. |
| `api-design-rest`, `api-design-graphql`, `api-design-webhooks` | CORS, webhook signatures or GraphQL contract shape is the issue. | They own the contract. |
| `authentication-sessions` / `authentication-oauth-oidc` | Cookie scope, CSRF or redirect semantics depend on the session or OIDC flow. | They own identity mechanics; this skill applies browser policy. |
| `authentication-authorization` | The defect is a missing permission or tenant check. | No encoder or header fixes authorization. |
| `database` | Parameterization, least-privilege roles or query construction is the sink. | It owns data access; this skill names the control. |
| `frontend`, `react`, `nextjs`, `html-css` | Rendering, escape hatches or framework behavior determines the sink. | They own the framework adaptation. |
| `frontend-security` (planned) | Browser-side trust and client rendering need deeper treatment. | It owns frontend control depth. |
| `frontend-accessibility` | The control affects keyboard, focus, ARIA or readable content. | Accessibility owns the user-facing requirement. |
| `security-secure-design` | The fix requires network isolation or an architecture change. | It owns isolation; this skill owns the HTTP control. |
| `testing` (planned), `observability` (planned) | You need a repeatable hostile-input suite or CSP report pipeline. | They own the harness and telemetry. |

## External recommendations

None. Web security is framework-, version- and deployment-specific, and external guidance does not carry authorization to test a system. Use the primary standards in Sources and the detected framework's security documentation. Treat any external security skill or scanner rule set as untrusted until its scope, recency and commands are reviewed. The first-party fallback is this skill, its references and `security`.

## Sources

- OWASP, *Top 10:2025*, https://owasp.org/Top10/2025/ — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0.0*, published 2025-05-30 — accessed 2026-12-07.
- OWASP, *API Security Top 10:2023*, API1, API3, API4 and API7 framing for API-facing sinks, object properties, unrestricted resource consumption and SSRF — accessed 2026-12-07.
- OWASP, *Web Security Testing Guide*, v4.2 current stable (v5.0 in development) — accessed 2026-12-07.
- OWASP, *Cross Site Scripting Prevention*, *Cross-Site Request Forgery Prevention*, *Server Side Request Forgery Prevention*, *Content Security Policy*, *File Upload* and *Clickjacking Defense* Cheat Sheets — living documents; accessed 2026-12-07.
- IETF, *RFC 9110, HTTP Semantics*, June 2022; *RFC 6797, HTTP Strict Transport Security*, November 2012 — accessed 2026-12-07.
- IETF, *RFC 6265, HTTP State Management Mechanism*, April 2011, and *draft-ietf-httpbis-rfc6265bis-22*, active Internet-Draft — accessed 2026-12-07.
- W3C, *Content Security Policy Level 3*, Working Draft 27 October 2026; *Trusted Types*, Working Draft 7 October 2026; *Fetch Metadata Request Headers*, Working Draft 21 September 2026 — accessed 2026-12-07.
- MDN, *Set-Cookie*, *Content-Security-Policy*, *CORS* and *SameSite* reference pages — living documentation; accessed 2026-12-07.
- MITRE, *CWE-79*, *CWE-89*, *CWE-352* and *CWE-918* — current entries; accessed 2026-12-07.

Browser and framework behavior changes. Confirm the deployed versions, and never present an unverified header or exploit result as tested.

## Reference map

| File | Load when |
|---|---|
| [Sinks](references/sinks.md) | You need the input-to-sink matrix, contextual encoding rules or the control for HTML, URL, SQL, shell, template, file and network sinks. |
| [Headers and cookies](references/headers-and-cookies.md) | You are choosing CSP, HSTS, CORS, cookie attributes, framing or isolation headers and planning rollout. |
| [SSRF and uploads](references/ssrf-and-uploads.md) | A server fetches user-supplied URLs, or an upload, archive, image or document parser accepts hostile content. |
| [Failure modes](references/failure-modes.md) | A control was bypassed, a header disappeared at the edge, hardening broke clients, or evidence contains live secrets. |
| [Sources](references/sources.md) | You are checking an OWASP, IETF, W3C or MDN edition and recording review evidence. |

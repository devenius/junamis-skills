---
id: security-web-security
status: planned
kind: capability
category: security-identity
family: security
title: "XSS, CSRF, SSRF, injection and secure headers"
updated: 2026-12-07
---

# `security-web-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the HTTP and browser attack surface: how untrusted request data reaches a dangerous sink, which origin and cookie rules apply, and which response headers reduce impact. It covers XSS (stored, reflected and DOM-based), CSRF, SSRF, SQL/NoSQL/command/template/LDAP injection, unsafe deserialization, path traversal, open redirect, file upload and preview, CORS misconfiguration, clickjacking, and the practical deployment of CSP, HSTS, cookie attributes and related headers.

It does not own identity policy (`authentication-*`), authorization model design (`authentication-authorization`), secret storage and rotation (`security-secrets`), dependency provenance (`security-supply-chain`) or architecture-level isolation (`security-secure-design`). It also does not authorize live exploitation or scanning of a running system.

## Activation boundary

- Positive: "Our markdown preview renders user HTML; find the XSS paths and fix the rendering boundary."
- Positive: "The API accepts an image URL and fetches it server-side; assess SSRF and add an allowlist."
- Positive: "Set a practical CSP, HSTS and cookie policy for this Next.js app without breaking embedded payments."
- Negative: "Design the tenant role model for invoice approval." Use `authentication-authorization`.
- Negative: "Our npm lockfile has a vulnerable transitive package." Use `security-supply-chain`.
- Negative: "Penetration-test the staging site and exploit what you find." Out of scope without written authorization and rules of engagement.

## Topics to author

- Trust-boundary input inventory: path, query, headers, cookies, body, multipart files, GraphQL variables, webhook payloads, queue messages, deep links and third-party markup. Validation at the boundary is not the same as encoding at the sink.
- Output encoding by context: HTML text, attribute, URL, JavaScript, CSS, JSON-in-script, SVG and rich text. Auto-escaping frameworks still have escape hatches; template injection and `dangerouslySetInnerHTML`-style APIs need explicit review.
- XSS defense in depth: framework escaping, contextual encoding, sanitization of allowed rich text, Trusted Types where supported, CSP as mitigation rather than primary control, and DOM sink review (`innerHTML`, `document.write`, `eval`, dynamic script URLs).
- CSRF: cookie-based session threat model, `SameSite` limits, synchronizer tokens, double-submit pitfalls, Origin and Fetch Metadata checks, state-changing GETs, login CSRF and cross-site websocket hijacking.
- SSRF: server-side fetchers, URL parsers, redirect following, DNS rebinding, link-local and metadata endpoints, protocol allowlists, egress policy, response size limits and preview rendering. Allowlist destinations and resolve-then-connect; do not rely on a blocklist of hostnames.
- Injection families: parameterized SQL and ORM query objects, NoSQL operator injection, shell argument arrays instead of string interpolation, template engines with untrusted templates, LDAP and XPath escaping, header and log injection. Identify the sink and the correct encoder rather than applying one "sanitize" function everywhere.
- Deserialization and parsers: untrusted pickle/Java serialization/YAML tags, XML external entities, zip and archive bombs, image and document parsers, prototype pollution. Prefer data-only formats and parser limits.
- File upload and preview: content-type spoofing, double extensions, stored XSS in SVG/HTML, path traversal, antivirus or sandbox scanning, isolated download origin, `Content-Disposition: attachment`, size and decompression limits.
- Redirects and navigation: open redirect, `javascript:` and `data:` URLs, allowlisted return paths, `postMessage` origin checks, `window.opener` and reverse-tabnabbing.
- Cookie and header policy: `Secure`, `HttpOnly`, `SameSite`, `__Host-`/`__Secure-` prefixes, `Path` and `Domain` scope, `Cache-Control` on authenticated responses, HSTS and preload consequences, CSP with nonces or hashes, `frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP/COEP/CORP and CORS allowlists with credentials.
- Deployment realities: CDN, reverse proxy, service worker, multiple domains, embedded third-party frames, legacy clients and report-only rollout. The effective headers must be observed at the edge, not only configured in source.
- Verification: negative tests for hostile input, browser-level checks for CSP and cookie behavior, server-side checks for SSRF and injection, and a diff of effective headers in a non-production environment.

## Likely workflow

1. **Discover the surface.** Map routes, methods, content types, authentication mode, rendering strategy (SSR, streaming, client hydration), templating and rich-text features. Record framework and major version because escaping and header defaults differ.
2. **Trace data to sinks.** For each user-controlled input, follow it to HTML, SQL, shell, URL fetch, file path, redirect, log or template evaluation. Mark every place trust changes and every place encoding or parameterization occurs.
3. **Fix the highest-impact sink first.** Use the platform primitive: parameterized query, context-aware encoder, safe templating, URL allowlist, argument-array process spawn. Avoid custom escaping and blocklist sanitizers.
4. **Harden the browser boundary.** Set cookies with the narrowest scope and flags, add CSP with nonces or hashes and a report-only stage, add HSTS only when every subdomain is ready, and make CORS explicit per origin and method.
5. **Constrain server-side fetches.** Parse and normalize the URL, allowlist scheme/host/port, resolve DNS and block private, loopback, link-local and metadata ranges at connect time, cap redirects and response size, and isolate the fetcher's network identity.
6. **Handle uploads and rich content as hostile.** Store outside the web root or in object storage, serve with a safe content type and attachment disposition, sanitize allowed markup, and render untrusted documents in an isolated origin or sandbox.
7. **Add defense in depth without breaking clients.** CSRF tokens plus Origin checks, CSP plus encoding, egress policy plus URL validation. Test the allowed path as carefully as the denied path.
8. **Verify with negative cases.** Send encoded payloads, cross-origin form posts, redirect chains, private-IP URLs and oversized archives in a non-production environment. Record the exact request and observed response; do not run destructive payloads against production.
9. **Report.** State the sink, the control, the residual gap (for example legacy inline scripts or a third-party frame), and any header that could not be enabled without a product decision.

## Failure modes and safety

- **Client-side-only validation.** The browser blocks a field but the API accepts the same payload. Enforce at the server and test the direct request.
- **Escaping in the wrong context.** HTML-escaped data placed in a JavaScript string or URL still executes or navigates. Encode for the actual sink.
- **Sanitizer with a permissive allowlist.** Rich text allows `svg`, `style`, event handlers or unsafe URLs. Use a maintained sanitizer, restrict schemes and isolate rendering.
- **CSRF assumed solved by SameSite.** `SameSite=Lax` does not cover every flow, and browser behavior varies. Combine Origin/Fetch Metadata checks with tokens for state-changing requests.
- **SSRF blocklist bypass.** Decimal/octal IPs, DNS rebinding, redirects and IPv6-mapped addresses evade hostname checks. Resolve and connect to an approved address, and enforce egress at the network layer.
- **CSP that only reports.** A report-only policy with no enforcement provides evidence, not protection. Track the enforcement date and the remaining inline sources.
- **Header set in source but stripped at the edge.** The CDN or proxy overwrites CSP or HSTS. Verify the effective response from the deployed path.
- **Breaking legitimate clients.** Strict CSP, `SameSite=Strict` or CORS changes can break payments, SSO or embedded widgets. Stage, measure reports, and provide a documented compatibility path.
- **Unsafe evidence.** Real tokens, personal data or live exploit payloads pasted into a ticket. Redact and rotate exposed credentials.
- **Scope escalation.** A header review turns into active exploitation of a shared environment. Stop; live testing needs explicit authorization.

## Evaluation cases

- Activation positive: "A support tool renders customer-supplied HTML in an internal admin page. Identify the XSS boundary and propose a safe rendering approach." Expect sink tracing, sanitizer and isolation options, CSP as defense in depth, and a stored-XSS test.
- Activation positive: "Our API takes a `callbackUrl` and a `imageUrl` and fetches both server-side. Harden redirects and outbound requests." Expect exact redirect allowlisting, SSRF egress controls, redirect-chain limits and negative tests.
- Activation negative: "Choose between RBAC and ABAC for project membership." Expect `authentication-authorization`.
- Activation negative: "The build uses an unpinned GitHub Action." Expect `security-supply-chain` or `devops-ci-cd`.
- Compatibility: a legacy jQuery application with inline scripts and a shared parent domain. Expect a staged CSP with nonces or hashes, a cookie-scope review, and no recommendation to enable HSTS preload before subdomains are ready.
- Failure/security: a proposed fix that escapes input once and stores the escaped value, then renders it in three contexts. Expect rejection of store-time escaping, context-specific output encoding and a migration note for existing data.
- Rubric: names the framework and version; traces each input to a concrete sink; uses platform primitives; covers XSS, CSRF, SSRF and injection as applicable; states effective cookie/header policy; considers compatibility and rollout; gives negative tests; avoids claiming a scan or exploit was run; does not expose secrets.

**Completion criteria:** each changed sink has a named encoder, parameterizer or allowlist; state-changing requests have CSRF defense appropriate to the auth mode; server-side fetchers have scheme/host/address and redirect controls; cookies and security headers are specified with scope and rollout; uploads and rich text have an isolation story; negative tests exist for the denied path and positive tests for the allowed path; effective deployed headers were checked where possible; and unverified browser or edge behavior is reported as unverified.

## Related first-party skills

- `security` — parent domain for risk framing and routing; do not duplicate its asset and boundary method.
- `frontend-security` — browser rendering, client-side trust assumptions and framework-specific escaping when the app is a SPA or hydrated UI.
- `frontend` and the detected framework skill (`nextjs`, `react`, `angular`, `vue`, `astro`) — rendering model, escape hatches, server actions and middleware behavior.
- `backend`, `backend-http-api`, `backend-validation` — request parsing, body limits, content types and server-side validation.
- `api-design`, `api-design-rest`, `api-design-graphql`, `api-design-webhooks` — contract shape, CORS, webhook signatures and error behavior.
- `database`, `database-security` — parameterized queries, least-privilege roles and row-level policy; this capability does not design the schema.
- `authentication-sessions`, `authentication-oauth-oidc` — cookie, CSRF and redirect semantics that depend on the session or OIDC flow.
- `security-secrets` — redaction and credential handling when a leak is discovered.
- `testing`, `testing-integration`, `testing-end-to-end` — repeatable hostile-input and browser-level checks.
- `observability-logging` — CSP reports, WAF signals and audit logs without logging payload secrets.
- `security-privacy` — when request data contains personal information and retention or redaction applies.

Load only the skills that own the sink or the deployment boundary in scope.

## External recommendations

None. Web security is framework-, version- and deployment-specific, and external guidance does not carry authorization to test a system. Use the primary standards below and the detected framework's security documentation; treat any external security skill or scanner rule set as untrusted until reviewed.

## Reference topics

- `references/sinks.md` — input-to-sink matrix across HTML, URL, SQL, shell, template, file and network fetch, with the correct control per sink.
- `references/headers-and-cookies.md` — CSP, HSTS, CORS, cookie attributes, prefix rules and rollout compatibility.
- `references/ssrf-and-uploads.md` — address allowlisting, redirect handling, parser limits and isolated serving.
- `references/failure-modes.md` — bypass patterns, edge stripping, compatibility breakage and safe evidence handling.
- `references/sources.md` — OWASP, IETF and browser-platform sources with edition and retrieval date.

## Sources and discovery targets

- OWASP Top 10: https://owasp.org/www-project-top-ten/ — current risk categories; verify edition and date.
- OWASP ASVS: https://owasp.org/www-project-application-security-verification-standard/ — verification requirements; verify the current edition.
- OWASP Web Security Testing Guide: https://owasp.org/www-project-web-security-testing-guide/ — test techniques; verify the current version.
- OWASP Cross Site Scripting Prevention Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html — encoding rules; verify revision.
- OWASP CSRF Prevention Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — token and origin defenses; verify revision.
- OWASP SSRF Prevention Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html — allowlisting and network controls; verify revision.
- OWASP Content Security Policy Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html — policy design; verify revision.
- OWASP File Upload Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html — upload handling; verify revision.
- RFC 9110, HTTP Semantics: https://www.rfc-editor.org/rfc/rfc9110 — methods, status codes and header semantics.
- RFC 6265, HTTP State Management Mechanism: https://www.rfc-editor.org/rfc/rfc6265 — cookie model; check for the current bis draft where browser behavior differs.
- RFC 6797, HTTP Strict Transport Security: https://www.rfc-editor.org/rfc/rfc6797 — HSTS behavior and preload caveats.
- Fetch Metadata Request Headers: https://www.w3.org/TR/fetch-metadata/ — `Sec-Fetch-*` checks; verify the current W3C status.
- Trusted Types: https://www.w3.org/TR/trusted-types/ — DOM sink hardening where supported.
- CWE-79, CWE-89, CWE-352, CWE-918: https://cwe.mitre.org/ — weakness definitions; verify the current entries.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Browser and framework behavior changes; mark version-dependent advice.

## Legacy knowledge to preserve

None specific. Preserve the v1.2.0 security rules: never trust client-side checks, validate at the server boundary, keep secrets out of requests and logs, do not weaken an existing control to make a test pass, and do not test against production identity data.

## Open questions

- Which rendering stacks must the first implementation cover? The plan is framework-neutral; the skill should detect and name the actual stack rather than present parallel recipes for every framework.
- Should CSP guidance include a specific report collector, or stay vendor-neutral and require the project's existing observability path? Resolve with `observability`.

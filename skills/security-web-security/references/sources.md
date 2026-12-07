# Web security sources and version notes

## When to load this reference

Load this reference when you need to anchor a control to a standard, check an edition, or record what was actually reviewed. Version-dependent claims belong here; do not quote a browser or framework default without confirming it for the deployed version.

## Source map

| Source | Supports | Edition, date and status | Notes |
|---|---|---|---|
| OWASP Top 10:2025 | Risk categories and awareness prompts | 2025 release; accessed 2026-12-07 | Use as a prompt, not as a control catalogue. Category names changed from 2021. |
| OWASP API Security Top 10:2023 | API1 BOLA, API3 object-property authorization, API4 unrestricted resource consumption, API7 SSRF | 2023 edition; accessed 2026-12-07 | Framing for API-facing sinks; authorization policy stays with `authentication-authorization`. |
| OWASP ASVS 5.0.0 | Verification requirements for web, API and architecture controls | Published 2025-05-30; stable | Cite the requirement identifier and level. ASVS 5.0 reorganized chapters from 4.0. |
| OWASP WSTG | Test techniques for hostile-input and browser checks | v4.2 current stable; v5.0 in development | Testing needs authorization and a non-production target. |
| OWASP XSS Prevention Cheat Sheet | Contextual encoding and output rules | Living document; accessed 2026-12-07 | Primary practical reference for encoding by context. |
| OWASP CSRF Prevention Cheat Sheet | Token, Origin and Fetch Metadata defences | Living document; accessed 2026-12-07 | Combine with the session model from `authentication-sessions`. |
| OWASP SSRF Prevention Cheat Sheet | Destination allowlisting and network controls | Living document; accessed 2026-12-07 | Pair with egress isolation; application checks alone are insufficient. |
| OWASP CSP Cheat Sheet | Policy design, nonces and reporting | Living document; accessed 2026-12-07 | Confirm browser support for the directives you use. |
| OWASP File Upload Cheat Sheet | Upload intake, storage and serving | Living document; accessed 2026-12-07 | Pair with parser limits and an isolated serving origin. |
| RFC 9110 | HTTP semantics, methods, redirects and content metadata | June 2022; Internet Standard | Use for protocol behavior, not browser policy. |
| RFC 6265 + rfc6265bis | Cookie model and current browser-facing draft | RFC 6265 April 2011; draft-ietf-httpbis-rfc6265bis-22 active Internet-Draft | Browser behavior can lead or lag the draft; test the real client. |
| RFC 6797 | HSTS behavior | November 2012; Standards Track | Preload rules are separate from the RFC; check the preload project. |
| CSP Level 3 | Nonces, hashes, `strict-dynamic`, reporting | W3C Working Draft 27 October 2026 | A Working Draft, not a final Recommendation. |
| Trusted Types | DOM sink hardening | W3C Working Draft 7 October 2026 | Browser support varies; keep contextual encoding as the primary control. |
| Fetch Metadata | `Sec-Fetch-*` request context headers | W3C Working Draft 21 September 2026 | Not every client sends them; combine with tokens and Origin checks. |
| MDN | `Set-Cookie`, CORS, CSP and SameSite reference | Living documentation; accessed 2026-12-07 | Good for behavior summaries; verify against the deployed browser. |
| CWE-79, CWE-89, CWE-352, CWE-918 | Weakness definitions for reporting | Current entries; accessed 2026-12-07 | Names for findings, not a threat model. |

## Citation guidance

- For a control, cite the standard and the requirement: "ASVS 5.0.0, a web frontend security requirement; verified 2026-12-07."
- For browser behavior, cite the specification and the observed browser version: "CSP Level 3 WD; observed in Chromium `<version>` on staging."
- For a framework default, cite the framework documentation and installed version. Do not generalize across majors.
- For an RFC, name the number and date. Do not describe a draft as a standard.
- For internal evidence, give the route, environment, request and observed response. Redact cookies and tokens.

Never cite a source you did not open. A search result, a blog summary or a scanner rule description is not the standard.

## Edition-dependent claims

These must be re-checked before a deliverable repeats them:

- OWASP Top 10 category names and ordering changed in the 2025 release.
- ASVS 5.0 requirement identifiers and chapter structure differ from 4.0.
- WSTG stable version and test identifiers; the project may publish a newer edition.
- CSP directive behavior, reporting names and `strict-dynamic` interactions by browser version.
- Cookie prefixes, `SameSite` defaults, third-party cookie restrictions and partitioned-cookie support.
- HSTS preload submission requirements and removal timelines.
- Fetch Metadata header availability across browsers, proxies and API clients.
- Trusted Types enforcement and sink coverage outside Chromium-based browsers.
- Framework-specific auto-escaping, CSRF defaults, header defaults and middleware order.

## Recording evidence

| Claim | Evidence to record |
|---|---|
| "CSP is enforced" | Exact header value from the deployed host, response date, route and browser console result. |
| "Cookies are host-only" | Observed `Set-Cookie` with name, prefix, `Secure`, `HttpOnly`, `SameSite`, `Path`, `Domain`. |
| "CORS allows only our origin" | Preflight and actual response for an allowed and a disallowed origin. |
| "SSRF is blocked" | Payload, expected rejection, observed rejection and the independent egress test. |
| "Uploads cannot execute" | Served `Content-Type`, `Content-Disposition`, origin and browser result. |
| "The sink is parameterized" | Code location, query construction, and a negative test result. |

Do not record full tokens, cookies, personal data or live exploit payloads as evidence. Keep the minimum proof and rotate anything exposed.

## Retrieval log for this revision

| Date | Check | Result |
|---|---|---|
| 2026-12-07 | OWASP Top 10 site | Redirects to the 2025 release; A01–A10 listed. |
| 2026-12-07 | OWASP ASVS site | ASVS 5.0.0 shown as published 30 May 2025. |
| 2026-12-07 | W3C Fetch Metadata | Working Draft dated 21 September 2026. |
| 2026-12-07 | W3C CSP Level 3 | Working Draft dated 27 October 2026. |
| 2026-12-07 | W3C Trusted Types | Working Draft dated 7 October 2026. |
| 2026-12-07 | IETF Datatracker | rfc6265bis revision 22, active Internet-Draft. |

This records what was checked, not a claim that every page was read in full. Re-verify before quoting in a deliverable.

## Sources

- OWASP, *Top 10:2025*, https://owasp.org/Top10/2025/ — accessed 2026-12-07.
- OWASP, *API Security Top 10:2023*, https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0.0*, https://asvs.owasp.org/ — published 2025-05-30; accessed 2026-12-07.
- OWASP, *Web Security Testing Guide*, https://owasp.org/www-project-web-security-testing-guide/ — v4.2 stable; accessed 2026-12-07.
- OWASP Cheat Sheet Series, https://cheatsheetseries.owasp.org/ — XSS, CSRF, SSRF, CSP, File Upload and related sheets; accessed 2026-12-07.
- IETF, *RFC 9110, HTTP Semantics*, https://www.rfc-editor.org/rfc/rfc9110 — June 2022; accessed 2026-12-07.
- IETF, *RFC 6265*, https://www.rfc-editor.org/rfc/rfc6265 — April 2011; and *draft-ietf-httpbis-rfc6265bis-22* — accessed 2026-12-07.
- IETF, *RFC 6797, HTTP Strict Transport Security*, https://www.rfc-editor.org/rfc/rfc6797 — November 2012; accessed 2026-12-07.
- W3C, *Content Security Policy Level 3*, https://www.w3.org/TR/CSP3/ — Working Draft 27 October 2026.
- W3C, *Trusted Types*, https://www.w3.org/TR/trusted-types/ — Working Draft 7 October 2026.
- W3C, *Fetch Metadata Request Headers*, https://www.w3.org/TR/fetch-metadata/ — Working Draft 21 September 2026.
- MDN Web Docs, https://developer.mozilla.org/ — *Set-Cookie*, *Content-Security-Policy*, *CORS* and *SameSite*; accessed 2026-12-07.
- MITRE, *CWE-79*, *CWE-89*, *CWE-352*, *CWE-918*, https://cwe.mitre.org/ — current entries; accessed 2026-12-07.

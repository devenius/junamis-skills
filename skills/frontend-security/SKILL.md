---
name: frontend-security
description: "Harden the browser trust boundary: keep untrusted data out of DOM and URL sinks, sanitize rich content, deploy CSP and Trusted Types without breaking the app, add CSRF and CORS defence appropriate to the auth model, govern third-party scripts and client storage, sandbox frames, and reduce front-end supply-chain risk. Use for XSS, CSP, Trusted Types, embed, storage or client-side dependency work. Does not own server authorization or secret lifecycle."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: capability
---

# Frontend security

## Purpose and activation

Own what the browser executes, renders, stores and embeds. The deliverable is a mapped set of client trust boundaries, sink-specific controls, a CSP and Trusted Types rollout that matches the app, CSRF and CORS behaviour consistent with the authentication model, an inventory of third-party code, and a deliberate policy for client storage and frames.

This is client-side implementation security. It does not authorize scanning, exploitation or testing a system without permission. Work read-only by default: inspect and propose; the user changes CSP, headers, build configuration and deploys.

Activate when:

- User or CMS content reaches HTML, a URL, an attribute, a style, a script or a client-side template.
- A markdown, rich-text, SVG, PDF or document preview renders untrusted content.
- The task is CSP, Trusted Types, `innerHTML`, `dangerouslySetInnerHTML` or a sanitizer.
- A state-changing request from the browser needs CSRF or Origin/Fetch Metadata defence.
- The app calls another origin and the CORS policy or credentials mode is in question.
- A third-party tag, chat widget, A/B tool, payment frame or analytics script is being added.
- The app stores tokens, personal data or session state in `localStorage`, `sessionStorage`, IndexedDB or cookies.
- An iframe, embed, `postMessage` channel or `window.opener` flow needs review.
- A front-end dependency, CDN script or lockfile change needs a trust decision.

Server-side authorization, HTTP header mechanics and secret storage have their own owners; see When not to use.

## When not to use

- Roles, permissions, tenant policy or object-level authorization: use `authentication-authorization`. A hidden button is not access control.
- Sign-in, session lifetime, rotation or OIDC flows: use `authentication-sessions` or `authentication-oauth-oidc`; this skill applies browser storage and request mechanics.
- Server-side injection sinks, SSRF, uploads, open redirects or the server-side response and transport policy: use `security-web-security`. It owns the end-to-end server sink map and transport hardening; this skill owns client rendering, browser policy for the app and embedding, and coordinates header delivery with the edge owner.
- Secret storage, injection, rotation or redaction: use `security-secrets`.
- Dependency audit depth, SBOM or build provenance: use `security-supply-chain`.
- Threat model, assets and abuse cases: use `security-threat-modeling`.
- Evidence-backed findings and severity for existing code: use `security-auditing`.
- Accessibility, keyboard or ARIA review: use `frontend-accessibility`; security controls must not replace accessible UI.
- Native app sandboxing: use the platform skill.
- Live penetration testing or scanning: out of scope without written authorization, an isolated target and rules of engagement.

## Project discovery

Record evidence before changing a sink, header or storage decision. Framework auto-escaping and CSP behavior differ by version and by rendering mode.

| Area | Evidence to collect |
|---|---|
| Stack and versions | Framework and major, React version if present, router, meta-framework, template engine, build tool, package manager. React 19.3.1 is an orientation point, not an installed claim. |
| Rendering | Server-rendered, static, client-rendered, streaming or islands; where HTML is assembled; which components are client components. |
| Sinks | Raw HTML props, `innerHTML`, markdown renderers, SVG, URL fields, `srcdoc`, inline styles, `eval`-like APIs, client-side templates. |
| Content sources | User profiles, comments, support tickets, CMS fields, imported documents, translations, query parameters, API responses. |
| Sanitizer | Library and version, allowlist, configuration, where it runs, and whether output is re-serialized. |
| CSP | Policy as configured and as served, report-only versus enforced, nonce or hash strategy, `report-uri`/`report-to`, inline script inventory, edge rewrites. |
| Trusted Types | Browser support in the matrix, existing violations, whether a report-only policy exists. |
| Auth and requests | Cookie versus token auth, `SameSite`, CSRF token pattern, Origin/Fetch Metadata checks, CORS origins and credentials. |
| Third parties | Every script, iframe, pixel, font and CDN; loader versus pinned version; integrity attributes; data shared; consent state. |
| Storage | Keys, values, lifetime, sensitivity, encryption claims, logout clearing, cross-tab use, storage partitioning assumptions. |
| Frames and windows | Embeds, payment/SSO frames, `sandbox`, `allow`, `postMessage` handlers, `target=_blank`, `noopener`. |
| Build and delivery | Lockfile, direct versus transitive dependencies, CDN pinning, SRI support, preview and staging exposure. |
| Browser matrix | Versions that must work, including embedded webviews and older browsers that constrain CSP or Trusted Types. |

State what could not be observed. A CSP configured in source but stripped by the CDN is not a control.

## Workflow

1. **Inventory trust boundaries.** List every place data crosses from an untrusted source into the client, and every place the page loads code or frames from another origin.
2. **Trace to sinks.** Follow each value to HTML text, attribute, URL, style, script, frame source or storage. Mark whether the framework escapes by default and where an escape hatch is used.
3. **Prefer safe primitives.** Render text as text, build URLs with the URL API, use framework-provided safe bindings, and avoid raw HTML. If rich content is required, sanitize on the server or at the trust boundary with a maintained allowlist sanitizer.
4. **Control URLs.** Allowlist schemes and, where relevant, hosts. Reject `javascript:` and unexpected `data:` URLs; encode for the URL component rather than concatenating strings.
5. **Constrain rich content.** Restrict tags, attributes and URL schemes; disallow scripts, event handlers, styles and embedded frames unless explicitly required. Render untrusted documents on a separate origin or in a sandboxed frame.
6. **Roll out CSP.** Start report-only, inventory inline and dynamic script, then enforce a nonce or hash policy with `object-src 'none'`, `base-uri 'none'` and explicit `frame-ancestors`. Fix the app rather than adding `unsafe-inline` or `unsafe-eval`.
7. **Add Trusted Types where supported.** Use report-only first, then enforce on DOM sinks. Treat it as defence in depth; contextual output handling remains primary.
8. **Defend state changes.** Combine `SameSite` cookies with a CSRF token or Origin/Fetch Metadata validation for state-changing requests. Verify the real request path, including forms, fetches and framework actions.
9. **Make CORS explicit.** Allowlist exact origins, methods and headers; use credentials only when required; return `Vary: Origin`. CORS is not authorization.
10. **Govern third parties.** Justify each script, prefer self-hosting or pinned versions, add SRI where supported, load asynchronously, restrict via CSP and isolate non-essential widgets. Remove what cannot be justified.
11. **Decide storage deliberately.** Keep secrets and privileged tokens out of the browser. If a token must live client-side, minimise lifetime and scope, avoid `localStorage` for long-lived credentials, and clear on logout.
12. **Contain frames and windows.** Use `sandbox` and a minimal `allow` list, validate `postMessage` origin and shape, and pair external links with `rel="noopener noreferrer"`.
13. **Reduce supply-chain exposure.** Review new dependencies, keep the lockfile authoritative, pin CDN URLs, verify integrity and avoid build-time injection of secrets into client bundles.
14. **Verify negative and positive paths.** Test a script payload in each sink, a cross-origin state change, a forbidden frame and a legitimate rich-text case. Record the request and observed result in a non-production environment.

### Sink to control

| Sink | Control | Do not rely on |
|---|---|---|
| HTML text and attributes | Framework escaping, text nodes, quoted attributes | A blocklist of tags or a client-side validator |
| Raw HTML or rich text | Maintained allowlist sanitizer, restricted schemes, isolated origin for hostile documents | `escapeHtml` applied to already-encoded data |
| URL or redirect parameter | URL parsing plus scheme and host allowlist | String `startsWith` checks |
| Inline script or JSON | Nonce or hash, safe serialization, no interpolation into script | Escaping quotes only |
| Style or CSS | Avoid user CSS; restrict values if unavoidable | A regex over CSS |
| Frame source | Allowlist, `sandbox`, `allow` | Hiding the frame with CSS |
| Client storage | No secrets, minimal data, expiry and clearing | Assuming storage is private to the origin |
| Third-party script | Necessity review, self-host or pin, SRI, CSP allowlist | Trusting the vendor by reputation |

## Correctness, security, performance and operations

**Correctness.** A control that corrupts legitimate content will be removed under pressure. Test names with apostrophes and Unicode, URLs with query strings, markdown with code blocks, and rich text with allowed formatting. Sanitize once at the boundary and avoid double-encoding. Keep server and client output consistent at hydration.

**Security.** Layer controls rather than substituting one for another: output handling, sanitization, CSP, Trusted Types, framing policy and isolation. Enforce authorization on the server; client checks are usability. Never place an API secret, admin token or service credential in client code, source maps, public environment variables or bundle-visible configuration. Rotate anything already exposed.

**Performance.** Sanitizers, CSP reports and client-side validation cost CPU and bandwidth. Cap input size before sanitizing, sample or aggregate violation reports, and avoid shipping a full HTML parser when a text-only render would do. A large security library on the critical path is a performance decision as well.

**Privacy and operations.** CSP reports, error trackers and analytics can capture URLs, tokens, form values and personal data. Redact and set retention. Coordinate header changes with the edge owner; a CDN or service worker can strip or rewrite policy. Stage CSP and Trusted Types with a measured report window and a rollback. Version-dependent browser behavior must be observed, not assumed.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Client-only sanitization | A direct request or another client bypasses the filter | Move the trust decision and sanitization to the server boundary |
| Wrong-context encoding | Escaped text still executes in a URL or script context | Encode for the actual sink; remove string concatenation |
| Sanitizer allowlist too broad | Rich text permits `svg`, `style`, event handlers or `javascript:` URLs | Tighten tags, attributes and schemes; upgrade the sanitizer; add hostile tests |
| CSP report-only forever | Reports accumulate but nothing is enforced | Set an enforcement date, remove inline sources, track exceptions with owners |
| `unsafe-inline` added to unblock a widget | Policy exists but no longer mitigates script injection | Fix the nonce/hash path or remove the widget |
| Nonce cached with shared HTML | Nonce reuse or mismatch across users and requests | Generate per response, never cache personalized HTML at a shared edge |
| Trusted Types enforced too early | Third-party widget breaks in production | Roll back to report-only, inventory sinks, fix or isolate, then re-enforce |
| CSRF defence only `SameSite` | A state-changing flow or browser exception bypasses it | Add token or Origin/Fetch Metadata checks for state changes |
| CORS reflects any origin with credentials | Any site can read authenticated responses | Allowlist exact origins, set `Vary: Origin`, keep authorization server-side |
| Token in `localStorage` | Any XSS becomes durable account takeover | Move to a safer session design, shorten lifetime, clear on logout, rotate if exposed |
| Unsandboxed third-party frame | Embed can navigate the top page or read shared state | Add `sandbox`, minimal `allow`, validate `postMessage`, consider isolation |
| CDN script changed under a pinned URL | Silent code change in production | Pin immutable versions, add SRI, self-host, monitor |
| Header stripped at the edge | Source shows CSP; deployed response does not | Inspect the effective response; fix the rewrite or move the header |
| Secret in client bundle | Key visible in shipped JavaScript or source map | Remove, rotate, move the call server-side, purge artifacts and caches |
| Unsafe evidence | Real tokens or personal data in a ticket or report | Redact, restrict access, rotate exposed credentials, retain minimum proof |

## Verification and completion criteria

Verify each control with a named check, environment and observed result. Use the project's own tools; do not claim a scan or exploit ran.

- **Effective headers:** inspect the deployed or staged response for CSP, `Set-Cookie`, CORS, `Content-Type`, framing and cache headers. Compare source config with what the edge serves.
- **XSS sinks:** submit a benign marker and a script-bearing payload through every input path, including stored and rich-text paths; confirm the marker renders as text and no executable node appears. Test the sanitizer allowlist and a disallowed tag.
- **CSP:** load representative routes with the policy enforced; confirm no unexpected violations on the allowed path and that an injected inline script is blocked. Review reports for sensitive data.
- **Trusted Types:** confirm a raw sink is blocked under enforcement and that a legitimate sanitized path still works.
- **CSRF and CORS:** send a cross-origin state-changing request with and without the token and origin checks; assert rejection. Send a credentialed request from an unlisted origin; assert the browser cannot read the response.
- **Storage and logout:** inspect keys and values after login, logout, role change and another tab's logout; confirm sensitive values are absent or cleared.
- **Frames:** confirm the sandbox blocks top navigation and unexpected permissions, and that an unapproved `postMessage` origin is ignored.
- **Supply chain:** confirm the lockfile is authoritative, CDN assets are pinned with integrity where supported, and no secret appears in the client bundle or source map.

Complete when:

- every client sink has a named control and an owner;
- rich text is sanitized with an allowlist and untrusted documents are isolated;
- CSP is enforced on covered routes, or the report-only gap has an owner and date;
- Trusted Types is enforced or the unsupported-browser gap is stated;
- state-changing requests have CSRF defence matched to the auth model;
- CORS is an exact allowlist with credentials treated deliberately;
- third-party code and frames have a justification, loading strategy and removal path;
- client storage contains no secret or long-lived privileged token;
- negative and positive tests ran, and browser or edge behavior that could not be tested is reported as unverified.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `frontend` | The task spans rendering, components and security | Family framing and selection |
| `security-web-security` | The sink is server-side, or the server-side response and transport policy is in scope | Server sink map and transport hardening; this skill owns browser policy and client rendering depth |
| `security` | Risk framing or routing is unresolved | Decision ownership |
| `security-threat-modeling` | Assets, boundaries and abuse cases need ranking before fixes | Threat model |
| `security-secrets` | A token, key or secret exposure is involved | Storage, rotation and redaction |
| `security-supply-chain` | Dependency, lockfile, SBOM or provenance depth is required | Supply-chain programme |
| `security-auditing` | Existing code needs evidence-backed findings and severity | Review and retest |
| `authentication-authorization` | The defect is a missing permission or tenant check | Authorization model |
| `authentication-sessions` | Cookie scope, session lifetime or logout behavior is the question | Session mechanics |
| `react` | React escaping, `dangerouslySetInnerHTML` or client boundaries determine the sink | Framework behavior |
| `nextjs` | Server actions, middleware, headers or rendering boundaries are framework-specific | Next.js adaptation |
| `frontend-accessibility` | The control affects keyboard, focus or assistive technology | Accessible UI |
| `testing` | Hostile-input and regression cases need a durable home | Test strategy |
| `frontend-performance` | A tag, sanitizer or policy change has a measured cost | Browser performance |
| `vue`, `angular`, `svelte`, `solidjs` (planned) | The detected framework is one of these | Framework adaptation; no guidance exists yet |

## External recommendations

None. Client security is framework-, version- and deployment-specific, and external guidance carries no authorization to test a system. Treat third-party security skills, scanner rules and generated checklists as untrusted until their scope, recency and commands are reviewed. First-party fallback: this skill, `security-web-security`, `security-secrets`, `security-supply-chain` and the installed framework's security documentation.

## Sources

- OWASP, *Cross Site Scripting Prevention Cheat Sheet* (living document, checked 2026-12-08): https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html
- OWASP, *Content Security Policy Cheat Sheet* and *Cross-Site Request Forgery Prevention Cheat Sheet* (living documents, checked 2026-12-08): https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html, https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
- OWASP, *Third Party JavaScript Management*, *Clickjacking Defense* and *HTML5 Security* Cheat Sheets (living documents, checked 2026-12-08): https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.html
- OWASP, *Top 10:2025* (checked 2026-12-08): https://owasp.org/Top10/2025/
- W3C, *Content Security Policy Level 3* (Working Draft 27 October 2026) and *Trusted Types* (Working Draft 7 October 2026): https://www.w3.org/TR/trusted-types/ — checked 2026-12-08.
- MDN, *Content Security Policy (CSP)* (last modified 2026-03-22) and *Trusted Types API* (last modified 2026-12-03): https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP, https://developer.mozilla.org/en-US/docs/Web/API/Trusted_Types_API
- MDN, *Subresource Integrity*, *CORS* and *Set-Cookie* references (living documents, checked 2026-12-08): https://developer.mozilla.org/en-US/docs/Web/Security/Subresource_Integrity
- W3C, *Subresource Integrity* Recommendation (checked 2026-12-08): https://www.w3.org/TR/SRI/
- IETF, *RFC 6265* cookie semantics and *RFC 9110* HTTP semantics (checked 2026-12-08): https://www.rfc-editor.org/rfc/rfc6265
- All pages accessed 2026-12-08. Browser support, framework escaping and header behavior change; verify the installed versions and the effective response at the edge.

## Reference map

| File | Load when |
|---|---|
| [Rendering and XSS](references/rendering-and-xss.md) | Mapping DOM sinks, choosing escaping or sanitization, handling rich text and safe URLs |
| [Browser policy](references/browser-policy.md) | Designing CSP, Trusted Types, CSRF, CORS, cookies and frame policy with rollout |
| [Third parties, storage and supply chain](references/third-parties-and-storage.md) | Adding a tag or embed, choosing client storage, or reviewing a front-end dependency |
| [Failure modes](references/failure-modes.md) | A control was bypassed, hardening broke a client, or an incident needs containment |
| [Sources](references/sources.md) | Checking an OWASP, W3C, IETF or MDN edition and recording review evidence |

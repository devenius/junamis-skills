# Frontend security sources

## When to load this reference

Load when checking a CSP, Trusted Types, CSRF, CORS, cookie or supply-chain claim, recording an edition and date, or deciding which authority owns a control.

## Primary standards

| Source | Supports | Status and date |
|---|---|---|
| [Content Security Policy Level 3](https://www.w3.org/TR/CSP3/) | Directives, nonce/hash behavior, reporting, `frame-ancestors` | W3C Working Draft 27 October 2026 |
| [Trusted Types](https://www.w3.org/TR/trusted-types/) | Typed DOM sinks, policies, enforcement | W3C Working Draft 7 October 2026 |
| [Subresource Integrity](https://www.w3.org/TR/SRI/) | Hash verification for fetched resources | W3C Recommendation |
| [RFC 6265](https://www.rfc-editor.org/rfc/rfc6265) | Cookie semantics and scope | IETF, April 2011 |
| [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110) | HTTP semantics, methods and headers | IETF, June 2022 |
| [URL Living Standard](https://url.spec.whatwg.org/) | URL parsing and serialization | WHATWG living standard |

## OWASP guidance

| Source | Supports | Status |
|---|---|---|
| [XSS Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) | Output encoding, sink categories, safe HTML | Living document |
| [Content Security Policy](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html) | Policy design and rollout | Living document |
| [CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) | Token, origin and `SameSite` controls | Living document |
| [Third Party JavaScript Management](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.html) | Vendor inventory, loading, integrity | Living document |
| [Clickjacking Defense](https://cheatsheetseries.owasp.org/cheatsheets/Clickjacking_Defense_Cheat_Sheet.html) | Framing policy and sandboxing | Living document |
| [HTML5 Security](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html) | Storage, messaging, frames, postMessage | Living document |
| [Top 10:2025](https://owasp.org/Top10/2025/) | Risk framing | 2025 edition |

## Reference documentation

| Source | Supports | Last modified |
|---|---|---|
| [MDN CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) | Directive behavior and examples | 2026-03-22 |
| [MDN Trusted Types API](https://developer.mozilla.org/en-US/docs/Web/API/Trusted_Types_API) | Browser API and support | 2026-12-03 |
| [MDN Subresource Integrity](https://developer.mozilla.org/en-US/docs/Web/Security/Subresource_Integrity) | `integrity` and `crossorigin` | Living document |
| [MDN CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) | Preflight, credentials, headers | Living document |
| [MDN Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie) | Attributes and prefixes | Living document |

All pages accessed 2026-12-08.

## Version statements used in this skill

- CSP Level 3 is a Working Draft; directive support and reporting behavior vary by browser. Verify the target matrix.
- Trusted Types is a Working Draft with partial browser support. Report-only is the safe first step; enforcement must be tested per browser.
- `frame-ancestors` is ignored in a `<meta>` element and must be an HTTP header.
- `SameSite=None` requires `Secure`; third-party cookie blocking can still prevent the cookie from being sent.
- CORS `*` is invalid with credentials; reflecting arbitrary origins is not an authorization control.
- SRI requires a stable, versioned resource and `crossorigin` for cross-origin fetches.
- React 19.3.1 is an authoring orientation point, not an installed version. Escape hatches and server-rendering behavior must be checked against the app's React and framework.

## How to use sources

1. Prefer the installed framework and browser documentation for behavior.
2. Use W3C and IETF documents for semantics, OWASP for control selection.
3. Treat cheat sheets as living documents; record the access date.
4. Do not treat a standard as browser support. Test the target matrix.
5. When a vendor recommends weakening a control, require an owner, scope, date and rollback.

## Related authorities

- Server-side sinks and full HTTP policy: `security-web-security`.
- Authorization model: `authentication-authorization`.
- Session mechanics: `authentication-sessions`.
- Secret lifecycle: `security-secrets`.
- Dependency and provenance programme: `security-supply-chain`.
- Threat model: `security-threat-modeling`.
- Evidence and severity: `security-auditing`.

## Sources

All external pages linked in this reference were opened on 2026-12-08. The Date column above records the publisher's last-updated date where provided.

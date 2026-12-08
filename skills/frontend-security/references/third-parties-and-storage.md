# Third parties, storage and supply chain

## When to load this reference

Load when adding or reviewing an external script, widget, frame, font or CDN asset, deciding what may live in client storage, or judging a front-end dependency change.

## Third-party inventory

Record one row per external resource before approving it.

| Field | Question | Example answer |
|---|---|---|
| Purpose | What user or business function does it serve? | Support chat, analytics, payment |
| Necessity | Can first-party code or a smaller vendor do it? | Required by contract |
| Owner | Who can remove or reconfigure it? | Marketing, payments, platform |
| Data shared | What leaves the browser, and is it personal data? | Email, page URL, order id |
| Loading | Sync, async, deferred, on interaction, on consent? | Deferred until idle |
| Source control | Pinned version, self-hosted, tag manager? | Self-hosted, pinned hash |
| Integrity | SRI or equivalent verification? | `integrity` on the pinned file |
| CSP impact | Which directive and hosts must allow it? | `script-src https://cdn.example` |
| Failure | What happens if it is blocked or slow? | Core flow continues |
| Consent | Which consent state gates it? | Analytics category |
| Removal | What breaks and who approves? | None; remove after review |

Third-party code runs with the page's privileges. A vendor compromise, a changed tag or a malicious update is equivalent to an XSS on your origin unless it is isolated.

## Loading and isolation

| Technique | Use when | Limit |
|---|---|---|
| Self-host a pinned build | The license permits and the script is stable | You own updates and security patches |
| Pin an immutable version plus SRI | A CDN is required | The vendor must publish versioned, hashable files |
| Defer or load on interaction | The feature is not needed for first paint | The feature must have a placeholder and failure state |
| Load after consent | Regulation or policy requires it | Consent state must be accurate and testable |
| Sandboxed iframe | Content is untrusted or independent | Communication needs a validated `postMessage` contract |
| Separate origin | Documents or user HTML must not share origin privileges | Hosting and cookie scope must be separated |
| Tag manager | Non-engineers must manage tags | It becomes a privileged script loader; govern it tightly |

Do not accept a vendor instruction to add `unsafe-inline` or `unsafe-eval` without an owner, a scope and a removal plan. A tag that requires either should be isolated or replaced.

## SRI and CDN assets

- `integrity` verifies that a fetched file matches a known hash. It requires `crossorigin` for cross-origin requests.
- SRI protects against a changed file, not against a malicious initial file or a compromised page that chooses the hash.
- A URL that serves different content over time cannot be pinned with SRI. Require versioned URLs.
- Fonts, styles and scripts can carry integrity; verify browser behavior for the specific resource type.
- `Content-Security-Policy: require-sri-for` is not a reliable cross-browser control; do not depend on it alone.
- Prefer self-hosting for small, stable libraries and keep the lockfile authoritative.

## Dependencies and build

| Risk | Check | Control |
|---|---|---|
| Typosquatted package | Name, publisher, repository, download history | Approve exact package and version |
| Install script | `preinstall`/`postinstall` behavior | Disable scripts where possible or review them |
| Unpinned range | Lockfile drift | Commit the lockfile; use frozen installs in CI |
| Transitive surprise | Dependency tree and bundle report | Review new transitive packages and bundle growth |
| Compromised maintainer | Advisory, provenance, signature | Pin, monitor advisories, have a rollback |
| Build-time secret | Environment variables exposed to client bundles | Only public values in client config; scan the artifact |
| Source map leak | Public maps with source and comments | Restrict access or exclude from production |
| CDN substitution | Remote asset changes | Pin and verify, or self-host |

A package that runs at build time is also part of the supply chain. Review CI permissions and generated artifacts, not only runtime imports. Deeper programme work belongs to `security-supply-chain`.

## Client storage decision

| Data | Acceptable location | Notes |
|---|---|---|
| Theme, locale, dismissed notice | `localStorage` | Non-sensitive; validate on read |
| Draft form text | Memory or scoped storage | Clear on submit; avoid personal data on shared devices |
| Short-lived access token | Memory where architecture allows | Lost on reload; prefer a server session |
| Refresh token | Not in script-readable storage | Use `HttpOnly`, `Secure`, scoped cookie when the design requires it |
| Personal or regulated data | Server, not browser storage | Minimise what reaches the client at all |
| Encryption key | Nowhere client-side | A shipped key is not a secret |

Read stored values as untrusted input: parse defensively, validate shape, expire old entries and never `eval` them. Clear sensitive keys on logout, role change, account switch and token expiry. Consider other tabs and a shared-device scenario.

## Frames and embeds

- Sandbox untrusted content without `allow-scripts` and `allow-same-origin` together.
- Allow only the permissions the embed needs; each token widens the attack surface.
- Validate `postMessage` by exact origin and schema, and reply to a specific origin, not `*`.
- Do not put secrets or privileged tokens in a URL passed to an iframe.
- Use `frame-ancestors` to control who embeds you, and test payment and SSO frames explicitly.
- External links opened in a new tab need `noopener`; add `noreferrer` when the referrer would leak data.

## Review checklist

- Is the third party necessary, owned and removable?
- What data leaves the browser, and is it minimised?
- Is the asset pinned and integrity-checked, or self-hosted?
- Does CSP allow only the required hosts and directives?
- Is there a failure state when the script is blocked or slow?
- Is consent applied before any non-essential load?
- Does the dependency add install scripts, bundle weight or transitive risk?
- Is any secret or long-lived token present in the client artifact?
- Are frames sandboxed and messages origin-checked?
- Is there evidence for the allowed path and the blocked path?

## Sources

- OWASP, *Third Party JavaScript Management Cheat Sheet* (living document, checked 2026-12-08): https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.html
- OWASP, *HTML5 Security Cheat Sheet* (living document, checked 2026-12-08): https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html
- W3C, *Subresource Integrity* Recommendation (checked 2026-12-08): https://www.w3.org/TR/SRI/
- MDN, *Subresource Integrity* (living document, checked 2026-12-08): https://developer.mozilla.org/en-US/docs/Web/Security/Subresource_Integrity
- MDN, *Set-Cookie* (living document, checked 2026-12-08): https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie
- OWASP, *Clickjacking Defense Cheat Sheet* (living document, checked 2026-12-08): https://cheatsheetseries.owasp.org/cheatsheets/Clickjacking_Defense_Cheat_Sheet.html

# Session sources and version notes

## When to load this reference

Load when you need the exact standard or browser page behind a session, cookie, expiry or revocation claim; when recording review evidence; or when deciding whether a behaviour is specified, implemented by the browser/framework, or merely a project convention.

## Source register

| Source | Supports | Version/date | Checked |
|---|---|---|---|
| [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) | Session ID, timeout, renewal, logout and cookie guidance | Living document | 2026-12-07 |
| [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) | Token, origin and SameSite interaction | Living document | 2026-12-07 |
| [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) | Session-management verification requirements | 5.0.0, 2025-05-30 | 2026-12-07 |
| [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) | Authentication, reauthentication and session requirements | Final, July 2025 | 2026-12-07 |
| [RFC 6265](https://www.rfc-editor.org/rfc/rfc6265) | Cookie state, attributes, expiry and scope | April 2011 | 2026-12-07 |
| [RFC 6265bis draft](https://datatracker.ietf.org/doc/draft-ietf-httpbis-rfc6265bis/) | Cookie prefixes, SameSite and modern browser rules | In progress; version changes | 2026-12-07 |
| [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700) | OAuth 2.0 security BCP, refresh rotation and reuse detection | January 2025 | 2026-12-07 |
| [RFC 7009](https://www.rfc-editor.org/rfc/rfc7009) | Token revocation endpoint semantics | August 2013 | 2026-12-07 |
| [RFC 6749](https://www.rfc-editor.org/rfc/rfc6749) / [RFC 6750](https://www.rfc-editor.org/rfc/rfc6750) | OAuth framework and bearer-token usage | October 2012 | 2026-12-07 |
| [OpenID Connect RP-Initiated Logout](https://openid.net/specs/openid-connect-rpinitiated-1_0.html) | Provider logout request and post-logout redirect | Final, September 2022 | 2026-12-07 |
| [CWE-384](https://cwe.mitre.org/data/definitions/384.html) / [CWE-613](https://cwe.mitre.org/data/definitions/613.html) | Session fixation and insufficient expiration | Current entries | 2026-12-07 |
| [MDN cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies) | `Set-Cookie`, prefixes, `SameSite` and browser behaviour | Living documentation | 2026-12-07 |
| [Authelia session](https://www.authelia.com/configuration/session/introduction/) | Multi-domain cookie config (`domain`, `authelia_url`), session secret and lifetimes | 4.39.28 (2026-09-17); docs 2026-09-25 | 2026-12-09 |
| [Authelia Redis](https://www.authelia.com/configuration/session/redis/) | Redis session provider and Sentinel HA | Docs current | 2026-12-09 |

## Claims and their sources

| Claim | Source | Caveat |
|---|---|---|
| Session identifiers must be unpredictable and not encode user data | OWASP Session Management Cheat Sheet; ASVS session chapter | Entropy wording and minimums vary by edition; use the installed edition and a CSPRNG. |
| A new session must be created after authentication | OWASP; CWE-384 | The exact fixation test depends on the framework; verify the old ID fails. |
| Idle and absolute timeouts should both exist | OWASP; NIST SP 800-63B-4 | Values are product- and assurance-level decisions, not a single universal number. |
| Reauthentication intervals depend on assurance level | NIST SP 800-63B-4 | Confirm the final edition and the applicable AAL before quoting a value. |
| `__Host-` requires `Secure`, `Path=/` and no `Domain` | RFC 6265bis draft; MDN | Browser enforcement and timing vary; test the deployed clients. |
| `SameSite=None` requires `Secure` | RFC 6265bis draft; MDN | Some browsers reject or partition such cookies; confirm the cross-site flow. |
| Refresh tokens should rotate and detect reuse | RFC 9700 | The BCP recommends rotation for public clients and reuse detection; token format and storage remain design choices. |
| Revocation endpoints are idempotent and may return success for an unknown token | RFC 7009 | This is OAuth token revocation, not a mandate for application session tables. |
| RP-initiated logout is a provider request, not proof of local revocation | OpenID Connect RP-Initiated Logout | The relying party must still invalidate its own session. |
| Session IDs and tokens must not appear in logs or URLs | OWASP; CWE-613 context | Logging frameworks can capture query strings and headers by default; verify redaction. |

## Status notes

- **OWASP cheat sheets are living documents.** Link to the current page and record the access date; do not describe a cheat sheet as a standard.
- **NIST SP 800-63B-4 is a final guideline, not a product manual.** It sets assurance-based requirements; the exact reauthentication intervals must be read from the final text.
- **RFC 6265bis is still a draft.** Prefix and `SameSite` behaviour is enforced by browsers, so the deployed browser version and the observed `Set-Cookie` outrank the draft text.
- **RFC 9700 is recent.** Older OAuth guidance may recommend long-lived refresh tokens without rotation; do not copy it into a new public-client design.
- **RP-initiated logout does not cover every provider.** Back-channel logout, front-channel logout and local-only logout have different guarantees; confirm what the selected provider supports.
- **Framework session defaults change by major version.** Cookie name, `SameSite`, signing, rolling expiry and store behaviour must be checked in the installed version.

## Discovery order

1. The observed `Set-Cookie`, the session record and the logout response in a non-production environment.
2. The deployed browser, framework and session-store versions and configuration.
3. The OWASP/NIST requirement for the intended assurance level.
4. The RFC or living standard for protocol and cookie semantics.
5. A provider document only after its version and logout capabilities are confirmed.

## Verification log

For each claim, record the source, section or page date, access date, and whether it was **documented**, **observed in this project**, or **assumed**. A link without a date is weak evidence for a living page. If a page cannot be opened, keep the claim unverified and say so.

## What this skill does not source

- Credential verification, password policy, MFA and reset: `authentication-credentials`.
- OAuth/OIDC authorization flow, token validation and provider setup: `authentication-oauth-oidc`.
- Business authorization rules: `authentication-authorization`.
- Signing-key custody and rotation mechanics: `security-secrets`.
- Browser hardening beyond cookies: `security-web-security` and the deployed browser documentation.
- Framework-specific session APIs: the installed framework documentation.

## Sources

- OWASP, *Session Management Cheat Sheet* and *Cross-Site Request Forgery Prevention Cheat Sheet*, living documents — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0.0*, published 2025-05-30, session-management chapter — accessed 2026-12-07.
- NIST, *SP 800-63B-4, Digital Identity Guidelines: Authentication and Authenticator Management*, final, July 2025 — accessed 2026-12-07.
- IETF, *RFC 6265, HTTP State Management Mechanism*, April 2011, and `draft-ietf-httpbis-rfc6265bis`, in progress — accessed 2026-12-07.
- IETF, *RFC 9700, Best Current Practice for OAuth 2.0 Security*, January 2025 — accessed 2026-12-07.
- IETF, *RFC 7009, OAuth 2.0 Token Revocation*, August 2013; *RFC 6749*, October 2012; *RFC 6750*, October 2012 — accessed 2026-12-07.
- OpenID Foundation, *OpenID Connect RP-Initiated Logout 1.0*, final, September 2022, https://openid.net/specs/openid-connect-rpinitiated-1_0.html — accessed 2026-12-07.
- MITRE, *CWE-384: Session Fixation* and *CWE-613: Insufficient Session Expiration*, current entries — accessed 2026-12-07.
- MDN, *Using HTTP cookies*, *Set-Cookie* and *Cookie prefixes*, living documentation — accessed 2026-12-07.

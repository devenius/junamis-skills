# Credential sources

## When to load this reference

Load when checking which standard, edition or date supports a hashing, reset, MFA or abuse claim; when recording review evidence; or when deciding whether a statement is documented, observed in the project or an assumption. Prefer the installed library and observed behavior over any register entry.

## Source register

| Source | Supports | Edition or date | Checked |
|---|---|---|---|
| [OWASP Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) | Argon2id/scrypt/bcrypt/PBKDF2 parameters, salting, peppering, work-factor upgrades | Living page | 2026-12-07 |
| [OWASP Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) | Password policy, uniform errors, reset and MFA expectations | Living page | 2026-12-07 |
| [OWASP Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) | Reset token entropy, TTL, single use, origin and notification | Living page | 2026-12-07 |
| [OWASP Multifactor Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html) | Factor types, enrollment, recovery and step-up | Living page | 2026-12-07 |
| [OWASP Credential Stuffing Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html) | Enumeration, rate limits, lockout tradeoffs, breach checks | Living page | 2026-12-07 |
| [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) | Password length, blocklist, rotation, hashing, rate limiting, authenticator lifecycle | Published July 2025 | 2026-12-07 |
| [RFC 9106](https://www.rfc-editor.org/rfc/rfc9106) | Argon2 algorithm, parameter definitions and tuning | September 2021 | 2026-12-07 |
| [RFC 7914](https://www.rfc-editor.org/rfc/rfc7914) | scrypt parameters and memory cost | August 2016 | 2026-12-07 |
| [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238) | TOTP time-step and validation window | May 2011 | 2026-12-07 |
| [RFC 4226](https://www.rfc-editor.org/rfc/rfc4226) | HOTP counter model and replay considerations | December 2005 | 2026-12-07 |
| [W3C WebAuthn Level 3](https://www.w3.org/TR/webauthn-3/) | Registration, assertion verification, RP ID, origin, counters, backup state | Recommendation 2026-08-25 | 2026-12-07 |
| [FIDO Alliance specifications](https://fidoalliance.org/specifications/) | CTAP, authenticator assurance, attestation | Living index | 2026-12-07 |
| [Have I Been Pwned API v3](https://haveibeenpwned.com/API/v3) | Pwned Passwords range query and k-anonymity | Living documentation | 2026-12-07 |
| [OWASP ASVS 5.0](https://owasp.org/www-project-application-security-verification-standard/) | Authentication verification requirements and levels | 5.0, 2025-05-30 | 2026-12-07 |

## Version statements used in this skill

- **NIST SP 800-63B-4 (July 2025) supersedes SP 800-63B.** It requires a minimum of 15 characters for a single-factor password and allows 8 when the password is one factor of MFA. It requires a blocklist comparison at set/change, forbids composition rules and periodic rotation, and expects the hashing cost to rise over time. Older 8-character-only advice is out of date.
- **OWASP parameter values are minimums.** Argon2id 19 MiB/t=2/p=1, scrypt N=2^17/r=8/p=1, bcrypt cost 10 and PBKDF2-HMAC-SHA-256 600,000 are floors, not universal production settings. The current page also lists equivalent higher-memory/lower-iteration Argon2id sets.
- **bcrypt truncates at 72 bytes in most implementations.** A password policy that accepts longer input without handling this stores a weaker secret than the user believes. Pre-hashing with a fast hash before bcrypt is not a safe default.
- **WebAuthn Level 3 is a W3C Recommendation dated 2026-08-25.** It adds related-origin and credential-signal APIs and clarifies backup state (`BE`/`BS`). Browsers and authenticators differ in support; a synced passkey is a multi-device credential, not a hardware-bound authenticator.
- **TOTP skew is a policy choice.** RFC 6238 defines the time step; the accepted window and replay defense are verifier decisions. A ±1 step window is common, not mandated.
- **The Pwned Passwords API is an external service.** Availability, rate limits and terms can change; a failed lookup must not block legitimate password setting unless the product explicitly chooses fail-closed.

## How to use sources

1. **Prefer the project.** Read the installed library version, the stored hash, the actual reset email and the response headers before citing documentation.
2. **Cite the claim, not the topic.** Name the section, parameter set or date that supports the specific statement.
3. **Separate documented fact, observed behavior and assumption.** Label the third and do not present it as a guarantee.
4. **Do not launder an example.** A snippet in a cheat sheet is not evidence that this application's parameters, token flow or factor policy work. Test it.
5. **Do not cite a page you did not open.** If a source is unreachable, keep the claim unverified.
6. **Record the access date.** OWASP pages and library docs are living; an undated claim cannot be rechecked.
7. **Prefer primary guidance.** The library decides its API; NIST, IETF and W3C decide the requirements and protocol semantics; OWASP consolidates practice.

## What this skill does not source

- Session cookie, expiry, rotation and logout behavior: use `authentication-sessions`.
- OAuth/OIDC protocol, PKCE, token validation and provider logout: use `authentication-oauth-oidc`.
- Authorization policy, roles and tenant membership: use `authentication-authorization`.
- Secret storage, key management and rotation infrastructure: use `security-secrets` (planned).
- CSRF, XSS, open redirect and cookie hardening: use `security-web-security` (planned).
- Legal, regulatory or breach-notification conclusions: the project's compliance owner.

## Sources

- OWASP, *Password Storage Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Authentication Cheat Sheet*, *Forgot Password Cheat Sheet*, *Multifactor Authentication Cheat Sheet* and *Credential Stuffing Prevention Cheat Sheet*, living pages. https://cheatsheetseries.owasp.org/ — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0*, 2025-05-30. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-07.
- NIST, *SP 800-63B-4: Digital Identity Guidelines — Authentication and Lifecycle Management*, July 2025. https://pages.nist.gov/800-63-4/sp800-63b.html — accessed 2026-12-07.
- IETF, RFC 9106 (September 2021), RFC 7914 (August 2016), RFC 6238 (May 2011) and RFC 4226 (December 2005). https://www.rfc-editor.org/ — accessed 2026-12-07.
- W3C, *Web Authentication: An API for accessing Public Key Credentials Level 3*, Recommendation 2026-08-25. https://www.w3.org/TR/webauthn-3/ — accessed 2026-12-07.
- FIDO Alliance, *Specifications*, living index. https://fidoalliance.org/specifications/ — accessed 2026-12-07.
- Have I Been Pwned, *Pwned Passwords API v3*, living documentation. https://haveibeenpwned.com/API/v3 — accessed 2026-12-07.

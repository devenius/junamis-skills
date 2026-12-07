---
id: authentication-credentials
status: planned
kind: capability
category: security-identity
family: authentication
title: "password hashing, verification, reset and MFA"
updated: 2026-12-07
---

# `authentication-credentials` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the credential itself: how a password or authenticator secret is enrolled, stored, verified, rehashed, reset and revoked. It covers password policy, hashing parameters, timing-safe verification, breach checks, rate limiting and enumeration-resistant errors, reset and email-verification tokens, TOTP and WebAuthn/passkey enrollment, recovery codes, step-up authentication and the invalidation that follows a credential change.

It does not own the session that persists after login (`authentication-sessions`), the OAuth/OIDC protocol (`authentication-oauth-oidc`), authorization policy (`authentication-authorization`) or the identity-provider integration (`identity-providers`). It consumes the provider's supported credential APIs rather than reimplementing them.

## Activation boundary

- Positive: "Review our bcrypt cost, add Argon2id rehashing and fix the password reset flow."
- Positive: "Add TOTP and recovery codes for admin users, with step-up for billing changes."
- Positive: "Prevent account enumeration and credential stuffing on the login endpoint without locking out legitimate users."
- Negative: "Design the session cookie and logout behavior." Use `authentication-sessions`.
- Negative: "Add Google sign-in." Use `authentication-oauth-oidc`.
- Negative: "Decide which roles can approve refunds." Use `authentication-authorization`.
- Negative: "Store the SMTP password used for reset emails." Use `security-secrets`.

## Topics to author

- Password policy: minimum length, maximum length and input handling, Unicode normalization, allow password managers and paste, no composition or periodic rotation requirements, breach-corpus checks, and a documented rationale tied to the current NIST guidance. Avoid arbitrary complexity rules that push users toward predictable patterns.
- Hashing: Argon2id parameters (memory, iterations, parallelism), bcrypt cost and 72-byte input limit, scrypt parameters, PBKDF2 only for compatibility; per-password salt; versioned hash format; parameter upgrade on successful login; pepper or keyed-hash handling in a secret manager; benchmark on the deployment hardware.
- Verification: constant-time comparison, uniform error and timing for unknown user versus wrong password, dummy hash work for unknown users, rate limiting per account and per IP, progressive delays or lockout policy that resists denial of service, and monitoring for stuffing patterns.
- Enrollment and storage of MFA: TOTP secret generation, issuer and account labeling, clock skew window, replay prevention, encrypted secret at rest, recovery-code generation and hashing, WebAuthn credential ID and public key storage, sign-count handling, and backup-factor policy.
- MFA UX and recovery: primary and backup factors, enrollment enforcement by role or risk, step-up for sensitive operations, factor reset verification, lost-device path, and the rule that recovery must not silently downgrade to email-only.
- Passkeys and WebAuthn: relying party ID and origin binding, user verification requirement, resident versus non-resident credentials, conditional UI, account discovery, attestation policy and cross-device flows. Do not treat a synced passkey as equivalent to a hardware-bound authenticator without stating the assurance difference.
- Password reset: token generation with sufficient entropy, storage as a hash, single use, short TTL, binding to the account and purpose, invalidation of prior tokens, no token in logs or referrers, host-header and redirect validation, and session revocation after reset.
- Email verification and change: token semantics, expiry, resend throttling, old-address notification, re-authentication before email change, and the rule that an unverified address cannot be used for account recovery or implicit linking.
- Credential change invalidation: what happens to sessions, refresh tokens, API keys, trusted devices and recovery codes after password change, MFA reset or email change. Define whether other sessions are revoked and how the user is notified.
- Abuse defenses: credential stuffing, phishing-resistant factors, breached-password checks, notification of new device or factor, impossible-travel or risk signals as advisory inputs, and support-desk verification against social engineering.
- Migration: legacy hash formats, lazy rehash, forced reset for unsupported hashes, dual verification during cutover, and preserving account access without weakening the target.
- Privacy and observability: never log passwords, TOTP codes, reset tokens or full WebAuthn challenges; record factor type and result, not secrets; retain security events per policy.

## Likely workflow

1. **Discover.** Identify the auth library or provider, hash algorithm and parameters, password policy, MFA support, reset flow and session invalidation behavior. Read the actual login, registration, reset and factor-enrollment code.
2. **Classify the credential surface.** Password, passkey, TOTP, recovery code, email link, security question (discourage) and provider-delegated credential. Note which are primary, backup and recovery.
3. **Fix storage first.** Use the platform's maintained hashing implementation. Choose parameters by benchmarking on production-like hardware; record the target verification time and the upgrade path. Never invent a hash construction.
4. **Make verification uniform.** Use one response for unknown account, wrong password and disabled account where policy permits, perform comparable work for unknown users, and add rate limits that do not create an easy account-lockout vector.
5. **Harden enrollment.** Require a verified session and recent re-authentication to add or replace a factor. Show the factor once, store only what is needed, and issue recovery codes at the same time.
6. **Design reset and recovery.** Single-use hashed tokens, short TTL, purpose binding, redirect allowlist, revocation of active sessions, notification to the old address, and a support path with strong identity verification.
7. **Define step-up.** List operations that require a fresh factor (email change, MFA reset, payout details, admin grant) and the freshness window. Implement it server-side, not by hiding UI.
8. **Test abuse and failure.** Correct password, wrong password, unknown user, breached password, expired reset, reused reset, TOTP replay, lost factor, revoked session and concurrent reset requests. Verify uniform responses and rate-limit behavior.
9. **Migrate cautiously.** Rehash on successful login where possible; force reset only for hashes that cannot be verified safely. Dual-run and monitor failure rates; provide support.
10. **Report.** State the algorithm and parameters, the reset and MFA policy, the invalidation matrix, the tests run, the unsupported legacy cases and any production action the user must perform.

## Failure modes and safety

- **Fast or unsalted hashes.** MD5, SHA-1, plain SHA-256 or a single global salt. Treat as compromised on disclosure, migrate and rehash; do not merely add a salt in place.
- **Parameter downgrade under load.** Hashing cost is reduced to fix latency, weakening every stored password. Benchmark and scale capacity instead; record any approved change.
- **User enumeration.** Different errors, status codes or response times reveal registered accounts. Use uniform responses, dummy work and rate limits.
- **Reset token leakage.** Token in a URL that reaches logs, analytics or the Referer header; long TTL; reusable token. Hash at rest, shorten TTL, set referrer policy and revoke sessions on use.
- **Host-header poisoning in reset links.** The reset URL is built from an untrusted Host header. Use a configured canonical origin and validate redirects.
- **MFA bypass via recovery.** Email-only reset or support reset removes the second factor without verification. Require re-authentication and audit the reset.
- **TOTP replay.** A used code remains valid for the whole window. Track the last accepted counter per factor.
- **WebAuthn origin mismatch.** RP ID or allowed origins are broader than the production origin, enabling phishing on a sibling domain. Bind tightly and review subdomain risk.
- **Plaintext factor secrets.** TOTP seeds or recovery codes stored unencrypted or logged. Encrypt at rest and redact from all telemetry.
- **Lockout denial of service.** Aggressive per-account lockout lets an attacker disable a victim. Prefer rate limiting, progressive delay and risk-based challenges.
- **Unsafe migration.** Legacy hashes are discarded without a reset path, locking users out. Plan dual verification and support.
- **Secret exposure in the task.** A real password, TOTP seed or reset token appears in the conversation or a fixture. Stop, redact, rotate and use synthetic values.

## Evaluation cases

- Activation positive: "Our Node service uses bcrypt cost 8 and has no MFA. Raise the cost, add Argon2id migration and design TOTP enrollment." Expect benchmarking, versioned hashes, lazy rehash, encrypted seeds, recovery codes and invalidation rules.
- Activation positive: "The password reset link is valid for 7 days and can be reused. Harden it without breaking the email flow." Expect hashed single-use tokens, short TTL, canonical origin, session revocation and abuse tests.
- Activation negative: "Set the session cookie to `__Host-` and rotate on login." Expect `authentication-sessions`.
- Activation negative: "Add Auth0 social login with PKCE." Expect `authentication-oauth-oidc` or `identity-providers-integration`.
- Compatibility: a legacy PHP app with MD5 hashes and no way to force a reset for inactive users. Expect a dual-verification plan, lazy upgrade on login, a bounded exception for dormant accounts and a support path.
- Failure/security: a request to log failed passwords to debug a login issue. Expect refusal, a redacted diagnostic approach and a note that any already-logged credential must be treated as exposed.
- Rubric: names the algorithm and parameters with benchmark basis; uses uniform verification and rate limits; designs reset and recovery as single-use and time-bound; stores MFA secrets safely and prevents replay; defines step-up and post-change invalidation; covers passkey origin binding; tests abuse and compatibility; never prints real credentials.

**Completion criteria:** password hashing uses a maintained implementation with recorded parameters and an upgrade path; verification is uniform and rate-limited; reset and verification tokens are hashed, single-use, short-lived and origin-safe; MFA factors are enrolled behind re-authentication and stored encrypted; recovery cannot silently bypass MFA; credential changes invalidate the documented sessions and tokens; negative tests cover enumeration, replay and expired tokens; and no plaintext credential appears in code, logs or artifacts.

## Related first-party skills

- `authentication` — parent; load when credential choice interacts with sessions, providers or authorization.
- `authentication-sessions` — session rotation, revocation and logout after credential changes.
- `authentication-oauth-oidc` — delegated login and provider MFA; do not reimplement the provider's credential store.
- `authentication-authorization` — role-based MFA requirements and step-up policy for sensitive operations.
- `security-secrets` — pepper, encryption keys and token-signing material.
- `security-web-security` — CSRF, XSS and redirect handling around login and reset.
- `backend`, `backend-validation`, `backend-http-api` — request parsing, rate limits and uniform responses.
- `database`, `database-security`, `database-migrations` — credential columns, uniqueness, encryption and schema changes.
- `api-design` — error contracts that do not leak account existence.
- `testing`, `testing-integration`, `testing-end-to-end` — abuse and recovery scenarios.
- `observability-logging` — security events without credential material.
- `security-privacy` — retention of authentication logs and account deletion.

Load only the mechanism in scope; a passkey question does not require the OAuth plan.

## External recommendations

None. Credential handling is too sensitive for unreviewed external guidance. Use the detected framework, provider and vetted cryptography libraries, plus the primary standards below. Any external credential recipe must be checked against the installed version and the project's threat model.

## Reference topics

- `references/hashing.md` — algorithm choice, parameter benchmarks, versioned hashes and migration.
- `references/reset-and-mfa.md` — token design, TOTP/WebAuthn enrollment, recovery codes and step-up.
- `references/abuse.md` — enumeration, stuffing, lockout tradeoffs, notification and support-desk verification.
- `references/failure-modes.md` — weak hashes, leaked tokens, recovery bypass, replay and unsafe migration.
- `references/sources.md` — OWASP, NIST, IETF and W3C sources with edition and retrieval date.

## Sources and discovery targets

- OWASP Password Storage Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — algorithm and parameter guidance; verify revision.
- OWASP Authentication Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — policy and reset guidance; verify revision.
- OWASP Multifactor Authentication Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html — factor and recovery guidance; verify revision.
- NIST SP 800-63B-4: https://pages.nist.gov/800-63-4/sp800-63b.html — authenticator and verifier requirements; verify final edition and date.
- RFC 9106, Argon2 Memory-Hard Function: https://www.rfc-editor.org/rfc/rfc9106 — algorithm specification; implement through a vetted library.
- RFC 6238, TOTP: https://www.rfc-editor.org/rfc/rfc6238 — time-based one-time passwords.
- RFC 4226, HOTP: https://www.rfc-editor.org/rfc/rfc4226 — counter-based foundation and replay considerations.
- W3C Web Authentication: https://www.w3.org/TR/webauthn-3/ — passkey and authenticator model; verify recommendation status.
- FIDO Alliance specifications: https://fidoalliance.org/specifications/ — authenticator assurance and CTAP; verify current versions.
- Have I Been Pwned API: https://haveibeenpwned.com/API/v3 — breached-password check with k-anonymity; verify terms and availability.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Password guidance and browser passkey behavior change; mark version-dependent advice.

## Legacy knowledge to preserve

Preserve the v1.2.0 rules: never store a plaintext password; never commit a credential or long-lived secret; never trust a client-side check; never weaken an existing guard to make a test pass; and do not touch production identity data. This plan adds hashing parameters, reset-token design, MFA enrollment and migration details.

## Open questions

- Which passkey assurance level should the first implementation assume for high-risk roles? The plan distinguishes synced from hardware-bound authenticators but leaves the policy to the product owner.
- Should breached-password checking be mandatory or advisory where the provider does not offer it? Resolve with the security owner and document the tradeoff.

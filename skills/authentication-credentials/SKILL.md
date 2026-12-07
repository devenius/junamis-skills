---
name: authentication-credentials
description: "Design, review and migrate the credential layer of an application: password hashing parameters and versioned rehashing, uniform verification, reset and email-verification tokens, TOTP, WebAuthn/passkey and recovery-code enrollment, step-up authentication, credential-change invalidation, and the abuse controls around enumeration, stuffing, lockout and support-desk recovery. Use when raising a bcrypt cost, moving to Argon2id, hardening a reset link, enrolling MFA for admins, or investigating login abuse."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: authentication
  category: security-identity
  kind: capability
---

# Authentication credentials

## Purpose and activation

Own the credential itself: how a password, one-time code, passkey or recovery code is enrolled, stored, verified, rehashed, reset and revoked. The deliverable is a named algorithm with benchmarked parameters and an upgrade path, uniform and rate-limited verification, single-use reset tokens bound to an origin, MFA factors enrolled behind re-authentication, recovery that cannot silently drop a factor, and an explicit invalidation matrix after every credential change.

Activate when:

- A password hash uses bcrypt cost 8, a fast hash, a global salt or an untagged format.
- A password reset or email-verification link is reusable, long-lived, logged, or built from the request `Host` header.
- TOTP, WebAuthn/passkeys, recovery codes or step-up authentication must be added, reviewed or reset.
- Login responses differ for unknown users, wrong passwords and disabled accounts, or reveal timing.
- Credential stuffing, brute force or an account-lockout denial of service is suspected.
- A support desk resets MFA or passwords and the identity-verification procedure is unclear.
- Legacy hashes must migrate without locking users out.

The task belongs here when the question is **how a secret is enrolled, stored, verified, reset or revoked**. It does not belong here when the question is what session persists afterwards, which provider protocol is used, or what a role may do.

## When not to use

- **Session cookie, idle/absolute expiry, rotation, logout everywhere.** Use `authentication-sessions`.
- **OAuth/OIDC login, PKCE, token validation, provider MFA.** Use `authentication-oauth-oidc`; do not reimplement the provider's credential store.
- **Role and permission decisions, step-up *policy* by role.** Use `authentication-authorization`; this skill implements the factor freshness.
- **Native app secure storage, deep links, biometric gating.** Use `authentication-mobile-auth`.
- **API keys, client credentials, workload identity.** Use `authentication-service-auth`.
- **Pepper, encryption keys and signing material in a secret manager.** Use `security-secrets` (planned).
- **CSRF, XSS, open redirects and cookie flags around login.** Use `security-web-security` (planned).
- **Log retention, deletion and privacy impact.** Use `security-privacy` (planned).
- **A live credential leak or active account takeover.** Contain and rotate first; `reliability-incident-response` owns the incident process.
- **Penetration testing or attack traffic against a running system.** Out of scope without written authorization and an isolated environment.

## Project discovery

Read the actual registration, login, reset, factor-enrollment and support-tool code before recommending a control.

| Area | Evidence to collect |
|---|---|
| Runtime and auth library | Language, framework, auth library or IdP and exact versions; whether credentials are provider-delegated. |
| Hash storage | Algorithm, parameters, salt handling, encoded format, column type and length, pepper presence. |
| Password policy | Minimum/maximum length, Unicode handling, composition or rotation rules, breach-list check, paste/autofill behavior. |
| Verification | Error text, status codes, timing, dummy-hash work, per-account and per-IP limits, lockout and monitoring. |
| Reset and verification | Token generation, storage, TTL, single-use enforcement, canonical origin, redirect allowlist, session revocation, notification. |
| MFA | Factor types, enrollment gate, secret storage and encryption, TOTP window and replay tracking, WebAuthn RP ID/origins, recovery codes. |
| Step-up | Sensitive operations, freshness window, server-side enforcement, fallback when no factor exists. |
| Invalidation | What happens to sessions, refresh tokens, API keys, trusted devices and recovery codes after each change. |
| Support process | Who can reset a factor, what identity evidence is required, what is audited. |
| Data and compliance | Retention of security events, breach-notification duties, FIPS or other algorithm constraints. |
| Test harness | Ability to create synthetic accounts, freeze time, replay a code, and observe headers and logs. |

## Workflow

1. **Discover the credential surface.** Read the real code paths and record the library version. Do not infer bcrypt cost or reset TTL from configuration names alone.
2. **Classify each credential.** Mark primary, backup and recovery factors, and note provider-delegated ones that must not be duplicated locally.

   | Surface | Typical role | Key control |
   |---|---|---|
   | Password | Primary | Slow salted hash, blocklist, uniform verification |
   | Passkey / WebAuthn | Primary or second factor | RP ID and origin binding, sign-count and backup flags |
   | TOTP | Second factor | Encrypted seed, clock window, replay counter |
   | Recovery code | Backup | Hashed, single-use, issued at enrollment |
   | Email link | Reset or verification | Hashed token, short TTL, canonical origin |
   | Security question | Discouraged | Replace with a support process |

3. **Fix storage before policy.** Use the platform's maintained implementation. Benchmark on production-like hardware and record the target verification time. Store algorithm, parameters and salt in a versioned format so future upgrades are detectable. See [hashing](references/hashing.md).
4. **Make verification uniform.** Return one response for unknown account, wrong password and disabled account where product policy allows, perform comparable dummy work for unknown users, and add layered rate limits. Never let a client-side check or a different status code disclose account existence.
5. **Design reset and verification as tokens, not links to trust.** Generate at least 128 bits of CSPRNG entropy, store only a hash, bind to account and purpose, expire quickly, invalidate prior tokens, and revoke sessions after use. Build the URL from a configured canonical origin.
6. **Enroll factors behind re-authentication.** Require a verified session and a recent factor before adding or replacing MFA. Show a TOTP secret or recovery codes once, store only what is needed, encrypt secrets at rest, and issue recovery codes at the same time.
7. **Define step-up.** List operations that need a fresh factor (email change, MFA reset, payout details, admin grant), the freshness window, and the server-side enforcement point. Hiding UI is not step-up.
8. **Write the invalidation matrix.** Decide, per event, which sessions, refresh tokens, API keys, trusted devices and recovery codes survive. A password or MFA reset should revoke other sessions and notify the account owner.
9. **Test abuse and failure.** Cover unknown user, wrong password, breached password, expired and reused reset token, TOTP replay, lost factor, concurrent resets and revoked session. Assert uniform bodies, comparable timing and the rate-limit response.
10. **Migrate cautiously and report.** Rehash on successful login where possible; force a reset only for hashes that cannot be verified safely. State the algorithm and parameters, benchmark basis, reset and MFA policy, invalidation matrix, tests run, unsupported legacy cases and any production action the owner must take.

## Correctness and security

- **Hashing.** Prefer Argon2id; use scrypt or bcrypt only when the platform lacks it; use PBKDF2 only for FIPS or legacy compatibility. Never invent a construction, use a fast hash for passwords, or share one salt across accounts. Never silently truncate at bcrypt's 72-byte limit; migrate to Argon2id/scrypt or document a safe pre-hash. A pepper is an HMAC or keyed step with a key held outside the database; losing it invalidates every password.
- **Policy.** Follow current NIST guidance: minimum 15 characters for a single-factor password, at least 8 when used with MFA, maximum at least 64, all printable ASCII and Unicode accepted, no composition rules and no periodic rotation. Check the whole password against a breach corpus at set/change time, and allow paste and password managers.
- **Uniformity.** Compare hashes in constant time through the library. For unknown users, verify against a fixed dummy hash so response time is comparable. Rate-limit by account and by source, and prefer progressive delay or risk challenges over hard lockout that an attacker can trigger against a victim.
- **Tokens.** Reset, verification and email-change tokens are bearer secrets: high entropy, hashed at rest, single use, short TTL, purpose-bound and invalidated on use or on a newer request. Keep them out of logs, analytics and `Referer`; set a restrictive referrer policy and validate the target against a canonical origin.
- **Factors.** TOTP seeds and recovery codes are encrypted at rest and redacted from telemetry. Track the last accepted TOTP counter. WebAuthn verification must check challenge, origin, RP ID hash, type, user presence/verification and the signature counter policy; treat a synced passkey as a different assurance level from a hardware-bound authenticator.
- **Recovery.** Recovery must not silently downgrade to email-only or allow a support agent to remove MFA without strong identity verification and an audit record. A lost-device path needs its own verification and notification.
- **Invalidation.** Define it explicitly per event; do not assume the session library handles it. Password change, MFA reset, email change and account recovery are the common triggers.

## Performance and operability

- Hashing cost is a capacity decision. Measure login throughput at the chosen parameters, size the pool and CPU budget, and add queueing or backpressure instead of lowering the cost under load. Record any approved parameter change with its date and reason.
- Rate limits and lockout counters need a shared store when more than one instance serves logins; per-process counters are trivially bypassed by distribution.
- Emit bounded-cardinality metrics for login success/failure by reason, reset completion, MFA challenge result and lockout events. Never label by email, token or code.
- Make factor enrollment and reset auditable: actor, factor type, result, source and correlation ID, with secrets redacted.
- Plan key rotation for peppers and secret-encryption keys. A rotation that cannot re-encrypt old factors needs a documented reset path.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Fast or unsalted hash | MD5/SHA-1/SHA-256, one global salt | Treat as compromised on disclosure; migrate with lazy rehash, not an in-place salt. |
| Parameter downgrade | Cost lowered to fix latency | Benchmark and scale capacity; restore the documented cost; audit the change. |
| Enumeration | Different errors, status or timing | One response, dummy hash work, layered limits; test with a stopwatch. |
| Reset token leak | Token in logs, analytics, `Referer`, long TTL, reusable | Hash at rest, shorten TTL, single use, no-referrer, revoke sessions. |
| Host-header poisoning | Reset link points at an attacker host | Build from a configured canonical origin, never the request `Host`. |
| MFA bypass via recovery | Email-only or support reset removes the factor | Require re-authentication and identity evidence; audit; notify. |
| TOTP replay | A used code stays valid for the window | Persist the last accepted counter and reject reuse. |
| WebAuthn origin mismatch | RP ID or allowed origins too broad | Bind to the exact production origin; review subdomain risk. |
| Plaintext factor secret | TOTP seed or recovery codes readable or logged | Encrypt at rest, redact telemetry, rotate exposed seeds. |
| Lockout denial of service | Attacker locks a victim out by guessing | Prefer throttling, progressive delay and risk challenges. |
| Unsafe migration | Legacy hashes dropped without a reset path | Dual verification, lazy upgrade, bounded exception and support path. |
| Secret in the task | A real password, seed or token appears in the chat or a fixture | Stop, redact, rotate, and treat the value as exposed. |

Report blocked work explicitly: which flow was not inspected, which provider behavior is unverified, and what access would unblock it. Never claim a parameter is safe because a library default says so.

## Verification and completion criteria

Use synthetic accounts in a non-production environment. Record the command, payload and result for each check.

- **Hash format:** assert the stored value names the algorithm, parameters and salt; assert two identical passwords produce different hashes.
- **Upgrade path:** create an old-format hash, log in, and assert it is rehashed to the current parameters.
- **Uniform verification:** compare body, status and response time for unknown user, wrong password and disabled account; assert the difference is within the measured noise.
- **Rate limits:** exceed the account and IP thresholds; assert the documented delay or challenge, and that a legitimate login still succeeds afterwards.
- **Reset:** request twice, use the older token and assert failure; use a token after expiry and assert failure; assert the new password works and other sessions are revoked.
- **MFA:** enroll TOTP, assert an encrypted seed and a recovery-code set; replay the same code and assert rejection; disable and assert the factor is removed from the user record.
- **WebAuthn:** assert the challenge, origin and RP ID checks; test a mismatched origin and a replayed assertion.
- **Invalidation:** change the password and reset MFA; assert the documented sessions, tokens and devices are revoked.
- **Logs:** grep the changed scope for passwords, codes, tokens and seeds; assert no value appears.

Complete when storage uses a maintained implementation with recorded parameters and an upgrade path; verification is uniform and rate-limited; reset and verification tokens are hashed, single-use, short-lived and origin-safe; factors are enrolled behind re-authentication and stored encrypted; recovery cannot silently bypass MFA; credential changes invalidate the documented state; negative tests cover enumeration, replay and expiry; and no plaintext credential appears in code, logs or artifacts.

## Related first-party skills

- `authentication` — parent; load when the credential choice interacts with sessions, providers or authorization.
- `authentication-sessions` — session rotation, revocation and logout after credential changes.
- `authentication-oauth-oidc` — delegated login and provider MFA; do not rebuild the provider's credential store.
- `authentication-authorization` — role-based MFA requirements and step-up policy for sensitive operations.
- `authentication-mobile-auth` — native storage, biometric gating and refresh lifecycle.
- `authentication-service-auth` — machine credentials, API keys and workload identity.
- `security` — threat framing and control selection.
- `security-secrets` (planned) — pepper, encryption keys and token-signing material.
- `security-web-security` (planned) — CSRF, XSS and redirect handling around login and reset.
- `backend-validation` — input limits, Unicode and request parsing at the credential boundary.
- `backend-http-api` — status codes, headers, body limits and rate-limit mechanics.
- `database-migrations` — credential columns, uniqueness, encryption and zero-downtime schema changes.
- `api-design` — error contracts that do not leak account existence.
- `testing` (planned), `backend-testing` — abuse, replay and recovery scenarios.
- `observability-logging` (planned) — security events without credential material.
- `security-privacy` (planned) — retention of authentication logs and account deletion.

Load only the mechanism in scope; a passkey question does not require the reset or OAuth guidance.

## External recommendations

None for this capability. Credential handling is too sensitive for unreviewed external guidance, and no external skill is registered for `authentication-credentials`. Use the detected framework, the selected identity provider, vetted cryptography libraries and the primary standards below. The family-level recommendation (`supabase-platform`) applies only when Supabase is the selected platform and is not credential guidance. Any external credential recipe must be checked against the installed version and the project's threat model.

## Sources

- OWASP, *Password Storage Cheat Sheet* (living page) — Argon2id, scrypt, bcrypt, PBKDF2 and pepper guidance; accessed 2026-12-07.
- OWASP, *Authentication Cheat Sheet* and *Forgot Password Cheat Sheet* (living pages) — policy, reset and verification guidance; accessed 2026-12-07.
- OWASP, *Multifactor Authentication Cheat Sheet* and *Credential Stuffing Prevention Cheat Sheet* (living pages) — factor, recovery and abuse controls; accessed 2026-12-07.
- NIST SP 800-63B-4, *Digital Identity Guidelines: Authentication and Lifecycle Management*, published July 2025 — password and authenticator requirements.
- RFC 9106, *Argon2 Memory-Hard Function*, September 2021 — algorithm specification; implement through a vetted library.
- RFC 6238, *TOTP*, May 2011, and RFC 4226, *HOTP*, December 2005 — OTP generation and replay considerations.
- W3C, *Web Authentication: An API for accessing Public Key Credentials Level 3*, Recommendation 2026-08-25 — passkey and authenticator model.
- FIDO Alliance, *Specifications* (living) — CTAP and authenticator assurance; verify the current version.
- Have I Been Pwned, *Pwned Passwords API v3* (living) — k-anonymity breach check; verify terms and availability.

Standard editions are targets for this revision. Confirm a current edition before citing it as authoritative in a deliverable.

## Reference map

| File | Load when |
|---|---|
| [Hashing](references/hashing.md) | Choosing an algorithm, benchmarking parameters, defining a versioned hash and planning migration |
| [Reset and MFA](references/reset-and-mfa.md) | Designing reset/verification tokens, TOTP or WebAuthn enrollment, recovery codes and step-up |
| [Abuse](references/abuse.md) | Fixing enumeration, stuffing or lockout behavior, adding notification and support-desk verification |
| [Failure modes](references/failure-modes.md) | Diagnosing weak hashes, leaked tokens, recovery bypass, OTP replay or an unsafe migration |
| [Sources](references/sources.md) | Checking which standard supports a claim or recording dated review evidence |

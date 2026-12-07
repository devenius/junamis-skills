# Failure modes

## When to load this reference

Load when authentication is failing, contested or being reviewed: fixing takeover paths, responding to a live identity incident, diagnosing lockout or enumeration, or refusing an unsafe production change.

## 1. Failure catalogue

| Failure | Detection | Immediate recovery | Durable fix |
|---|---|---|---|
| Client-side enforcement | API accepts a request the UI hides | Add the server check before shipping | Central guard plus denied tests |
| Session fixation | Session ID unchanged after login or step-up | Rotate the identifier and revoke old sessions | Rotate on every assurance change |
| Stale privilege | Removed role still works until token expiry | Revoke sessions or shorten the cache | Re-evaluate claims on each request |
| Recovery weaker than login | Reset or support path bypasses MFA | Disable the path or add verification | Rebuild recovery with audit and delay |
| Account enumeration | Different errors or timing reveal accounts | Make responses uniform and rate-limit | Test registration, login and reset |
| Implicit linking | Login by unverified email takes over an account | Unlink the provider and notify the owner | Require verified proof and explicit linking |
| Over-broad provider trust | `role` or `org_id` used raw | Stop trusting the claim; map locally | Validate signature, issuer, audience, freshness |
| Long-lived credential | Stolen token works for days | Revoke the family and force re-authentication | Shorten lifetime and add rotation |
| Missing service identity | Internal caller trusted by network | Add authentication at the callee | Workload identity and audience checks |
| Migration lockout | Users cannot authenticate after a hash or provider change | Restore the old path and support queue | Dual-run, cohort rollout, tested recovery |
| Destructive production action | Reset, deletion or secret rotation requested mid-task | Stop; require explicit authorization | Change process with named target and rollback |
| IdP outage | Login unavailable or checks skipped | Fail closed and surface a status page | Document outage mode and monitor |
| Test-only bypass | Debug login or MFA disable reaches production | Remove or gate it; rotate exposed credentials | Build-time and environment checks |

## 2. Account takeover triage

When an account may be compromised:

1. **Contain.** Revoke sessions, refresh tokens, API keys and provider links for the account. If the compromise is broad, revoke by issuer or credential family.
2. **Preserve evidence.** Capture audit events, source addresses, device identifiers and timestamps before rotating or deleting logs.
3. **Notify.** Contact the account owner through a previously verified channel, not the possibly compromised one.
4. **Recover.** Require identity verification and a fresh factor; do not simply reset the password and restore the old sessions.
5. **Find the class.** Determine whether the cause is one account (phishing, reused password) or a systemic path (linking, recovery, token validation).
6. **Fix and test.** Add a regression test for the exact path and a denied case for the neighbouring path.
7. **Review.** Record the timeline, root cause, residual risk and owner. Do not close on "password changed".

If customer data may be involved, follow incident and privacy processes, not a routine bug.

## 3. Enumeration and timing

| Surface | Common leak | Fix |
|---|---|---|
| Registration | "Email already registered" | Generic success message and verification flow |
| Login | "No such user" versus "wrong password" | One failure message for both |
| Password reset | Different response for known and unknown accounts | Always accept and send only when an account exists |
| Invitation | Reveals existing membership | Uniform response, rate limit |
| Timing | Fast rejection for unknown user, slow hash for known | Perform comparable work or bound timing |
| Error detail | Stack trace or provider error passed through | Stable error envelope and redaction |
| Account lockout | Lock message reveals a valid account | Generic lockout message and monitored rate limit |

Uniform responses are necessary but not sufficient. Measure the timing of the unknown-user path and the wrong-password path under load, and rate-limit by identifier, source and device.

## 4. Linking and identity confusion

- Never link by matching an unverified email, phone or display name.
- Require an authenticated session or a verified channel before adding a provider.
- Treat a provider subject as stable only within its issuer; a changed subject is a new identity.
- If two local accounts normalize to the same identifier, resolve manually with evidence. Do not merge rows by script without a tested mapping and a rollback.
- After linking, notify the owner and keep an audit event with the provider and issuer, not the token.
- On unlink, decide whether the remaining factors can still recover the account; never leave an account with no viable login.
- Review organization and tenant claims separately from the human identity link.

## 5. Recovery abuse

| Abuse | Control |
|---|---|
| Reset link forwarded or leaked | Single use, short TTL, bind to the account and invalidate on use |
| Reset token guessed | High-entropy token stored hashed; rate-limit attempts |
| Support social engineering | Identity verification, callback to a verified channel, approval and audit |
| MFA reset as a bypass | Require step-up and delay; notify the owner |
| Email change to attacker address | Verify both old and new channels; revoke sessions |
| Recovery code reuse | One-time codes, hashed at rest, regenerate as a set |
| Repeated lockout as denial of service | Backoff and monitoring, not an indefinite hard lock |

Recovery is part of the authentication surface. Test it with the same rigor as login: expired token, reused token, wrong account, missing factor and support path.

## 6. Migration lockout and rollout failure

| Risk | Prevention |
|---|---|
| Hash format cannot be verified | Keep the old verifier during a dual-run; upgrade on successful login |
| Provider subject changes | Preserve the old link until the new one is proven |
| Forced re-authentication overwhelms support | Cohort rollout, capacity plan, clear communication |
| Rollback restores a weaker path | Keep the old path only for a bounded window and monitor it |
| Sessions survive a policy change | Revoke by policy version or issue a new claim version |
| Partial migration creates duplicate accounts | Key on the canonical ID; reconcile before enabling login |

Pause the rollout when failure rates exceed the plan. Restoring the old path is preferable to locking out a cohort without a support path.

## 7. Unsafe production actions

Stop and require explicit authorization, a named target, a backup and a rollback when asked to:

- disable MFA or a guard "just for testing" in production;
- reset a specific user's password or factors;
- rotate or reveal a signing key, client secret or session key;
- delete, merge or re-key identity records in bulk;
- change a provider's redirect URI, audience or issuer configuration;
- grant an admin role or a break-glass credential;
- run a migration that invalidates live credentials.

A safe alternative is an isolated test tenant, a feature flag scoped to a synthetic account, or a time-bound exception with an owner, a reason and an expiry. Record the exception and verify it is reverted.

## 8. Provider and dependency outage

- Decide in advance whether the system fails closed, serves a read-only mode, or uses a short-lived cached verification window.
- Never silently skip signature, issuer, audience or expiry checks because the IdP is slow.
- Bound retries and circuit-break; surface a clear error rather than a generic success.
- Keep an outage status page and runbook.

## 9. Failure-review checklist

- [ ] The failing path is reproduced with a test before the fix.
- [ ] The fix addresses the class of failure, not only the reported account.
- [ ] Sessions, tokens and keys are revoked where compromise is possible.
- [ ] A residual risk has an owner and a review date.

## Sources

- OWASP, *Authentication Cheat Sheet* (enumeration and recovery; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP, *Session Management Cheat Sheet* (fixation, rotation and revocation; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- OWASP, *Application Security Verification Standard 5.0* (published 30 May 2025; authentication failure controls; accessed 2026-12-07): https://owasp.org/www-project-application-security-verification-standard/
- NIST, *SP 800-63B-4, Authentication and Lifecycle Management* (July 2025; recovery and authenticator lifecycle; accessed 2026-12-07): https://pages.nist.gov/800-63-4/sp800-63b.html
- IETF, *RFC 9700, Best Current Practice for OAuth 2.0 Security* (January 2025; token failure modes; accessed 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
- OWASP, *API Security Top 10 2023* (broken access control; accessed 2026-12-07): https://owasp.org/API-Security/editions/2023/en/0x11-t10/

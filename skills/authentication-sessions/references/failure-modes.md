# Session failure modes and recovery

## When to load this reference

Load when a session bug is suspected or reported: fixation, unexpected logout, a cookie that is not sent, a session that survives logout, a rotation race, refresh reuse or a store outage. It maps the symptom to a cause, a safe diagnostic and a recovery path. Use `lifecycle.md` for the intended behaviour and `revocation.md` for the invalidation mechanics.

## Failure catalogue

| Failure | Symptom | Likely cause | Recovery |
|---|---|---|---|
| Session fixation | A pre-set ID becomes authenticated after login. | The app accepts a client-supplied ID or does not rotate at login. | Ignore client IDs, create a new session after authentication, invalidate the anonymous one. |
| Cookie theft via JavaScript | A session token is readable by script or lives in `localStorage`. | Missing `HttpOnly`, or a bearer token stored by the SPA. | Move to an `HttpOnly` cookie with CSRF defence; shorten lifetime; revoke exposed sessions. |
| Cross-subdomain leakage | The session is sent to marketing, preview or user-content hosts. | `Domain=.example.com` with untrusted subdomains. | Host-only cookie or `__Host-`; isolate untrusted hosts; rotate exposed sessions. |
| Cookie not sent | Login loop, or authenticated API calls fail. | Wrong `Secure`, `SameSite`, `Path`, `Domain` or scheme; cookie set on a different host. | Inspect `Set-Cookie` and the request; align scope; test in the real browser. |
| No revocation | A logout or compromise does not invalidate the token. | Stateless token with no denylist or version check. | Add a session record or version, or shorten the lifetime to the accepted risk. |
| Revocation not propagated | One replica or edge cache still accepts the old session. | Local in-memory state, stale cache, no shared store. | Shared store or epoch; invalidate caches; test on a second node. |
| Rotation race | A second tab or request is logged out immediately after rotation. | Old ID invalidated while a concurrent request is in flight. | Short grace window or client refresh strategy; never keep the old ID valid indefinitely. |
| Refresh reuse missed | A stolen refresh token and the legitimate client both work. | No lineage, no one-time use, no reuse detection. | Consume atomically, track the family, revoke on reuse and alert. |
| Sliding expiry forever | A session never ends while the user is active. | No absolute timeout. | Add an absolute deadline and test it. |
| Logout only clears the cookie | A copied cookie still works. | Server state not revoked. | Revoke the record or bump the version; delete the cookie with matching scope. |
| Store outage fails open | Requests are treated as authenticated when the store errors. | Error path defaults to allow, or a cache miss is treated as a valid session. | Fail closed for protected operations; alert; define a degraded mode with an owner. |
| Store eviction logs everyone out | A cache flush invalidates all sessions. | Session state lives only in an evictable cache. | Persist to a durable store or accept and document the eviction policy. |
| Sensitive metadata overcollection | IP, fingerprint and location retained indefinitely. | Device list stores raw request metadata. | Minimize, redact, set retention and restrict access. |
| Production manipulation | Real sessions are revoked or keys rotated as a test. | Test run against production identity data. | Require explicit authorization and a named scope; use synthetic accounts. |

## Diagnosing safely

1. Reproduce in a non-production environment with synthetic accounts and a controlled clock.
2. Capture the `Set-Cookie` response and the subsequent request cookie; compare name, prefix, `Path`, `Domain`, `Secure`, `SameSite` and expiry.
3. Inspect the session record or token claims: subject, tenant, issued-at, idle and absolute deadlines, revocation/version state.
4. Check every replica and cache in the path, not only the node that handled the write.
5. For refresh issues, inspect the family lineage and the consume timestamps; never print the raw token.
6. For a suspected fixation, replay the pre-authentication cookie after login and confirm it is rejected.
7. If a real session may be exposed, preserve logs and follow the incident process; do not paste cookies or tokens into a report or chat.

## Designing for failure

| Dependency | Failure | Required behaviour |
|---|---|---|
| Session store | Timeout, connection refused, read-only. | Deny protected operations; return a safe `401`/`503`; alert; do not treat the error as authenticated. |
| Cache in front of the store | Eviction, cold start, stale value. | A miss reads through to the store; a revoked value is not resurrected. |
| Signing key | Missing, rotated or compromised. | Fail closed; keep a key id; support a bounded overlap for verification and a documented rotation. |
| Clock | Skew between nodes. | Use a single time source; allow a small documented skew; test boundaries. |
| Identity provider | Logout or token introspection unavailable. | Local revocation still works; define whether the session is denied or allowed read-only. |
| Database replica | Lag on revocation. | Read revocation from the primary or a strongly consistent store; state the bound. |

A degraded mode is a product decision. If public read traffic may continue while the store is down, make it explicit, exclude protected actions and record the owner who accepted the risk. "Fail open so the site stays up" is not an acceptable default for authenticated operations.

## Incident recovery

1. **Contain.** Revoke the affected session, family, user or tenant scope; disable the vulnerable path if needed.
2. **Preserve evidence.** Keep access and revocation logs with access controls; record session IDs only as hashes or internal references.
3. **Assess.** Determine which sessions or tokens were exposed and for how long; check refresh families, not only access tokens.
4. **Rotate.** Rotate signing keys, refresh secrets or provider client secrets if they may be exposed.
5. **Fix and test.** Correct the creation, rotation or revocation path; add a regression test for the exact failure.
6. **Notify.** Follow the organization's privacy and incident process for affected users.
7. **Review.** Search for the same pattern in other clients and replicas; record residual risk and an owner.

## Rollout safety

| Change | Safe sequence |
|---|---|
| Shorten a lifetime | Measure current sessions, communicate, deploy with a compatibility window, monitor logout complaints. |
| Add rotation | Enable for new sessions first, keep the old verifier for existing sessions, then retire it. |
| Add refresh reuse detection | Shadow-detect first; ensure legitimate concurrent clients do not trigger family revocation; then enforce. |
| Move the session store | Dual-write or migrate, verify reads on every replica, keep a rollback, then cut over. |
| Add `__Host-` or change scope | Set the new cookie, migrate the session, delete the old scope, test login/logout. |
| Enable fail-closed store handling | Test the outage path in staging; confirm the error page and alert before production. |

Do not weaken a guard or extend a lifetime to make a flaky test pass. Fix the clock, the store or the client behaviour.

## Sources

- OWASP, *Session Management Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — fixation, timeout and logout; accessed 2026-12-07.
- OWASP, *Cross-Site Request Forgery Prevention Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — cookie and token failures; accessed 2026-12-07.
- MITRE, *CWE-384: Session Fixation*, https://cwe.mitre.org/data/definitions/384.html — accessed 2026-12-07.
- MITRE, *CWE-613: Insufficient Session Expiration*, https://cwe.mitre.org/data/definitions/613.html — accessed 2026-12-07.
- IETF, *RFC 9700, Best Current Practice for OAuth 2.0 Security*, January 2025 — refresh reuse and revocation; accessed 2026-12-07.
- NIST, *SP 800-61 Rev. 2, Computer Security Incident Handling Guide*, August 2012 — containment and evidence handling; accessed 2026-12-07.

# Session models in Next.js

## When to load this reference

Load when choosing how a Next.js app stores identity between requests, when a session outlives a role or tenant change, when "log out everywhere" is required, or when migrating a cookie session to a database session. Do not load it for password hashing, OAuth protocol flow or authorization-model design.

## Decision table

| Requirement | Stateless signed/encrypted cookie | Database-backed session |
|---|---|---|
| Minimal operational surface | Strong: no session table or lookup | Needs a table, index and cleanup |
| Immediate revocation | Weak: needs a denylist or version check | Strong: delete or mark the row |
| Role/tenant change visible quickly | Weak if claims are long-lived | Strong: re-read the principal per request |
| Multi-device session list | Needs a separate device/version record | Natural: one row per device |
| Payload size | Bounded by cookie limits (~4 KB per cookie in practice) | Cookie carries only an opaque id |
| Read cost | Crypto verification only | One indexed lookup, plus optional cache |
| Key rotation | Re-encrypt or invalidate outstanding cookies | Rotate the id or signing key separately |
| Cross-service use | Portable if every service shares keys and rules | Requires a session service or shared database |

Default to the existing auth library's model. Change it only when a requirement above is unmet, and write down the cost.

## Stateless sessions

A stateless session stores a signed or encrypted payload in an `httpOnly` cookie. The server verifies integrity and expiry on each request.

- **Sign versus encrypt.** Signing prevents tampering but leaves the payload readable; encrypt when the payload contains anything you would not put in a browser. Never place passwords, full personal records or secrets in the payload.
- **Minimise claims.** Prefer a stable subject id plus issued-at, expiry and a session/version identifier. Roles and tenant ids may be included for optimistic display, but the data layer must not treat stale claims as final authorization.
- **Set explicit lifetimes.** `exp` is mandatory; an idle timeout and an absolute lifetime are separate decisions. Sliding refresh should only extend a still-valid session and should rotate the session identifier where the library supports it.
- **Assume copying.** A stolen cookie is a valid session until expiry unless the server checks a revocation signal. Add a `sessionVersion` or `jti` claim that the DAL compares with a user/session record when immediate revocation matters.
- **Keep keys out of code.** Load the signing/encryption key from the environment or a secret manager, support rotation, and fail closed if the key is missing or malformed.

## Database sessions

Store session state in a table and give the browser an opaque, high-entropy identifier, preferably inside an encrypted or signed cookie.

Minimum columns to consider:

| Column | Purpose |
|---|---|
| `id` | Opaque identifier or hash of the token; never a sequential public id alone |
| `user_id` | Principal reference, indexed |
| `created_at`, `last_used_at` | Audit and idle-timeout decisions |
| `expires_at` | Absolute expiry, indexed for cleanup |
| `revoked_at` | Explicit revocation without deleting the audit trail |
| `user_agent`, `ip_hash` (optional) | Device/session listing, with privacy review |
| `tenant_id` (optional) | Active tenant, only if the product has one active tenant per session |

Store a hash of the cookie token rather than the raw token when the database could be read by an operator. Rotate the identifier on login, on privilege elevation and on refresh if the library permits it. Clean up expired rows on a schedule; do not let the table grow without bound.

## Rotation and fixation

Session fixation happens when an attacker can make a victim use a session identifier the attacker already knows. Prevent it by issuing a new session at authentication and at privilege elevation, and invalidating the previous identifier. A role change does not always need a new session id, but it must invalidate cached claims and any server-side authorization decision derived from them.

For logout, delete the row and clear the cookie with matching `domain`, `path`, `secure` and `sameSite` attributes. "Log out everywhere" revokes all rows for the user, then clears the current cookie. Password change and account recovery should revoke other sessions unless the product deliberately keeps them.

## Reading the principal

One server-only function should own the read:

1. Read the cookie with the version-appropriate API (`await cookies()` in the App Router; `req.cookies` in the Pages Router).
2. Verify signature/encryption and expiry, or look up the session row and check `revoked_at`/`expires_at`.
3. Load the user and the active tenant membership from the database.
4. Return a narrow principal: user id, display name if needed, roles/permissions actually required, tenant id and membership status.
5. Fail closed on any error; do not return a half-built principal.

Memoize this read with React `cache` only for the current render pass. React's `cache` does not deduplicate across Server Actions or Route Handlers, so each mutation must verify again.

## Pages Router notes

- `getServerSideProps` can read `req.cookies` and redirect before rendering; this is a page-level check, not mutation authorization.
- API routes must parse the cookie themselves and authorize every method.
- Cookie writing uses `res.setHeader('Set-Cookie', ...)` or the library's helper; the App Router `cookies()` API does not apply.
- A Pages Router app may share a session cookie with App Router routes during migration. Verify both runtimes read the same attributes and revocation state.

## Review checklist

- [ ] The session model and storage are named, with a reason for departing from the library default.
- [ ] Payload is minimal, signed or encrypted as needed, and free of secrets and unnecessary personal data.
- [ ] Lifetime, idle timeout and refresh behaviour are explicit.
- [ ] New session on login and privilege elevation; old identifier invalidated.
- [ ] Logout, password change and demotion have a revocation path with a bounded delay.
- [ ] The DAL re-reads the principal and membership rather than trusting stale claims.
- [ ] Multi-device and "log out everywhere" behaviour is defined.
- [ ] Expired rows and abandoned sessions are cleaned up.
- [ ] A copied or replayed cookie is tested against the revocation mechanism.

## Sources

- Next.js, "How to implement authentication in Next.js" (session management), last updated 2026-12-03. https://nextjs.org/docs/app/guides/authentication — accessed 2026-12-07.
- Next.js, "cookies", last updated 2026-11-23. https://nextjs.org/docs/app/api-reference/functions/cookies — accessed 2026-12-07.
- Next.js, "How to upgrade to version 16" (async request APIs), last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- OWASP, "Session Management Cheat Sheet", living document. https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — accessed 2026-12-07.
- MDN, "Using HTTP cookies", living documentation. https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies — accessed 2026-12-07.

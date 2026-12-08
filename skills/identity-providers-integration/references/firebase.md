# Firebase Authentication integration

## When to load this reference

Load when the project uses Firebase Auth, the Firebase Admin SDK, ID tokens, custom claims, session cookies or Identity Platform tenants.

## Detect and pin

| Evidence | What to record |
|---|---|
| Client SDK | `firebase`, `firebase/auth` or platform SDK version; initialization config. |
| Admin SDK | `firebase-admin` version, runtime, service account source. |
| Project | Project ID, environment, tenant ID (Identity Platform multi-tenancy). |
| Token use | ID token on API calls, session cookie on server-rendered pages, or both. |
| Claims | Custom claims, size, who sets them, how clients refresh. |
| Providers | Email/password, social, phone, SAML/OIDC; email verification setting. |
| Revocation | Whether `checkRevoked` is used; refresh-token revocation path. |
| Events | Blocking functions or Auth event handlers; any HTTP receiver. |

## Trust boundary

Firebase issues ID tokens to the client and, optionally, server-side session cookies. The Admin SDK verifies both. Firebase security rules are a data-access boundary for Firebase products, not a substitute for your API's authorization.

| Artifact | Verification | Notes |
|---|---|---|
| ID token | `verifyIdToken(idToken)` | Short-lived; refresh on the client. |
| Session cookie | `verifySessionCookie(cookie, true)` | Created from a recent ID token; 5 minutes to 2 weeks. |
| Custom claims | Inside the verified token | 1000-byte limit; reserved names; propagate on refresh. |
| Refresh token | Client-managed | `revokeRefreshTokens(uid)` invalidates refresh tokens and sessions after propagation. |

## ID token verification

- Use the Admin SDK in a trusted server environment with a service account or workload identity.
- `verifyIdToken` checks signature, issuer, audience (project ID), expiry and tenant where applicable.
- Do not decode the token yourself and trust the payload. If the runtime has no Admin SDK, verify the JWT against Google's public keys with the documented issuer/audience and algorithm.
- Resolve the user from `sub` (the Firebase UID), not from email.
- Check the local user's status and authorization after verification.
- The service account credential is server-only. A leaked service account can mint tokens and administer users.

## Session cookies

Use session cookies only when a server-rendered app needs an HttpOnly cookie instead of a client-held ID token.

1. Client signs in with the Firebase client SDK and obtains a fresh ID token.
2. Client POSTs the ID token to a server endpoint over HTTPS.
3. Server verifies the ID token, optionally checks `auth_time` for a recent sign-in, then calls `createSessionCookie(idToken, { expiresIn })`.
4. Server sets an `HttpOnly`, `Secure`, appropriate `SameSite` cookie. Add CSRF protection to the login endpoint.
5. Server verifies the cookie on each protected request with `verifySessionCookie(cookie, true)` when revocation checking is required.
6. Logout clears the cookie and, when needed, calls `revokeRefreshTokens(uid)`.

Documented bounds: session cookies can last from 5 minutes to 2 weeks. They cannot be used with other Firebase services because of the custom validity period. `checkRevoked: true` adds a network request per verification; a cached verification does not detect revocation until the cache expires.

Session cookie claims documented by Firebase include `alg: RS256`, a `kid` from Google's public keys, `exp`, `iat`, `aud` = project ID, `iss` = `https://session.firebase.google.com/<projectId>`, `sub` = UID and `auth_time`.

## Custom claims

- Set claims with `setCustomUserClaims(uid, claims)` from a privileged server. The call overwrites existing custom claims; read, merge and write if you need incremental changes.
- Claims must be JSON-serializable, must not use OIDC or Firebase reserved names, and must not exceed 1000 bytes.
- New claims propagate on the next ID token issuance, on refresh after expiry, or when the client forces `getIdToken(true)`.
- A changed claim does not invalidate an already-issued token. Define the maximum stale window and re-evaluate sensitive actions locally.
- Do not store profiles or large authorization lists in claims. Use them for coarse access control only.
- Never let the client set claims. Claims in the client SDK result are for UI only; the server verifies the token.

## Multi-tenancy

- Identity Platform tenants isolate users and providers within a project. Record the tenant ID and ensure verification uses the same tenant.
- A token from tenant A must not be accepted for tenant B. Verify the tenant or use a separate project where the isolation requirement is stronger.
- Tenant configuration (providers, MFA, email templates) is per tenant; do not assume project-level defaults apply.

## Events and webhooks

Firebase Auth blocking functions run before user creation or sign-in; Auth event handlers react to creation and deletion. They are Cloud Functions with platform invocation, not a generic signed webhook.

If you expose your own HTTP endpoint for user synchronization, it is your API: authenticate the caller, verify a signature you control, deduplicate, and reconcile. Do not describe it as a Firebase-signed webhook unless the current docs define that transport.

## Test cases

1. Expired ID token rejected.
2. Token from another Firebase project rejected by audience/issuer.
3. Token from another tenant rejected.
4. Revoked refresh token fails after propagation; document the window.
5. Session cookie with `checkRevoked: true` rejects a revoked user.
6. Custom claim change does not grant access before refresh; after refresh it does.
7. A valid token for user A cannot read user B's data.
8. Client-supplied UID or tenant is ignored.
9. Service account credential is absent from the client bundle.
10. A blocking function rejection produces the expected user-facing error.

## Sources

- Firebase, *Manage session cookies*, https://firebase.google.com/docs/auth/admin/manage-cookies — accessed 2026-12-08.
- Firebase, *Custom claims*, https://firebase.google.com/docs/auth/admin/custom-claims — accessed 2026-12-08.
- Firebase, *Admin SDK setup*, https://firebase.google.com/docs/admin/setup — accessed 2026-12-08.
- Firebase, *Authentication*, https://firebase.google.com/docs/auth — accessed 2026-12-08.
- Firebase, *Import and export users*, https://firebase.google.com/docs/cli/auth — accessed 2026-12-08.

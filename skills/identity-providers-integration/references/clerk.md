# Clerk integration

## When to load this reference

Load when the project depends on `@clerk/*`, uses Clerk-hosted sign-in, or needs Clerk session-token validation, organizations, webhooks or backend API access.

## Detect and pin

| Evidence | What to record |
|---|---|
| Packages | `@clerk/nextjs`, `@clerk/backend`, `@clerk/react`, `@clerk/clerk-react` and their versions. |
| Keys | Publishable key in the client, `CLERK_SECRET_KEY` server-only; never print either. |
| Instance | Development versus production instance; frontend API hostname. |
| Middleware | `clerkMiddleware()` location and matcher; what it protects and what it only annotates. |
| Session | Session token lifetime, JWT template use, cookie name (`__session`) or bearer header. |
| Organizations | Enabled? Roles/permissions, membership source, active organization. |
| Webhooks | Endpoint, event types, `svix` headers, replay window. |
| Backend API | Where the secret key is used; scopes and call sites. |

## Trust boundary

Clerk authenticates and issues a session token. The application server verifies it, resolves a local user, and authorizes every resource. The frontend session state is not proof of identity; a middleware redirect is not authorization for an API or a background job.

| Path | Verification |
|---|---|
| Browser request to app server | Session token from `__session` cookie or `Authorization: Bearer`; verify server-side. |
| Browser request to your API | Same token; API verifies, then authorizes locally. |
| Server-to-server Backend API | Secret key; server-only, least privilege. |
| Clerk webhook | Svix signature; verify before parsing. |
| Local background job | Local user ID plus explicit service authorization; do not trust a copied session token. |

## Token verification

Use `authenticateRequest()` for a request, or `verifyToken()` for a raw token. Pass the secret key or a pinned JWT public key, authorized parties and, where known, the issuer. Set `audience` only for token models that actually carry an `aud` claim.

- `authorizedParties` should list the exact application origins. It protects against subdomain cookie leakage. Do not use a wildcard.
- `issuer` should be pinned to the instance for the environment when you want strict environment separation.
- `audience` is checked only when passed. Default Clerk session tokens do not carry `aud`, so use `authorizedParties`/`azp` and `issuer`; set `audience` for a JWT template or API access token that includes it.
- `clockSkewInMs` defaults to a small value; do not inflate it.
- With `jwtKey`, verification is networkless. Without it, the SDK fetches JWKS from the Clerk Backend API when its cache is empty or expired. Ensure the server can reach it and that an outage fails closed.
- Newer instances may sign with a 3072-bit key. The current docs require `@clerk/backend` 3.36.0+ on 3.x or 2.35.0+ on 2.x for `jwtKey` verification. On older versions, removing `jwtKey` lets the SDK use the secret key and JWKS.

Verified token claims include `sub` (user ID), `sid` (session ID), `azp`, `iss`, `exp`, `iat` and `nbf`. Organization claims appear only if the session token is configured to include them; check the actual token and template.

## Identity mapping

- Store `sub` as the provider subject; use a local user ID for application data.
- Use the verified primary email and its verification status; do not merge on an unverified address.
- Clerk metadata: `public_metadata` is readable by the client, `private_metadata` is server-only, and `unsafe_metadata` is client-writable. Never authorize from `unsafe_metadata` or from client-supplied metadata.
- If you use `external_id`, treat it as a mapping hint and validate it; it does not replace the subject.
- Handle `user.updated` email changes and `user.deleted` events idempotently.

## Organizations and roles

- Clerk Organizations provide membership and roles/permissions. Map them to a small local permission set.
- The active organization is a client selection. Verify membership server-side with the Backend API or your synchronized membership table before using the organization ID.
- Organization roles in the session token can be stale until refresh. Re-check privileged actions against local membership.
- Do not pass Clerk roles straight through as application authorization.

## Webhooks

Clerk uses Svix. The request carries `svix-id`, `svix-timestamp` and `svix-signature`. Verify with Clerk's `verifyWebhook` helper or a Svix library against the raw body and the endpoint's signing secret.

- Delivery is at least once; duplicates occur. Every attempt for the same event carries the same `svix-id`. Store processed IDs and skip repeats.
- No ordering guarantee. Compare `data.updated_at` and the event `timestamp`; for deleted objects, use the event timestamp. Do not let a late create/update resurrect a deleted user.
- Replay is available for a limited window in the dashboard (30 days generally, 7 days for `user.deleted` in current docs). Reconciliation still matters.
- The payload is untrusted until verified: `type`, `data`, `object`, `timestamp`, `instance_id`.
- Restrict the endpoint to Svix IPs where practical, but signature verification is the control.

## Logout and revocation

- Clearing the local cookie does not end the Clerk session. Use the Clerk client/server sign-out path to end the provider session.
- Revoking a session in Clerk invalidates its token at the provider; a cached token may remain valid until expiry depending on verification mode. Know the window.
- Provide a device/session list and a global sign-out path for sensitive accounts.
- Test logout in a second browser and with an old token.

## Test cases

1. Valid token resolves the intended local user.
2. Expired token rejected.
3. Token from another Clerk instance rejected by issuer; audience is asserted only for token models that carry `aud`.
4. Token with a wrong `azp` rejected by `authorizedParties`.
5. A valid token for user A cannot read user B or tenant B.
6. Removing a user from an organization denies the next privileged request.
7. Replayed `user.updated` does not duplicate or regress data.
8. Late `user.created` after `user.deleted` does not restore access.
9. Unsigned webhook rejected without side effects.
10. `unsafe_metadata` cannot grant a role.

## Sources

- Clerk, *verifyToken()*, https://clerk.com/docs/reference/backend/verify-token — accessed 2026-12-08.
- Clerk, *Webhooks overview*, https://clerk.com/docs/webhooks/overview — accessed 2026-12-08.
- Clerk, *Backend API*, https://clerk.com/docs/reference/backend-api — accessed 2026-12-08.
- Clerk, *Documentation*, https://clerk.com/docs — accessed 2026-12-08.

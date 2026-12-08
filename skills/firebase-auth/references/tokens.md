# Tokens and sessions

## Token types

| Token | Lifetime | Where it lives | Use |
|---|---|---|---|
| ID token (JWT) | One hour | Client memory / secure storage | Prove identity to backend and rules |
| Refresh token | Until deleted, disabled or major account change | Client secure storage | Obtain new ID tokens |
| Session cookie | Configured by the server | HttpOnly cookie | Web server session |

The ID token is short lived by design. Clients refresh it automatically; a
forced refresh (`getIdToken(true)` in the web modular API) is for picking up
changed claims, not for routine calls.

## ID token claims to check

The Firebase documentation lists the verification constraints:

- header `alg` is `RS256` and `kid` matches a published key;
- `exp` is in the future and `iat` in the past;
- `aud` equals the Firebase project id;
- `iss` equals `https://securetoken.google.com/<projectId>`;
- `sub` is a non-empty uid;
- `auth_time` is in the past.

The Admin SDK `verifyIdToken` performs the signature, expiry, audience and
issuer checks. Still inspect `email_verified`, `auth_time` and any custom claim
your authorization depends on.

## Backend verification (Node.js Admin SDK)

```js
import { getAuth } from "firebase-admin/auth";

async function requireUser(req, res, next) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "missing token" });
  try {
    const decoded = await getAuth().verifyIdToken(token, true); // checkRevoked
    req.user = { uid: decoded.uid, claims: decoded };
    next();
  } catch (err) {
    return res.status(401).json({ error: "invalid token", code: err.code });
  }
}
```

Rules:

- Derive identity only from the verified token. Never accept uid, email or
  role from the request body.
- `checkRevoked = true` costs a backend round trip. Use it for sensitive
  operations (account changes, payments, admin actions) and document the
  choice.
- Cache decoded results only for the request lifetime, not indefinitely.
- Reject tokens for the wrong project; configure the project id explicitly.

## Revocation

Admin SDK `revokeRefreshTokens(uid)` invalidates refresh tokens. Existing ID
tokens remain valid until expiry unless `checkRevoked` is used. Security rules
can approximate revocation by comparing `auth.token.auth_time` with a stored
revocation timestamp, at the cost of extra reads.

Password and email changes revoke tokens automatically. Deleting or disabling a
user has the same effect on refresh tokens.

## Session cookies

For server-rendered web sessions, the Admin SDK can mint a session cookie from
a fresh ID token. Set `HttpOnly`, `Secure`, `SameSite`, a bounded expiry, and
verify the cookie with `verifySessionCookie(cookie, true)` on each request.
Never store an ID token in `localStorage` when an HttpOnly session cookie is
appropriate.

## Client storage by platform

- Web: in-memory for the Firebase SDK, or an HttpOnly cookie for a server
  session. Avoid long-lived tokens in `localStorage` for sensitive apps.
- Android: the SDK persists sessions; keep the device keystore in mind for
  custom secrets.
- Apple: keychain-backed storage; treat the device as potentially shared.

## Common mistakes

- Treating a decoded JWT (`jwt.decode`) as verified.
- Checking only `request.auth != null` in rules.
- Caching a user's claims forever after a role change.
- Logging full tokens or refresh tokens.
- Shipping Admin SDK credentials to a client to "simplify" verification.

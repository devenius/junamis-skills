# Claims and roles

## What custom claims are for

Custom claims carry authorization assertions (role, tenant, plan level) inside
the ID token. They are not a profile store: every authenticated request carries
the token, so keep it small and stable.

Documented constraints (checked 2026-12-08):

- Payload must not exceed **1000 bytes**.
- Must be JSON-serializable: string, number, boolean, array, object, null.
- Must not use OIDC reserved names or Firebase reserved names.
- Set only from a privileged server with the Admin SDK.

## Setting claims

```js
import { getAuth } from "firebase-admin/auth";

await getAuth().setCustomUserClaims(uid, {
  admin: true,
  tenantId: "acme",
  accessLevel: 9,
});
```

`setCustomUserClaims` **overwrites** the whole custom-claims object. To change
one claim, read `user.customClaims`, merge, then write. Existing sessions keep
the old claims until refresh.

To clear claims, pass `null`.

## Propagation

New claims reach a client when:

1. the user signs in or re-authenticates, or
2. the existing ID token expires and is refreshed, or
3. the client forces a refresh with `getIdToken(true)`.

A role change is therefore eventually consistent, bounded by the one-hour ID
token lifetime. Never assume it is instant. For high-risk actions, re-read the
user record or use `checkRevoked` on the backend.

## Reading claims safely

- Backend: only after `verifyIdToken`; read `decoded.admin`, `decoded.tenantId`.
- Rules: `request.auth.token.admin == true` for Firestore,
  `auth.token.admin === true` for Realtime Database.
- Client: `getIdTokenResult()` is for UI only, never authorization.

## Role design

- Prefer a small number of coarse roles plus a tenant id over long role lists.
- Avoid putting permissions that change often in claims; use a server lookup
  for those.
- Keep claim names stable and documented; both rules and backend read them.
- Do not store personal data, emails or secrets in claims.
- Consider a separate `admin` or `staff` collection if the role set grows
  beyond what fits in 1000 bytes.

## Multi-tenancy

Two viable models:

| Model | Isolation | Notes |
|---|---|---|
| `tenantId` claim + tenant path in data | Rules compare claim to path | Simple, needs strict rules |
| Firebase Auth multi-tenancy (tenant objects) | Separate tenant identity pools | More setup; map tenant to data deliberately |

Whichever is used, test cross-tenant reads and writes explicitly.

## Anti-patterns

- Trusting a client-provided role.
- Setting claims from client code or an unprotected endpoint.
- Assuming a demoted admin lost access immediately.
- Encoding a growing permission list into claims until it exceeds 1000 bytes.
- Using claims for feature flags or display data.

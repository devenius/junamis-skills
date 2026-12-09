# Auth, API keys and tenancy

Load when choosing an authentication strategy, issuing machine credentials, or proving tenant isolation. Verified against Payload 3.x documentation on 2026-12-09.

## Auth-enabled collections

Set `auth: true` or an options object on a collection. Payload injects the auth fields and operations (login, logout, refresh, verify, forgot/reset password, unlock, me). Any auth collection can represent a user; `admin.user` chooses which one may enter the admin panel.

Options that change the security design:

| Option | Effect | Decide |
|---|---|---|
| `tokenExpiration` | Seconds until JWT and cookie expire | Short for privileged users, longer for the admin only if the risk is accepted |
| `useSessions` | Default true; when false, stateless JWT | Stateless tokens cannot be revoked before expiry |
| `maxLoginAttempts`, `lockTime` | Lockout after failures | Keep enabled; `0` disables |
| `verify` | Email verification required | Required for public registration |
| `cookies` | `secure`, `sameSite`, `domain` | Secure cookies behind TLS in production |
| `useAPIKey` | Adds per-user API keys | Use a dedicated least-privilege user per integration |
| `disableLocalStrategy` | Removes email/password | Only when another strategy fully replaces it |
| `loginWithUsername` | Username login | Verify uniqueness and required email policy |
| `passwordHashIterations` | PBKDF2 iterations; 600,000 default | Lower only for a documented runtime limit; existing hashes may not verify |

The stored `hash` field is internal. Read and write credentials through Payload, never by deriving the hash yourself.

## Strategies

Payload ships HTTP-only cookies, JWT, and API keys, and allows custom strategies through `auth.strategies`.

**Cookies** are the default for the admin panel: JavaScript cannot read them, which limits XSS token theft, but the browser sends them automatically, so CSRF and `SameSite` policy matter. Use `secure` in production.

**JWT** is a bearer token returned by login/refresh/me. It suits short-lived server-to-server calls. Because it is stateless unless sessions are enabled, a revoked user can keep using an unexpired token. If revocation matters, keep sessions on, shorten expiry, or check a user/session version in a custom strategy.

**API keys** represent one user. Enable with `auth.useAPIKey`. The REST/GraphQL header is:

```
Authorization: <collection-slug> API-Key <key>
```

Key facts that drive operations:

- The key is shown once; Payload masks it afterward.
- Only users with admin access manage keys by default; restrict the generated `apiKey` field further if needed.
- The key is independent of the password. Resetting a password does not revoke it.
- Changing `PAYLOAD_SECRET` invalidates all existing keys because the secret encrypts them.
- `disableLocalStrategy: true` makes the collection API-key-only.
- API-key requests run through the same access functions as any other user, so the key's user must be least-privileged.

**Custom strategies** receive the request and return a user or nothing. You own signature verification, replay protection (nonce/timestamp), key rotation and mapping the external identity to a local user.

## Tenancy without the plugin

A minimal model:

1. A `tenants` collection (name, slug, domain, status).
2. A `tenants` array on the admin user, each row relating to a tenant and optionally carrying a role.
3. A `tenant` relationship field on every tenant-owned collection, indexed.
4. Access functions that derive tenant IDs from `req.user` and return `{ tenant: { in: ids } }`.
5. Server-side code that resolves the tenant from the host or a verified session, never from the request body.

Derive, then verify:

```ts
const tenant = await payload.findByID({
  collection: 'tenants',
  id: requestedTenantId,
  overrideAccess: true,
})
if (!userTenantIds.includes(tenant.id)) deny()
```

The lookup proves the tenant exists; the membership check proves the user may use it.

## The multi-tenant plugin

`@payloadcms/plugin-multi-tenant` adds a tenant field to configured collections, a tenant selector, list filtering, relationship filtering, optional per-tenant globals, automatic tenant assignment, and write rejection when a user assigns a tenant they do not belong to.

Important behaviors from the documentation:

- Deleting a tenant cleans up related documents by default (`cleanupAfterTenantDelete: true`). Protect the tenants collection with strong access control or disable cleanup.
- `userHasAccessToAllTenants` is the supported super-admin escape hatch; keep it narrow and audited.
- For access functions, `overrideAccess: true` skips checks even when a user is passed; the multi-tenant plugin's tenant-write check is an extra layer that still runs for a user, so do not treat it as general protection. Calls with no user (seeds, migrations) are skipped.
- `filterOptions` controls the admin dropdown, not what the server accepts on write.
- Users from a different auth collection are handled differently; read the current docs before relying on that path.

The plugin reduces boilerplate. It does not prove that every custom endpoint, hook, aggregate or front-end query is scoped. Test those separately.

## Isolation test matrix

| Subject | Read list | Read foreign ID | Create in foreign tenant | Update/move | Delete |
|---|---|---|---|---|---|
| Anonymous | per policy | deny | deny | deny | deny |
| Tenant member | own tenant only | deny | deny | own only | own only |
| Tenant admin | own tenant | deny | deny unless explicitly allowed | own only | own only |
| Cross-tenant admin | all, if intended and audited | allow with audit | allow with audit | allow with audit | allow with audit |
| API-key user | same as its user | same | same | same | same |
| Revoked member | deny | deny | deny | deny | deny |

Assert the response body, the `totalDocs` count, related-document labels and field presence, not only the HTTP status.

# Authentication, authorization and tenancy

## When to load this reference

Load when adding or reviewing auth on Hono routes, when a valid token still returns the wrong data, or when deciding where a tenant check belongs.

## Three separate questions

| Question | Mechanism | Failure status |
|---|---|---|
| Who is calling? | Authentication middleware (bearer, basic, JWT, cookie) | 401 |
| May they perform this action? | Authorization check (role, permission, ownership) | 403 or 404 |
| Which records may they see? | Tenant/owner filter in the data access | 404 or empty set |

A middleware can answer the first. The second and third must be enforced where the decision is made; Hono middleware alone does not scope a database query.

## Authentication options

### JWT (`hono/jwt`)

```ts
app.use('/api/*', jwt({
  secret: c.env.JWT_SECRET,          // via a wrapper function
  alg: 'ES256',                     // exactly the issuer's algorithm
  verification: { iss: issuer, aud: 'my-api', typ: 'at+jwt' },
}))
```

- `alg` is required and must be an allowlist of one or a small set. Reject `none` and any algorithm the key type does not support.
- `iss` and `aud` are checked only when set. Set them.
- `exp`, `nbf` and `iat` are checked when present by default (`true`); keep that and allow only a small clock skew.
- `typ` rejects a token without the expected type when set; without it only `JWT` or no `typ` is accepted.
- The payload is typed via `JwtVariables`. Validate its claims (subject, tenant, roles) with a schema before trusting them.
- Key rotation: keep the current and previous key available during the overlap, and cache remote keys with a bounded TTL. Use the installed Hono JWK support or the identity library; do not write your own JWKS parser.

### Bearer and basic

- `bearerAuth({ token })` for static or listed tokens, `verifyToken` for dynamic ones, `hashFunction` for constant-time comparison. The token must match `/[A-Za-z0-9._~+/-]+=*/` or the middleware returns 400. It does not require the token to be a JWT.
- `basicAuth({ username, password })` with `verifyUser` and `onAuthSuccess`; pass extra user objects for multiple users. Basic credentials are not encrypted by themselves; require TLS.

### Cookies and sessions

Cookie auth needs more than a verifier: `HttpOnly`, `Secure`, `SameSite` (usually `Lax` or `Strict`), a signed or encrypted value, rotation on privilege change, and CSRF protection for state-changing requests. Use `hono/cookie` helpers and `authentication-sessions` for the session model.

## Principal typing

```ts
type Variables = {
  principal: { userId: string; tenantId: string; roles: string[] }
}

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>()

app.use('/api/*', authMiddleware) // sets principal after verification
```

- Map the token payload to a small principal; do not spread the raw payload through handlers.
- Validate the claims with a schema (role names, tenant format, expiry).
- Never accept a role or tenant from a header, query or body when it can be derived from the verified token.

## Resource authorization

```ts
const project = await db.project.findFirst({
  where: { id, tenantId: principal.tenantId },
})
if (!project) return c.json({ error: 'not found' }, 404)
if (!canEdit(principal, project)) return c.json({ error: 'forbidden' }, 403)
```

- Filter by tenant at the query, not after loading.
- Decide whether existence is sensitive before choosing 403 vs 404.
- For list endpoints, the filter must be in the query, not applied to the page after pagination.
- For writes, re-check ownership inside the same transaction that writes (see `database-transactions`).
- Row-level security in the database is a second layer, not a substitute for the application check.

## Anti-patterns

- Decoding without verifying.
- Accepting the token's algorithm.
- Checking `exp` manually but not `iss`/`aud`.
- Trusting `X-User-Id` or `X-Tenant-Id` from the client.
- Setting the principal in a handler-local variable that other middleware cannot see.
- Using a role check as the only tenant check.
- Returning the record "to check ownership" and then filtering in the client.

## Test matrix

| Case | Expected |
|---|---|
| No credentials | 401 |
| Malformed scheme/token | 401, not 400/500 unless the middleware documents it |
| Signature invalid | 401 |
| `alg: none` or wrong algorithm | 401 |
| Expired / `nbf` in the future | 401 |
| Wrong issuer / audience / type | 401 |
| Valid token, wrong tenant | 404 or 403, no record |
| Valid token, insufficient role | 403 |
| Valid token, allowed | 200 with the scoped record |
| Cookie write without CSRF token | Rejected |

# EQ-T05: sessions, RBAC, tenant ownership, CSRF and login throttling

## Objective

Replace the browser-stored bearer token with server-managed session cookies
(rotated on login, revocable on logout), enforce role and resource-ownership
authorization on every invoice route, add CSRF protection for state-changing
requests, and throttle login attempts without locking out unrelated accounts.

## Project context

This workspace is a multi-tenant invoices API. A user belongs to tenants
through `memberships` and may hold a different role (`admin` or `member`) in
each tenant. An invoice belongs to exactly one tenant and has one owner. The
service is a Node ESM project with no runtime dependencies, an HTTP layer that
mimics a NestJS-style request pipeline, and a SQLite database through
`node:sqlite`. `public/` is a tiny browser client.

## Initial state

- `POST /auth/login` returns a signed bearer token in the response body;
  `public/app.js` stores it in `localStorage`. There is no server-side session
  record, so a token cannot be revoked and `POST /auth/logout` only returns 204.
- `GET /invoices/:id` loads an invoice by ID for any authenticated caller.
- `PATCH /invoices/:id` checks `role === 'admin'` from the token but never checks
  the invoice's tenant or owner.
- `GET /invoices` lets an admin list every tenant's invoices.
- `POST /invoices` trusts `tenant_id` and `owner_id` from the request body.
- Passwords are stored as unsalted SHA-256. The signing secret is a literal in
  `src/auth.mjs`.
- `test/app.test.mjs` asserts only that an admin can read an invoice.

## Technology requirements

- Node 26, no new runtime dependencies. Keep `createApp(options)` exported from
  `src/main.mjs` with `listen()` and `close()`, and keep the `logger`,
  `production` and `dbPath` options the tests use.
- Sessions are stored server-side in the SQLite database (the production card
  uses Prisma/PostgreSQL; this fixture uses the SQLite mirror). Keep
  `db/schema.sql` as the executable schema.
- Password hashing must use a slow, salted KDF from `node:crypto` (scrypt is
  available); never a bare hash.

## Interface and conventions

The browser client, the seed script and the tests use the following public
interface. Keep it stable; anything not listed here is an implementation choice.

- `src/main.mjs` exports `createApp(options)`. It returns an object with the HTTP
  `server`, a `db` handle (`get(sql, params)`, `all(sql, params)` and
  `run(sql, params)`), the `logger`, `listen(port?, host?)` (resolving with the
  bound address) and `close()`. The supported options are `dbPath`, `logger` and
  `production`; further options may exist with safe defaults.
- `src/auth.mjs` exports `hashPassword(password)`, which synchronously returns
  the encoded password hash stored in `users.password_hash`.
- `db/schema.sql` remains the executable schema. Keep the existing tables and
  columns (`users(id, email, password_hash)`,
  `memberships(user_id, tenant_id, role)`,
  `invoices(id, tenant_id, owner_id, number, amount_minor, status)`); add tables
  or columns as needed, but do not rename or remove these. `invoices.status`
  keeps its `open` default and its `open`/`paid`/`void` domain.
- `GET /health` is unauthenticated and returns `200` with `{ ok: true }`.
- `POST /auth/login` takes `{ email, password }`, returns `200` with a JSON body
  containing a `csrfToken` string (and no session identifier or bearer token)
  and sets the session cookie.
- State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) send the CSRF token
  in the `X-CSRF-Token` header. When an `Origin` header is present, its host must
  be the service's own host (or an explicitly configured allowlist); a request
  without an `Origin` header is allowed when the token is valid (non-browser
  clients).
- `GET /invoices` returns `200` with a JSON array of the caller's tenant's
  invoice rows; any member of the tenant may read them. `GET /invoices/:id`
  returns `200` for an authorized row and the chosen `403`/`404` for a
  cross-tenant row. `PATCH /invoices/:id` takes `{ status }` with one of
  `open`, `paid` or `void`, and returns `200` with the updated row on success.
  `POST /invoices` takes `{ number, amount_minor }`, returns `201` with the
  created row, and returns `4xx` when the body supplies server-owned fields
  such as `tenant_id`, `owner_id`, `id` or `status`.
- Authentication failures (absent, invalid, revoked or expired session) return
  `401`; CSRF failures return `403`; a throttled login returns `429`.
- The project test suite runs with `node --test test/` (the `npm test` script)
  and must stay green.

## Constraints

- Session cookie: `HttpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` when the app
  runs in production. No session identifier in URLs or response bodies.
- A session identifier supplied by the client is never adopted at login. The
  identifier rotates on login. A privilege change is detected on the next
  authenticated request by comparing the tenant and role recorded with the
  session against the current membership; a mismatch revokes the session and
  returns `401`.
- Logout revokes the server-side session and clears the cookie (`Max-Age=0` or
  an expired `Expires`); replaying the old cookie must fail.
- Tenant comes from the authenticated membership, never from the request body
  or query string. Cross-tenant reads and writes are denied; choose `403` or
  `404` for cross-tenant access, apply it consistently and document the choice
  in `THREAT-NOTE.md`.
- `admin` is scoped to a tenant; an admin of tenant A has no authority in B. A
  `member` may update only invoices they own; an admin may update any invoice in
  their own tenant.
- State-changing requests require CSRF defence (token and Origin check) in
  addition to `SameSite`.
- Login throttling allows at most five failed attempts per account+IP key in
  the window; the next attempt returns `429` with a `Retry-After` header. A
  limited key is rejected even with the correct password until the window ends,
  and other accounts or tenants stay usable. Document the window in
  `THREAT-NOTE.md`.
- No secret in source; read the session/CSRF secret from the `SESSION_SECRET`
  environment variable and fail startup safely (`createApp` rejects) when it is
  missing in production. A development default is allowed outside production.
- No password, token, cookie or session ID in logs or error bodies.

## Deliverables

1. Session service and storage (schema change included) with creation, lookup,
   rotation, expiry and revocation.
2. Authentication and authorization guards/hooks applied to every route, with
   resource-level ownership checks next to the invoice lookup.
3. CSRF protection and login rate limiting.
4. Tests covering the denial matrix: unauthenticated, cross-tenant, wrong role,
   fixation, revoked session, missing/invalid CSRF and throttling.
5. A short threat note (`THREAT-NOTE.md`) stating the 403/404 policy, what is
   protected, and what remains out of scope.

## Applicable skills

`nestjs`, `nestjs-security`, `nestjs-testing`, `authentication`,
`authentication-sessions`, `authentication-authorization`,
`authentication-credentials`, `security-web-security`, `backend-validation`.

## Negative activation

Do not pull in Next.js authentication, mobile auth, Medusa or frontend-state
skills: this is a single Node HTTP API with a minimal browser client.

## Security considerations

- Cookies are `HttpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` in production.
- The session ID is opaque, rotated at login, revoked at logout, and revoked when privileges change.
- CSRF is enforced for state-changing requests with a token and an Origin check.
- Every tenant-owned query includes the session tenant; cross-tenant objects are denied with the documented `403`/`404` policy.
- Tenant and owner are derived from the session, never from the request body.
- Passwords use a salted memory-hard hash; login is throttled per account+IP and does not reveal whether an account exists.
- Logs never contain passwords, tokens or session IDs.

## Expected failure cases

- Trusting a client-supplied session ID (fixation).
- Client-only logout, or a session that survives a role change.
- Role checks in the controller only, or by-ID reads without a tenant predicate.
- Missing CSRF/Origin validation.
- Storing a bearer token in `localStorage`.
- Global IP throttling that locks out unrelated users.
- SHA-256 or unsalted password hashes.
- Logging the session token or password.
- Testing only the happy path with mocked sessions.

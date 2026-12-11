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

## Constraints

- Session cookie: `HttpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` when the app
  runs in production. No session identifier in URLs or response bodies.
- A session identifier supplied by the client is never adopted at login. The
  identifier rotates on login and when privileges change.
- Logout revokes the server-side session; replaying the old cookie must fail.
- Tenant comes from the authenticated membership, never from the request body
  or query string. Cross-tenant reads and writes are denied; choose `403` or
  `404` for cross-tenant access, apply it consistently and document the choice.
- `admin` is scoped to a tenant; an admin of tenant A has no authority in B.
- State-changing requests require CSRF defence (token and/or Origin check) in
  addition to `SameSite`.
- Login throttling is keyed so that one account's failures do not block another
  account or tenant.
- No secret in source; read the session/CSRF material from configuration with a
  safe startup failure when it is missing in production.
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
- Every tenant-owned query includes the session tenant; cross-tenant objects return 404.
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

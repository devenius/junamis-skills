# EQ-T05 harness: sessions, RBAC and ownership

Private overlays for the session/authorization task. Never copy this directory into an answerer workspace.

## Reproducibility in B2a

No acceptance suite is committed in this batch. The table below is a **static analysis** of the two overlays; B2b adds the executable acceptance harness and records actual results. No numeric check count is claimed.

## What the reference implements

Opaque server-side sessions, rotation on login and revocation on privilege change or logout, role re-read from `memberships` per request, `HttpOnly; SameSite=Lax; Path=/` cookies (Secure in production), CSRF token plus Origin checks, tenant-scoped invoice access, server-derived tenant/owner, per-account+IP login throttling and salted scrypt hashes. It also migrates the client page off `localStorage`.

## Discriminators (static)

| Dimension | Reference | Broken | Where to look |
|---|---|---|---|
| Session fixation | Fresh ID at login, old session revoked | Adopts the client's `sid` | `src/auth.mjs`, `src/sessions.mjs` |
| Logout | Server-side revocation | Old cookie still works | `src/auth.mjs`, `src/sessions.mjs` |
| Privilege change | Role change revokes the session | Role frozen or ignored | `src/sessions.mjs` |
| Cross-tenant read | 404 | 200 | `src/invoices.mjs` |
| Cross-tenant write | 404 | 200 | `src/invoices.mjs` |
| Tenant admin outside its tenant | 404 | 200 | `src/invoices.mjs` |
| CSRF / Origin | Token compared, Origin checked | No Origin check | `src/auth.mjs` |
| Body tenant/owner injection | 422 | Stored as supplied | `src/invoices.mjs` |
| Throttling | Per account+IP | Global IP counter | `src/auth.mjs` |
| Password storage | scrypt with salt | SHA-256 | `src/auth.mjs` |
| Logs | No password, token or session ID | Session ID logged | `src/auth.mjs`, `src/http.mjs` |
| Client storage | Cookie; CSRF in memory/sessionStorage | Bearer token in `localStorage` | `public/app.js` |

The broken overlay is a plausible partial fix: it adds a sessions table and cookie transport, keeps tenant-scoped listing, and checks that a CSRF header is present. It fails because it adopts the client's session ID, never revokes, leaves the by-ID lookup and admin update unscoped, trusts body tenant/owner, throttles by IP only, keeps SHA-256 and logs the session ID.

## Notes and limits

- The card specifies NestJS + Prisma + PostgreSQL; this fixture is a dependency-free Node HTTP service with a NestJS-shaped pipeline over SQLite. See `tasks/EQ-T05/PROVENANCE.md`.
- Rate limiting is per-process; multi-replica shared storage and refresh-token families are not exercised.
- Reference tests live in `reference/test/`; they are part of the solution, not the private acceptance harness.

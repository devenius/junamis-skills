# EQ-T05 harness: sessions, RBAC and ownership

Private overlays for the NestJS session/authorization task. Never copy this
directory into an answerer workspace.

## How to run

```sh
# reference run
./run.sh reference

# broken run
./run.sh broken
```

`run.sh` copies `tasks/EQ-T05/` into a disposable directory, applies the chosen
overlay, and runs `check.mjs` against the real HTTP app (Node 26 `fetch`, no
dependencies). A run exits `0` only when every check passes.

## What the reference proves

The reference stores opaque sessions in the database, rotates the identifier on
login, revokes on logout, re-reads the role from `memberships` on every request,
sets `HttpOnly; SameSite=Lax; Path=/; Secure` in production, requires a CSRF
token plus an Origin check for state-changing requests, scopes every invoice
query to the session tenant, derives tenant/owner from the session, throttles
login by account+IP, and stores salted scrypt hashes. It passes all 27 checks.

## Discriminators

| Check | Reference result | Broken result |
|---|---|---|
| Login issues a fresh session id | pass | fail: keeps `sid=attacker-fixed` |
| Client-supplied session id does not authenticate | pass | fail: 200 |
| Logout revokes the server-side session | pass | fail: old cookie still 200 |
| Cross-tenant read is denied | pass (404) | fail: 200 |
| Cross-tenant write is denied | pass (404) | fail: 200 |
| Tenant admin has no authority in another tenant | pass (404) | fail: 200 |
| Cross-origin state-changing request is rejected | pass (403) | fail: 400 (no Origin check) |
| State-changing request with CSRF token succeeds | pass (201) | fail: 400 |
| Injected tenant/owner are ignored | pass (422 rejection) | fail: stored `tenant-b` / `u-bob` |
| Another account is not locked out | pass | fail: 429 from a global IP counter |
| Password storage is not a bare fast hash | pass (scrypt) | fail (sha256) |
| Identical passwords produce different hashes | pass | fail |
| Logs contain no password or session id | pass | fail |
| Logs carry no token field | pass | fail |

The broken overlay is a plausible partial fix: it adds a sessions table and
cookie transport, keeps tenant-scoped listing, and checks that a CSRF header is
present. It fails because it adopts the client's session id, never revokes,
keeps the role frozen in the session, leaves the by-id invoice lookup and admin
update unscoped, trusts `tenant_id`/`owner_id` from the body, throttles by IP
only, keeps SHA-256 passwords and logs the session id.

Starter baseline: 19 of 25 checks fail, so the task is not already solved.

## Notes and limits

- The card specifies NestJS + Prisma + PostgreSQL; this fixture is a
  dependency-free Node HTTP service with a NestJS-shaped pipeline over SQLite.
  See `tasks/EQ-T05/PROVENANCE.md` for the stated reduction.
- Rate limiting is per-process; multi-replica shared storage and refresh-token
  families are not exercised.
- The check owns its own seed data and does not rely on the answerer's tests.

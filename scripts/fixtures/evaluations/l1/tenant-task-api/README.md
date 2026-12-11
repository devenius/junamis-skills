# L1-D: tenant-scoped authenticated task API

A small multi-tenant task API written in Python 3 with only the standard
library: `ThreadingHTTPServer` on an ephemeral `127.0.0.1` port and SQLite.

## What it exercises

- Registration and login with salted PBKDF2 password hashes and an expiring
  HMAC-signed bearer token.
- `401` for missing, malformed, expired, tampered and foreign-signed tokens;
  `403` when the membership behind a valid token is revoked.
- Tenant identity comes from the verified token and is re-checked against the
  `memberships` table; a client-supplied `tenant_id` is rejected as an unknown
  field, never trusted.
- Task CRUD scoped by `tenant_id`: cross-tenant `GET`, `PATCH` and `DELETE` all
  answer `404` and leave the owner's row unchanged.
- Strict request validation (`400`), duplicate registration (`409`), create
  (`201` with `Location`) and delete (`204`).
- Responses never contain the password, hash, salt or internal error detail.
- SQL-injection payloads are stored literally and cannot change the query.
- A v1 -> v2 migration adds `tenants`, `memberships` and a NOT NULL
  `tasks.tenant_id` through a table rebuild, backfills existing rows, preserves
  ids and data, and adds the `(tenant_id, status)` composite index.
- 24 concurrent creates followed by `PRAGMA integrity_check`.
- Server shutdown releases the socket and handler threads.

## Run

```sh
python3 -m unittest discover -s tests -v
sqlite3 "${TMPDIR:-/tmp}/tenant-task-api/app.db" 'PRAGMA integrity_check;'
```

The suite writes its database under the process temp directory (the L1 runner
sets `TMPDIR` to a private directory); the manifest's second command checks that
file with the `sqlite3` CLI and removes it after a successful check.

## Layout

- `app/server.py` - HTTP routing, response mapping and lifecycle.
- `app/service.py` - identity, tenant resolution and task use cases.
- `app/validation.py` - request shapes and limits.
- `app/security.py` - PBKDF2 hashing and HMAC tokens.
- `app/db.py` - connections, transactions and the migration runner.
- `app/migrations/` - versioned SQL (`PRAGMA user_version`).
- `tests/` - HTTP-level tests plus migration tests.

## Limitations

- The HMAC secret is per process; tokens do not survive a restart.
- SQLite serializes writers: the concurrency test proves no corruption under
  parallel writers, not throughput.
- Mechanics only: rate limiting, MFA, recovery and token revocation lists are
  deliberately out of scope.
- Requires Python 3.11+ and SQLite 3.37+ (`STRICT` tables).

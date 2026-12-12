# Threat note: EQ-T05 (alternative implementation)

## Assets and boundaries

Session IDs, CSRF tokens, password hashes, invoice rows and the tenant boundary.
The browser is untrusted; sessions and memberships are server state.

## Policies

- **Cross-tenant policy: 404.** Reads and writes for an invoice outside the
  session tenant return `404 not_found`, so the other tenant's object is not
  disclosed. Role or ownership failures inside the tenant return `403`.
- **Login throttling:** five failed attempts per account+IP in a 60-second
  fixed window, then `429` with `Retry-After`; other accounts are unaffected.
- **Secret configuration:** `SESSION_SECRET` must be set in production;
  startup fails otherwise. CSRF tokens are stored only as SHA-256 digests.

## Controls

- Opaque server-side sessions: rotated at login, revoked at logout, revoked on a
  membership role change, absolute expiry.
- Tenant and owner are taken from the session; body-supplied server-owned
  fields are rejected.
- CSRF: session-bound token compared by digest plus Origin allowlist.
- Passwords: scrypt with a random salt.
- Logs contain event names and IDs only.

## Out of scope

- Multi-replica throttling and revocation propagation.
- Refresh-token families and device management.
- PostgreSQL row-level security (the fixture is SQLite).
- A production front end.

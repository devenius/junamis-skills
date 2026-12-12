# Threat note: EQ-T05 (independent implementation)

## Assets

Session tokens, CSRF tokens, password hashes, invoice records and the tenant
boundary.

## Trust boundaries

- The browser is untrusted: cookies, headers and bodies can be forged.
- The session store is authoritative for identity; the membership table is
  authoritative for role and tenant.
- Tenant A and tenant B must not observe each other's invoices.

## Policies

- **Cross-tenant policy: 403.** A caller that presents a valid session but asks
  for an invoice owned by another tenant receives `403 forbidden`, consistently
  for reads and writes. Same-tenant but unauthorized role/ownership failures are
  also `403`; a truly absent invoice is `404`.
- **Login throttling:** a sliding 60-second window permits five failed attempts
  per account+IP key. Further attempts get `429` with `Retry-After`, even with
  the correct password, and other accounts remain usable.
- **Secret handling:** the session/CSRF secret is read from `SESSION_SECRET`;
  production startup fails when it is absent. Only SHA-256 digests of session
  tokens are stored.

## What is protected

- Sessions are server-side, rotated at login, revoked at logout and revoked when
  the membership role changes.
- Every invoice query includes the session tenant; tenant and owner are derived
  from the session, never the body.
- State-changing requests need a session-bound CSRF token and a matching Origin
  when an Origin is sent.
- Passwords use PBKDF2-SHA-256 with a per-user random salt.

## Out of scope / residual risk

- Throttling is per process; replicas do not share counters.
- Refresh-token families, device binding and multi-replica revocation are not
  implemented.
- SQLite is not PostgreSQL; row-level security is not exercised.
- The bundled browser page is a fixture, not a production SPA.

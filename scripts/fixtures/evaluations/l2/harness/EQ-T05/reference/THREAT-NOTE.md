# Threat note: EQ-T05

## Assets

Session identifiers, CSRF tokens, password hashes, invoice records, tenant boundaries.

## Trust boundaries

- Browser to HTTP server: cookies and request bodies are untrusted.
- Session to membership store: the role is server state, never a client claim.
- Tenant A to tenant B: every by-ID read and write is scoped by the session tenant.

## Threats and controls

| Threat | Control |
|---|---|
| Session fixation | Login revokes the presented session and issues a fresh opaque ID. |
| Stolen session after logout | Server-side revocation; the cookie is cleared as well. |
| Privilege change with an old session | The role recorded at session creation is compared with current membership; a change revokes the session. |
| CSRF | SameSite cookie, `x-csrf-token` compared in constant time, Origin check for state-changing requests. |
| IDOR / cross-tenant access | Every invoice query includes `tenant_id`; cross-tenant objects return 404. |
| Role escalation through the body | `tenant_id`/`owner_id`/`status` are server-owned and rejected when supplied. |
| Credential stuffing | Per-account+IP throttling, generic 401, dummy hash for unknown users. |
| Password cracking | scrypt with per-user salt and rehash on policy change. |
| Token leakage in logs | Only event names and opaque user/tenant IDs are logged. |

## Residual risks

- Per-process throttling does not survive multiple replicas.
- Refresh-token families and device binding are not implemented.
- The client is a fixture page, not a production SPA.
- SQLite is not PostgreSQL; the tenant predicate is exercised, but RLS is not.

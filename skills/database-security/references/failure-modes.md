# Database security failure modes

## When to load this reference

Load when a control has failed or is suspected: unexpected rows are visible, a tenant saw another tenant's data, a revoke broke production, a credential leaked, or an audit trail is missing or suspect.

## Triage order

1. **Stop the exposure, not the evidence.** Revoke the narrowest path, disable the leaked credential, or isolate the network route. Preserve logs and configuration before cleanup.
2. **Establish scope.** Which role, which objects, which tenants, from when to when. Use audit and access logs, not assumptions.
3. **Confirm the mechanism.** Reproduce in a non-production copy with the same role and settings.
4. **Fix the root cause.** A missing `WITH CHECK`, an owner connection, a shared credential, a permissive host rule.
5. **Re-test allowed and denied.** A fix without a denial test is a hypothesis.
6. **Disclose and record.** Follow the incident and privacy process; record the residual risk and the control gap.

## Bypass and isolation failures

| Symptom | Likely cause | Check | Fix |
|---|---|---|---|
| All rows visible despite policies | Runtime role is owner, superuser or `BYPASSRLS` | Role attributes and table owner | Move ownership, `FORCE` RLS, remove bypass |
| Cross-tenant `INSERT` succeeds | `WITH CHECK` missing or wrong | Policy definitions for each command | Add check; test insert and update |
| Cross-tenant `UPDATE` moves a row | `USING` only, or no update policy | `pg_policies`, affected row counts | Add `WITH CHECK`; test old and new row |
| Tenant context leaks between requests | Session-level `SET` with a pooler | Pooler mode, reset query, concurrent test | Transaction-local setting, reset, retest |
| Reporting view shows everything | View runs as owner or bypasses RLS | View owner and `security_invoker` | Recreate with invoker semantics or restrict |
| Background job sees all tenants | Job connects with a maintenance role | Connection identity per job | Give each job a scoped role and context |
| Direct SQL bypasses the ORM filter | Raw connection with broader grants | Grants and query paths | Enforce in the database, not only in code |

A passing test as an administrator proves nothing about the runtime role. Always test as the exact login the application uses.

## Over-grant and escalation

- **`PUBLIC` execute on definer functions.** Any login can invoke owner privileges. Revoke, pin `search_path`, review the body.
- **Writable `search_path`.** A role can shadow a function, operator or table. Remove `CREATE` from the schema and qualify names.
- **Default privileges too broad.** New tables silently inherit wide grants. Audit `pg_default_acl` and re-run after ownership changes.
- **Column grants bypass row intent.** A column-level grant still needs a row policy; test both.
- **`COPY`, export or backup roles.** These can move the whole dataset; treat them as privileged and separate from runtime.

## Authentication and transport failures

| Failure | Detection | Response |
|---|---|---|
| Trust or passwordless rule on a reachable interface | Host-rule inspection | Remove, require TLS and strong auth, reload, verify |
| Weak or legacy password hash | Authentication method inventory | Migrate verifiers, update rules, force reset if exposed |
| TLS available but not required | Connection statistics show plaintext sessions | Reject plaintext, set client verification, retest |
| Shared credential across services | Secret inventory and connection logs | Split per consumer, rotate, revoke the shared value |
| No lockout or rate limit | Repeated failed logins in logs | Add throttling at the database or proxy, alert |

If a credential may be exposed, treat it as compromised: revoke first, then rotate dependents, then clean repositories. Do not test the credential against a live system or paste it into a ticket.

## Destructive change and lockout

- Revoking a grant, enabling `FORCE` RLS, changing host rules or moving ownership can take production down immediately.
- Before the change: list affected objects, confirm the real role, prepare a rollback grant, choose a maintenance window, and have a break-glass path.
- After the change: run the allowed path first, then the denied path. If the allowed path fails, roll back rather than widening access under pressure.
- `DROP ROLE`, `REASSIGN OWNED` and `DROP OWNED` can remove objects. Require approval, a verified backup and a per-database object list.
- Keep break-glass credentials time-bound, alerted and reviewed. A permanent emergency account is the control that fails last and matters most.

## Audit failures

| Failure | Consequence | Response |
|---|---|---|
| Audit disabled after restart | Blind period | Preload/configure persistently, alert on setting drift |
| Logs contain secrets or PII | Secondary exposure | Redact at the emitter, purge affected stores, restrict access |
| Audited role can delete its records | Tampering | Separate destination and role, append-only storage |
| Clock skew | Cannot order events | Time synchronization, ingest timestamps |
| Retention shorter than investigation window | Evidence lost | Extend retention, archive, test retrieval |
| Huge log volume | Cost and dropped events | Narrow events, sample, filter at source |

## Reporting a security finding

Give: identifier, severity, control affected, evidence (query output, configuration line, test result), affected actors and data, smallest safe remediation, rollback, and whether the issue blocks launch. Mark unverified items `unverified` with the exact check that would resolve them. Never include a secret, a full sensitive value or production row data in the report.

## Sources

- OWASP, *Database Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (accessed 2026-12-08).
- PostgreSQL 19, *Client Authentication* and *Row Security Policies*: https://www.postgresql.org/docs/19/auth-pg-hba-conf.html (accessed 2026-12-08).
- PostgreSQL 19, `REASSIGN OWNED` and `DROP OWNED`: https://www.postgresql.org/docs/19/sql-reassign-owned.html (accessed 2026-12-08).
- NIST, *SP 800-61 Rev. 3*, incident response: https://csrc.nist.gov/pubs/sp/800/61/r3/final (accessed 2026-12-08).
- OWASP, *Logging Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html (accessed 2026-12-08).

# Security failure modes and recovery

## When to load this reference

Load when a PostgreSQL access control, RLS, authentication, TLS or audit control has failed or is suspected: a cross-tenant read, an owner bypass, a lockout, a leaked pooler context, a definer-function escalation, a broad `pg_hba` rule, or missing audit records. Preserve evidence and keep an operator path before changing grants.

## Triage rules

- Confirm the instance, role, database and whether the connection used TLS. A finding from a staging database is not a production finding.
- Preserve the current `pg_hba`, role, grant and policy definitions before editing. A rollback grant beats a memorized command.
- Do not widen access to "test" a fix. Use a read-only identity or an isolated copy.
- Record the exact statement, role, timestamp and observed output. Redact secrets and personal data from the report.

## Common failures

| Failure | Symptom | Immediate recovery | Prevention |
|---|---|---|---|
| Owner bypass | RLS enabled but the application sees every tenant | Move ownership to a non-login owner, add `FORCE ROW LEVEL SECURITY`, re-test as the runtime login | Never let the runtime role own tables; test both owner and non-owner paths. |
| Missing `WITH CHECK` | A tenant can insert, or change a row, into another tenant when the check is absent or broader than the read filter | Add the check, repair moved rows, re-test | Write `USING` and `WITH CHECK` for every write policy, including `INSERT`, which has no `USING`. |
| `BYPASSRLS` on the app role | Policies never apply | Revoke `BYPASSRLS`, reconnect, verify | Grant it only to controlled backup/ETL roles. |
| Pooler context leak | A request sees the previous tenant's rows | Stop the pooler or drain it; reset sessions; fix to `SET LOCAL` | One transaction per request, reset on release, concurrent tenant test. |
| `PUBLIC` execute on a definer function | Any login can invoke elevated logic | `REVOKE ALL ... FROM PUBLIC`, grant narrowly, review the body | Default revoke in every migration that creates a function. |
| Writable `search_path` | A shadow object or function is used | Remove `CREATE` from the schema, pin the path, drop the shadow object | Fixed `search_path`, schema qualification, least privilege. |
| Broad or misordered `pg_hba` | A `0.0.0.0/0` rule matches before the specific rule | Move specific rules first, use `hostssl`, reload, inspect | Review order and method; explicit rejects at the end. |
| TLS available but not required | Clients connect unencrypted without error | Add `hostssl` and `hostnossl ... reject`, reload, reconnect | Test a non-TLS connection in CI or staging. |
| Expired or untrusted certificate | Clients fail verification after a change | Replace the certificate/CA, reload, verify chain and hostname | Monitor expiry; include the CA in the trust store. |
| Audit log mutable or noisy | Audited role can delete rows; logs contain secrets | Revoke write/read from the app, disable parameter logging, ship off-host | Insert-only audit table, redaction, separate audit role. |
| Hardening lockout | The application or operators cannot connect | Use local peer/superuser break-glass, restore the previous grant or `pg_hba` line | Stage changes, keep a rollback grant, test with the real role. |
| Destructive role change | `DROP ROLE`/`DROP OWNED` removed objects or access | Restore from backup or recreate; assess blast radius | Require approval, run per database, list objects first. |
| MD5/SCRAM mismatch | `password authentication failed` after a policy change | Reset the password under `scram-sha-256`, update the client | Rotate verifiers before switching the method. |
| Provider abstraction gap | `pg_hba` or roles cannot be inspected directly | Verify behavior through connection tests and provider audit logs | Record the control gap and the compensating control. |

## Owner bypass check

```sql
SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity,
       pg_get_userbyid(c.relowner) AS owner
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'app' AND c.relkind = 'r';
```

If the runtime role appears as owner and `relforcerowsecurity` is false, policies are bypassed. Fix ownership first; `FORCE` is the fallback when ownership cannot move immediately. Re-run the cross-tenant tests as the runtime login, not with `SET ROLE` from a superuser.

## Pooler leak test

Use two concurrent sessions with different tenant values and interleave queries through the pooler. A single request cannot reveal a leaked backend. Check the pooler's reset configuration (`server_reset_query`, `server_reset_query_always`) and whether the application uses `SET` or `SET LOCAL`. The durable fix is transaction-local context plus a reset on release; clearing the symptom by restarting the pooler does not fix the code.

## pg_hba lockout

1. If a local socket still works, connect as the operating-system `postgres` user with `peer` and repair the rule: `sudo -u postgres psql`.
2. If only remote access is broken, edit `pg_hba.conf` from the host, validate order, and reload with `SELECT pg_reload_conf();`. Inspect `pg_hba_file_rules` for `error`.
3. If the server will not start or no rule permits you, use the documented single-user procedure after stopping the server; this requires host access and downtime.
4. Restore the narrow rule, test with the real client and `sslmode=verify-full`, then remove any temporary broad rule immediately.

A reload with a parse error may leave the previous rules active; do not assume the new file is in effect until the view shows no error and a connection test matches the intent.

## Definer escalation

```sql
SELECT n.nspname, p.proname, pg_get_userbyid(p.proowner) AS owner,
       p.prosecdef, p.proconfig, p.proacl
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE p.prosecdef;
```

Look for a superuser owner, an owner that owns the target table without forced RLS, a missing `search_path`, `PUBLIC` execute, or dynamic SQL built from caller input. Revoke execute first to stop the path, then fix the owner and path, then grant to the intended group. Do not leave the function callable while "reviewing" it.

## Certificate and TLS failures

Check the server's `ssl`, certificate/key paths, key permissions, CA file and `ssl_min_protocol_version`; check the client's `sslmode`, `sslrootcert`, `sslcert` and `sslkey`. `verify-full` failures are usually a hostname mismatch, an incomplete chain or an expired certificate. Do not fall back to `sslmode=require` as a fix; it encrypts without authenticating the server.

## Audit gaps

If a sensitive action is missing from the log, check in order: the extension is loaded (`shared_preload_libraries`), the class is enabled, the statement is in that class, the role cannot override the setting, the log destination is writable, and the shipper is current. If a secret or personal data appears in the log, stop, restrict access, rotate the exposed credential, purge within the retention policy, and fix the setting that captured it. Do not paste the value into the incident record.

## Reporting

Report the control, the environment, the exact test, the observed result and the remaining exposure. Mark any path that could not be tested as `unverified` with the access or decision needed. A role matrix or policy file is not evidence that isolation works; only a denied request from the real role is.

## Sources

- PostgreSQL 19, *Client Authentication* and `pg_hba_file_rules`: https://www.postgresql.org/docs/19/auth-pg-hba-conf.html (referenced 2026-12-07).
- PostgreSQL 19, *Row Security Policies*: https://www.postgresql.org/docs/19/ddl-rowsecurity.html (referenced 2026-12-07).
- PostgreSQL 19, *Secure TCP/IP Connections with SSL*: https://www.postgresql.org/docs/19/ssl-tcp.html (referenced 2026-12-07).
- PostgreSQL 19, `CREATE FUNCTION` and `SECURITY DEFINER`: https://www.postgresql.org/docs/19/sql-createfunction.html (referenced 2026-12-07).
- pgaudit documentation: https://www.pgaudit.org/ (referenced 2026-12-07).
- OWASP, *Authorization Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html (referenced 2026-12-07).
- OWASP, *Logging Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html (referenced 2026-12-07).

# Database administration environment (P7)

Pattern: give operators a controlled way to inspect and repair production data without turning everyday browsing into an unaudited, superuser write path.

## Use and non-use

Use when:
- An operator must inspect rows, run a diagnostic query, compare schema or repair a specific record.
- Several people need shared access to more than one engine, and audit or role separation is required.
- A non-production incident task needs a temporary, attributable elevated session.

Do not use as:
- A casual production browsing surface or a general BI tool.
- The migration system; schema rollout belongs to migration tooling.
- A substitute for application-level support workflows or customer-facing data export.
- A way to give one person permanent owner credentials because it is convenient.

## Component responsibilities

| Component | Responsibility |
|---|---|
| Admin client | Renders data, runs queries, imports/exports; must support TLS, credential modes and a read-only flag. |
| Database role | The real security boundary: grants, `CONNECT`, statement timeout, row limits, `search_path`. |
| Identity layer | SSO/MFA for the operator; maps a person to a role and a session. |
| Network path | Bastion, mesh VPN, private link or TLS proxy between the client and the database. |
| Audit | Database logs (`pgaudit`-style or engine-native), client logs, and session attribution. |
| Snapshot service | A verified pre-change backup that can be restored quickly. |
| Secret store | Per-operator and per-service credentials, rotated and never embedded in images. |

The client is convenience; the role and the audit are the control.

## Architecture alternatives

1. **CLI over a private path** (`psql`, `mysql`, `redis-cli`) with a per-operator role and a logged bastion. Smallest surface, most auditable, weakest for exploratory browsing.
2. **Self-hosted web GUI** (DbGate, pgAdmin, Adminer-style) behind SSO and TLS. Shared, convenient, and a high-value target; the container is stateful and should not be horizontally scaled behind a load balancer.
3. **Desktop GUI** (DBeaver, DbGate desktop, pgAdmin desktop) with local encrypted connections over a tunnel. Per-operator install, harder to audit centrally.
4. **Managed provider console** with IAM, session recording and short-lived tokens. Least operational burden, provider coupling and a different audit trail.
5. **Read replica for inspection** plus a break-glass primary path for writes. Keeps heavy queries off the primary, at the cost of replication lag and a second credential set.

Prefer the smallest option that meets the requirement: CLI for a single operator, a shared SSO-protected GUI only when collaboration justifies it.

## Trust boundaries and topology

```
operator --SSO/MFA--> admin client --TLS--> proxy/bastion --TLS--> database
                                            |
                                            +--> audit log and session record
```

Boundaries to name explicitly:
- Browser or desktop to client: the operator's device is untrusted; require MFA and short sessions.
- Client to database: authenticate the client, encrypt the link, and authorize the role.
- Client to storage: saved connections may hold credentials; treat the client's state directory as a secret.
- Database to audit store: the audit copy must leave the database host and be tamper-resistant.

## Data ownership

- The database is authoritative. The client holds only cached results, exports and saved queries.
- Exports are production data copies: define who may export what, to where, for how long, and how deletion is proven.
- Client configuration volumes and Team/Enterprise storage databases are sensitive state and need their own backup and access control.
- Audit records have an owner, retention and integrity requirement distinct from debug logs.

## Credential management

- One database role per operator or per task, least privilege, with a separate application role.
- Prefer short-lived credentials or certificate auth; rotate on schedule and after any suspicion.
- Do not save production passwords in shared clients; prompt at connect time or use a secret manager.
- No default admin account, no `SKIP_ALL_AUTH`-style bypass, no anonymous access.
- Break-glass credentials are sealed, audited and rotated after use; they are not the daily path.
- Never connect as owner or superuser for routine browsing. Read-only needs a read-only grant, not only a UI toggle.

## Failure handling

| Failure | Detection | Response |
|---|---|---|
| Accidental write/delete | Row counts, audit, user report | Stop, restore the pre-change snapshot, reconcile, review the role |
| Leaked export | Data-loss tooling, egress logs | Contain, classify, notify per policy, delete copies |
| Credential theft | Anomalous logins, audit | Revoke, rotate, review session history |
| Client compromise | Malware or unexplained config | Rotate every stored secret, rebuild the client host |
| Locked-out operator | Auth or network failure | Use the documented break-glass path; never widen the role ad hoc |
| Large result set OOM | Client crash, swap | Set statement timeout, row limits, server-side cursors |

## Resource requirements

- Client memory for result sets and the container's temp files; cap them.
- A database connection slot and the memory of the query; a careless `SELECT *` on a large table can hurt the primary.
- Audit and log storage that grows with sessions and query text.
- Snapshot space for the pre-change backup.

## Operational trade-offs

- Convenience and shared visibility versus a broader attack surface and a bigger data-exposure path.
- Rich GUI features (schema compare, import/export, restore) are also the highest-impact write paths.
- Central audit versus local desktop control.
- Read replica isolation versus lag and the risk of acting on stale data.

## Testing

- Attempt a write from the read-only role in a scratch database and confirm refusal at both client and database.
- Attempt a connection without TLS and confirm rejection.
- Attempt anonymous or expired-session access to the admin UI and confirm rejection.
- Import/export into a scratch database and reconcile row counts.
- Restore a backup into a non-production copy and query it.

## Deployment verification

- Record client name, edition and version, database engine version, and the date.
- `curl -I` the admin endpoint: it redirects to TLS or is unreachable from outside; the certificate chain validates.
- Confirm the audit log contains the test session with operator identity, source address and statement.
- Confirm saved-credential storage is encrypted and restricted.
- Confirm no database port is published by the admin container.

## Backup and recovery

- Snapshot before any write, import or schema deploy; verify the snapshot is restorable.
- Back up the client's configuration and storage database encrypted.
- Keep audit records long enough for the project's policy and independent of the client host.
- Prove restore; an untested backup is not a backup.

## Related skills and external recommendations

Related: `dbgate` (a concrete client and its editions), `database-security` (grants, classification, encryption), `database-reliability` (backup and restore mechanics), `database-migrations` and `database-modeling` (when a change becomes a real migration), `postgresql-operations`, `mysql-operations`, `redis-operations`, `authentication-authorization` (SSO and roles), `security-secrets`, `production-architecture-private-access` (admin-plane access), `reliability-rollback`.

External recommendations: none. No verified external Agent Skill covers database administration environments; the catalog's `supabase-postgres` entry applies only on Supabase. Do not install or bundle external skill content.

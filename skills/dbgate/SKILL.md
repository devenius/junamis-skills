---
name: dbgate
description: "Deploy and operate DbGate, the multi-engine SQL/NoSQL database manager, as a desktop app, a self-hosted web app or Docker: choose the right edition, configure connections for MySQL, PostgreSQL, SQL Server, Oracle, SQLite, MongoDB, Redis, Cassandra, ClickHouse, MariaDB, CockroachDB, DuckDB or Firebird, set TLS/SSH, pick a credential and read-only mode, scope Team Premium roles and permissions, and change-control imports, exports, schema compare and backup/restore. Use when standing up a shared DbGate instance, connecting it to a database, securing its web UI, or deciding whether a DbGate feature is Community, Premium or Team. Version- and edition-specific; discover both before advising."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: database
  category: data-persistence
  kind: capability
---

# DbGate

DbGate is a cross-platform database manager for SQL and NoSQL engines that runs as a desktop app or as a self-hosted web app. It is convenient precisely because one client reaches many engines and can be shared by a team; that reach makes it a high-value target and a place where a mistaken write, import or restore can damage production data.

## Purpose and activation

Outcome: a DbGate deployment that connects to the intended engine with the intended transport, keeps credentials and permissions least-privilege, and treats every write path as a change-controlled operation.

Activate when the task involves:

- Choosing between the desktop app, a self-hosted web instance and a Docker/NPM deployment.
- Configuring a connection: engine plugin, TLS, SSH tunnel, credential mode, read-only flag.
- Securing a shared instance: web login, reverse-proxy TLS, permissions, roles.
- Team Premium administration: users, roles, database/table permissions, OAuth/OIDC.
- Import/export, schema compare/deploy, or native backup/restore through the GUI.
- Deciding whether a capability exists in Community, Premium or Team Premium.

## When not to use

- Engine semantics and tuning belong to the engine skills: `postgresql*`, `mysql*`, `redis*`, `sqlite*`, `mongodb*`, `clickhouse` (when ready).
- Schema design and rollout belong to `database-modeling` and `database-migrations`; DbGate is the interface, not the migration system.
- Backup policy, PITR and replication belong to `database-reliability` and `postgresql-operations`.
- Secret storage design beyond DbGate belongs to `security-secrets`.
- A dedicated pgAdmin, DBeaver, Adminer or Prisma Studio skill is deliberately not created; they are compared in [references/editions-and-comparisons.md](references/editions-and-comparisons.md), and `postgresql-operations` links the pgAdmin comparison.

## Project discovery

Establish these before changing anything; do not assume versions or editions:

1. **Edition and build.** Community, Premium or Team Premium. Check the About dialog, the image (`dbgate/dbgate` vs `dbgate/dbgate-premium`), and whether `DBGATE_LICENSE` is set. The edition decides which engines and features exist at all.
2. **Version.** The current release is 7.3.7 (2026-11-30). Confirm the installed version; do not assume it.
3. **Deployment shape.** Desktop, Docker, NPM, AWS or Azure. Is the web UI reachable from a network?
4. **Settings location.** Docker maps `/root/.dbgate`; Team Premium stores configuration in an external storage database (MySQL, PostgreSQL, SQL Server or Oracle). Both are state to back up.
5. **Connections.** For each: engine plugin (`ENGINE_<id>`), server/port/database, driver version, and whether it is read-only.
6. **Transport.** Is TLS terminated in front of DbGate? Is the database reached directly, over SSH, or over TLS?
7. **Identity and authorization.** `LOGIN`/`PASSWORD`, per-login permissions, OAuth/OIDC, LDAP/AD, or `SKIP_ALL_AUTH`. Which database-level grants does the connecting user actually have?
8. **Acceptance criteria.** Who may connect, to what, read-only or write, what data may leave the environment, and how a restore will be proven.

## Deployment shapes at a glance

| Shape | Runs on | Shared by a team | Notes |
|---|---|---|---|
| Desktop | Windows, macOS (Intel + ARM), Linux | No (per operator) | Community is free; Premium adds desktop-only features. |
| Self-hosted web (Docker/NPM) | Docker (`dbgate/dbgate`, `dbgate/dbgate-premium`) or NPM (`dbgate-serve`, `dbgate-serve-premium`) | Community: shared login/permissions; Team Premium: full admin UI | The web server is plain HTTP; put TLS in front. |
| Hosted/host marketplace | AWS, Azure images | Depends | Confirm the edition inside the image. |

The container is stateful. Do not scale it horizontally behind a load balancer; sessions, query state, temp files and open transactions live in the container.

## Connection essentials

- Pick the engine plugin deliberately (`ENGINE_<id>`, e.g. `postgres@dbgate-plugin-postgres`, `redis@dbgate-plugin-redis`). A wrong plugin can connect but misbehave.
- Enter server, port and default database; leave the port empty only for the engine default.
- Configure **SSL** before saving when the server requires it: CA file, optional client cert/key, and "reject unauthorized" for verification. Disabling verification is a temporary debugging step, never a production default.
- Configure the **SSH tunnel** when the database is not directly reachable: password, agent or key file.
- Choose the **credential mode** intentionally: save encrypted, save RAW, ask for password, or ask for login and password.
- Set **read-only** when the user only needs to browse, and additionally create a read-only database user.

## Editions and feature boundaries

Three editions exist, and their boundaries are the most common source of wrong advice:

- **Community** (GPL-3.0) — desktop or self-hosted web, free; core browsing, editing, SQL editor, Redis/MongoDB GUI, and read-only connections. Capped DbGate Cloud storage.
- **Premium** (paid, desktop, single user) — query designer, charts, editable results/views, master/detail, AI tools, model compare and deploy, advanced/batch import-export, data deployer, API connections, extra engines (libSQL, CosmosDB, Redshift, Firestore, DynamoDB; README also lists Cloudflare D1 and legacy MongoDB 4).
- **Team Premium** (paid, desktop + self-hosted web) — everything in Premium plus the web app, administration UI, users/roles/permissions, OAuth/OIDC, and zero-config native backup/restore.

Engine lists and feature checkmarks change between releases. Confirm against the rendered comparison page for the installed version; do not promise a feature from a remembered matrix.

## Team permissions

Team Premium permissions cascade from broad to specific: predefined permission sets, then predefined roles (superadmin, logged user, anonymous), then custom roles, then the individual user. Object scope is separate: basic permissions, database permissions (view, read content, write data, run script, deny) and table/object permissions (read, update only, create-update-delete, run script, deny).

- Database rules apply only when "All databases" is unchecked; table rules apply only when "All tables/views/objects" is unchecked.
- Rule order matters: lower rules override higher ones.
- Table "run script" requires database-level "run script".
- These are DbGate permissions. Pair them with real database grants; they are two layers, not one.

## Import, export, schema compare and restore

These are the write and data-movement paths, and most incidents happen here:

- **Import** (CSV, Excel, JSON, NDJSON, XML and others) inserts or updates rows. Always import into a scratch copy first and reconcile counts.
- **Export** can write arbitrary amounts of production data to disk or archives. Treat the destination as a data-classification decision.
- **Schema compare/synchronize** can generate and run DDL. Review the generated actions one by one; never auto-run against production.
- **Native backup/restore** (Premium/Team for MySQL, MariaDB, PostgreSQL) is equivalent in impact to `pg_restore`/`mysql`. Restoring over a live database is destructive.
- **Table truncate/drop** and editable result grids are immediate writes.

## Production-safety rules

1. Terminate TLS at a proxy or VPN; the web UI itself is HTTP.
2. Use a least-privilege database user per connection; do not connect as an owner or superuser for routine browsing.
3. Prefer "do not save" credentials on shared or production connections; protect the settings volume/storage database as a secret.
4. Keep `SKIP_ALL_AUTH` unset, shell connections and scripting disabled, and anonymous access closed.
5. Require approval, a current verified backup and a written rollback before any write, import, schema deploy or restore.
6. Prove the restore; an untested backup is not a backup.
7. Record the DbGate version, edition and date in every recommendation, because the matrix drifts.

## Workflow

1. **Classify the deployment and edition first.** Write down edition, version, shape and exposure. If any is unknown, stop and discover it; a recommendation for Team Premium is wrong on Community.
2. **Choose the shape deliberately.** Use the decision table in [references/deployment-and-security.md](references/deployment-and-security.md): desktop for one operator, self-hosted web/Docker for shared read access, Team Premium only when central identity and role administration are required.
3. **Configure the connection.** Pick the engine plugin, enter host/port/database, then configure TLS and SSH before saving. Prefer "Do not save" credential modes for shared or production connections.
4. **Harden the web surface.** Put TLS in front, require login, remove anonymous access, keep shell connections and scripting disabled, and never set `SKIP_ALL_AUTH` in production.
5. **Scope permissions.** In Team Premium use roles and database/table permissions; in Community use `LOGIN_PERMISSIONS_<login>` and `PERMISSIONS`. Then enforce the real boundary with database grants.
6. **Change-control write paths.** Import, export-over, schema synchronize, table truncate and restore are production changes. Require approval, a fresh backup, a dry run against a copy, and a written rollback.
7. **Verify and record.** Run the checks in "Verification and completion criteria", record the version, edition and date, and state what was not tested.

## Correctness, security and operations

- **Web TLS.** DbGate's web server serves plain HTTP; terminate TLS at a reverse proxy or expose it only over a trusted VPN. Verify the proxy, not just DbGate. *(Deployment-dependent; re-check your version's docs.)*
- **Authentication.** `SKIP_ALL_AUTH` disables authentication entirely. `BASIC_AUTH` is an alternative to the JWT login form and cannot be combined with OAuth. Set `TOKEN_LIFETIME` for shared instances.
- **Credential modes.** "Save and encrypt" keeps the password recoverable by DbGate; "Save RAW" stores it in clear form; the two "Do not save" modes prompt at connect time. Encryption protects the file, not a compromised host.
- **Read-only is a session flag.** The per-connection read-only switch (`READONLY_<conn>` / "Is read only") restricts that session; it is not a database grant and can be bypassed by another connection. For engines without read-only sessions, SQL cannot be run in this mode. Least privilege must be enforced on the database user.
- **Permissions are DbGate-level.** Team Premium database/table permissions govern what the DbGate UI and API allow; they do not change what the database will accept. A user with a privileged database account can still do damage outside DbGate.
- **Storage is sensitive state.** `/root/.dbgate` and the Team Premium storage database hold connections and possibly credentials. Back them up encrypted and restrict access like any secret store.
- **No HA behind a load balancer.** The DbGate container is stateful (sessions, query state, temp files, open transactions); multiple containers do not share that state.
- **Edition-dependent advice.** Native backup/restore for MySQL, MariaDB and PostgreSQL, schema compare/deploy, charts, query designer, batch import/export and extra engines are Premium/Team features. Check the edition before promising them. *(Matrix drifts; verify at dbgate.io/compare.)*

## Failure modes and recovery

- **Web UI exposed without TLS.** Stop, put it behind a TLS proxy or VPN, and rotate any credentials entered over the plaintext path.
- **`SKIP_ALL_AUTH` or anonymous access in production.** Remove it, require login, and review who connected.
- **Trusting read-only or DbGate permissions as the security boundary.** Re-check database grants; revoke excess privileges.
- **RAW password storage or a leaked `.dbgate` volume.** Rotate every stored credential and re-encrypt or delete the store.
- **Import or schema synchronize against the wrong database.** Stop, restore from the pre-change backup, and verify row counts and object definitions.
- **A restore was never tested.** Treat the backup as unverified until restored into a non-production copy.
- **A Premium feature is missing.** Confirm the edition and license; do not work around a licensing boundary.
- **Disabled certificate checks** (`reject unauthorized` off, `trustServerCertificate` on). Re-enable and fix the CA chain.

Report blocked work explicitly: which version/edition could not be confirmed, which check was not run, and what evidence is missing.

## Verification and completion criteria

- Confirm version and edition from the running instance (About dialog or image tag), and record them.
- Test web exposure: `curl -I http://<host>` should redirect or be unreachable, and `curl -I https://<host>` should show the proxy certificate. Test from outside the network.
- Test authentication: an anonymous request is rejected, a wrong password fails, and a low-privilege login sees only its allowed connections.
- Test read-only: in a scratch database, attempt `CREATE TABLE`/`INSERT` and confirm the expected refusal. Confirm the database user also refuses it.
- Test an import/export into a scratch database and reconcile row counts.
- Restore a backup into a non-production copy and query it.
- Completion test: every claimed protection has been exercised, and the report distinguishes verified facts from assumptions.

## Related first-party skills

- `database-security` — grants, least privilege, data classification and encryption that back DbGate's UI permissions.
- `database-reliability` — backup/restore policy, retention and recovery objectives for the databases and for DbGate's own storage.
- `database-migrations` and `database-modeling` — when schema compare output becomes a real migration.
- `postgresql-operations` (and `mysql`, `redis`, `sqlite` when relevant) — the engine behind a connection.
- `security-secrets` and `authentication-authorization` — credential storage and OAuth/OIDC/role design.
- `devops-deployment` and `reliability-rollback` — deploying the container and rolling back a bad change.
- `object-storage-providers` — where exported dumps and archives are stored.

## External recommendations

None. No verified external Agent Skill covers DbGate or database administration; the catalog's `supabase-postgres` entry applies only when Supabase is the platform, not here. Never install or bundle external skill content.

## Sources

Primary sources checked 2026-12-09: DbGate documentation (https://docs.dbgate.io/dbgate/), connection and environment-variable pages, the GitHub release v7.3.7 (2026-11-30), the README (GPL-3.0), and https://www.dbgate.io/compare/. Full table with URLs in [references/sources.md](references/sources.md).

## Reference map

- [references/deployment-and-security.md](references/deployment-and-security.md) — desktop vs web vs Docker decision table, TLS proxy, hardening, storage and permissions.
- [references/connections-and-engines.md](references/connections-and-engines.md) — engine matrix, connection fields, TLS/SSH, credential modes, read-only.
- [references/editions-and-comparisons.md](references/editions-and-comparisons.md) — Community/Premium/Team boundaries and comparison with pgAdmin, DBeaver, Adminer and Prisma Studio.
- [references/sources.md](references/sources.md) — dated source table with versions and URLs.

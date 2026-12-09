# Authentication, TLS and the admin console

## When to load this reference

Load when configuring who may connect to PgBouncer, how passwords are verified, how traffic is encrypted, or how the admin console is exposed. It expands the auth and TLS sections of the main skill.

## Authentication model

PgBouncer authenticates clients itself; it does not simply pass the client's credentials through. `auth_type` selects the method.

| `auth_type` | Behaviour | Notes |
|---|---|---|
| `md5` (default) | MD5 password check from `auth_file` | If the user's stored secret is SCRAM, SCRAM is used automatically |
| `scram-sha-256` | SCRAM check | `auth_file` must contain SCRAM secrets or plaintext passwords |
| `cert` | TLS client certificate; username from the certificate Common Name | Requires client TLS with a CA |
| `hba` | Rules from `auth_hba_file` | Allows different methods per access path |
| `ldap` / `pam` | External directory or PAM | PAM is incompatible with `auth_user` |
| `trust` | No password check, but the user must exist in `auth_file` | Only for trusted local sockets |
| `any` | Ignores the username | Dangerous: any user can log in as admin on the console |
| `plain` | Cleartext password | Deprecated; do not use over an untrusted network |

### `auth_file` versus `auth_query`

- `auth_file` is a list of users and secrets. It must be kept in sync when roles or passwords change, and it is a secret itself.
- `auth_user` plus `auth_query` fetches a password from PostgreSQL at login. The default query reads `pg_authid`, which requires elevated rights; prefer a `SECURITY DEFINER` function owned by a privileged role and grant only execute to the auth user. The query must return the user name and the encrypted password, and must be installed in every target database if it calls a function.
- `auth_hba_file` mirrors PostgreSQL's HBA idea for path-based rules, for example peer auth on a Unix socket and TLS-only on TCP.

### SCRAM

Prefer `scram-sha-256` end to end: PostgreSQL stores SCRAM verifiers, and PgBouncer verifies clients with them. `scram_iterations` (default 4096) controls how expensive stored-password verification is; raising it strengthens brute-force resistance and slows logins. Regenerate `auth_file` secrets after any change to password encryption on the server, and test after a PostgreSQL major upgrade.

## TLS

PgBouncer has independent client-facing and server-facing TLS.

Client side:
- `client_tls_sslmode`: `disable` (default), `allow`, `prefer`, `require`, `verify-ca`, `verify-full`.
- `client_tls_key_file`, `client_tls_cert_file`, `client_tls_ca_file`.
- `client_tls_protocols` defaults to `secure` (TLS 1.2 and 1.3).

Server side:
- `server_tls_sslmode`: `disable`, `allow`, `prefer` (default), `require`, `verify-ca`, `verify-full`.
- `server_tls_ca_file` and optional client key/cert for server certificate validation and mutual TLS.
- `server_tls_protocols` defaults to `secure`.

`prefer` on either side does not validate certificates. For a backend or client across a network, use `require` at minimum and `verify-full` when identity matters. Changing any TLS setting triggers a reconnect for security reasons; after a `RELOAD`, run `RECONNECT` if every connection must adopt the new certificate immediately.

## Admin console

The console is reached by connecting to the reserved database name `pgbouncer`.

- `admin_users` may run all console commands; `stats_users` may run `SHOW` only.
- With `auth_type = any`, any username is treated as admin. Never combine that with an exposed console.
- Useful commands: `SHOW VERSION`, `SHOW CONFIG`, `SHOW DATABASES`, `SHOW POOLS`, `SHOW CLIENTS`, `SHOW SERVERS`, `SHOW STATS`, `RELOAD`, `RECONNECT`, `PAUSE`, `RESUME`, `KILL <db>`.
- `PAUSE` is the correct way to prepare for a PostgreSQL restart or a deliberate failover; it lets active work finish before you change the backend.

Treat console access as a privileged path. Restrict it to a private interface or Unix socket, use a dedicated admin role, and never publish the port.

## Per-database and per-user configuration

`[databases]` entries can override `host`, `port`, `dbname`, `user`, `password`, `auth_user`, `auth_query`, `auth_dbname`, `pool_size`, `min_pool_size`, `reserve_pool_size`, `pool_mode`, `max_db_connections`, `max_db_client_connections`, `query_wait_timeout`, `server_lifetime` and `connect_query`.

`[users]` entries support a smaller set: `pool_size`, `reserve_pool_size`, `pool_mode`, `max_user_connections`, `query_timeout` and similar. If a user appears in `[users]` but not in `auth_file` and no `auth_query` is configured, clients are rejected without leaking whether the user exists.

A forced `user=` in a database entry means one pool for that database regardless of client user. Without it, there is one pool per user/database pair, which multiplies the connection count.

## Hardening checklist

- [ ] `auth_type` is SCRAM, certificate or HBA, not `trust`/`any`/`plain` on a network.
- [ ] `admin_users` is short and the console is not publicly reachable.
- [ ] Client TLS is `require` or better on untrusted networks.
- [ ] Server TLS validates the backend certificate when it is remote.
- [ ] `auth_file` is protected and rotated with role changes.
- [ ] The PgBouncer version has fixes for known authentication and DoS CVEs.

## Sources

See [sources](sources.md).

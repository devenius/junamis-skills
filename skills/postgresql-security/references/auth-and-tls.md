# Client authentication, TLS and connection limits

## When to load this reference

Load when editing `pg_hba.conf`, choosing SCRAM, certificate, peer or IAM authentication, requiring TLS, verifying that a client actually used it, or setting per-role and per-database connection limits. Managed platforms may expose these controls through a console or parameter group instead of a file; discover before advising.

## How pg_hba is evaluated

`pg_hba.conf` is an ordered list. The first line whose connection type, database, user and address match is used; later lines are ignored. A broad rule above a specific rule defeats the specific rule.

Fields: connection type (`local`, `host`, `hostssl`, `hostnossl`), database, user, address, authentication method, options. `all` matches every database or user. `host` matches both TLS and non-TLS; `hostssl` requires TLS; `hostnossl` requires no TLS. `local` is a Unix-domain socket.

```conf
# TYPE      DATABASE     USER          ADDRESS          METHOD
local       all          postgres                       peer
local       all          all                            peer

hostssl     appdb        app           10.20.0.0/16     scram-sha-256
hostssl     appdb        analyst       10.20.0.0/16     scram-sha-256
hostssl     replication  replicator    10.20.0.0/16     scram-sha-256 clientcert=verify-full

hostssl     all          all           0.0.0.0/0        reject
hostssl     all          all           ::/0             reject
hostnossl   all          all           0.0.0.0/0        reject
hostnossl   all          all           ::/0             reject
```

Specific rules first; explicit rejects at the end make the intent auditable.

## Authentication methods

| Method | Use | Notes |
|---|---|---|
| `scram-sha-256` | Normal password authentication over TLS | Challenge-response; requires a SCRAM verifier and client support. Prefer it over `md5`. |
| `cert` | Certificate-only client authentication | Requires TLS and a client certificate; map the certificate identity to the role. |
| `peer` | Local Unix-socket authentication | Uses the operating-system user; not suitable for remote clients. |
| `ident` | Network identity via an ident server | Rare and fragile; avoid unless the environment requires it. |
| `md5` | Legacy password authentication | Deprecated; upgrade verifiers and rules to SCRAM. |
| `password` | Cleartext password | Never without TLS; avoid. |
| `trust` | No authentication | Only for an isolated local development socket. |
| `reject` | Explicit denial | Use to close broad ranges and document intent. |
| `ldap`, `radius`, `pam`, `gss`, `sspi` | External identity | Configure the server options and test failure behavior. |

With `cert`, set `clientcert=verify-full` so the certificate's Common Name is checked against the database user; `verify-ca` validates only the chain. `clientcert` can also be combined with `scram-sha-256` to require both a certificate and a password.

```sql
-- Password verifiers, not plaintext
SET password_encryption = 'scram-sha-256';
ALTER ROLE app PASSWORD '<secret>';
```

A role whose verifier is still MD5 cannot authenticate with `scram-sha-256`; rotate the password under the new setting and update the client.

## TLS on the server

```conf
ssl = on
ssl_cert_file = '/etc/postgresql/server.crt'
ssl_key_file  = '/etc/postgresql/server.key'
ssl_ca_file   = '/etc/postgresql/ca.crt'
ssl_crl_file  = '/etc/postgresql/ca.crl'
ssl_min_protocol_version = 'TLSv1.2'
ssl_max_protocol_version = 'TLSv1.3'
ssl_prefer_server_ciphers = on
```

The key must be readable only by the PostgreSQL operating-system user. The certificate file should contain the server certificate and its intermediates in the correct order. `ssl_ca_file` is required to validate client certificates. `ssl_ciphers` constrains TLS 1.2 and earlier. Restrict protocols to what clients actually support.

`ssl = on` enables TLS but does not require it. Requiring it is a `pg_hba` decision (`hostssl` plus rejects).

## Client verification

| `sslmode` | Encrypted | Verifies server certificate | Use |
|---|---|---|---|
| `disable` | No | No | Never for remote production access. |
| `allow` | If server asks | No | Legacy; avoid. |
| `prefer` | If available | No | Default in some clients; not authentication. |
| `require` | Yes | No | Encrypts, but a man-in-the-middle can present any certificate. |
| `verify-ca` | Yes | Chain only | Internal networks with a pinned CA, no hostname check. |
| `verify-full` | Yes | Chain and hostname | Production default. |

```bash
psql "host=db.internal port=5432 dbname=appdb user=app \
      sslmode=verify-full sslrootcert=/etc/pg/ca.crt \
      sslcert=/etc/pg/client.crt sslkey=/etc/pg/client.key"
```

Add `channel_binding=require` where the client library supports it (libpq 13+) to bind SCRAM authentication to the TLS channel and resist downgrade. Do not disable verification to make a connection work; fix the CA, hostname or certificate instead.

## Connection limits

```sql
ALTER ROLE app CONNECTION LIMIT 50;
ALTER DATABASE appdb CONNECTION LIMIT 200;

SHOW max_connections;
SHOW superuser_reserved_connections;
```

- `CONNECTION LIMIT` is per role; `-1` means no limit. The per-database limit is separate. Both can apply.
- `max_connections` is a server-wide limit and requires a restart to change. `superuser_reserved_connections` keeps slots for superusers; do not count them as application capacity.
- When a limit is reached, the client sees `FATAL: too many connections for role ...` or `FATAL: too many connections for database ...`. Confirm the exact message on the deployed version.
- Size pools as `pool_size × application_instances + admin/migration headroom ≤ max_connections − reserved`. Failover must fit the surviving nodes, not just steady state.
- Set `idle_in_transaction_session_timeout`, `statement_timeout` and `lock_timeout` per role to bound abusive sessions. These are not a substitute for a correct pool size.

## Verification

```sql
SHOW ssl;
SHOW ssl_min_protocol_version;

SELECT line_number, type, database, user_name, address, auth_method, error
FROM pg_hba_file_rules
ORDER BY line_number;

SELECT a.pid, a.usename, a.application_name, a.client_addr,
       s.ssl, s.version, s.cipher, s.bits, s.client_dn
FROM pg_stat_ssl s
JOIN pg_stat_activity a USING (pid);
```

`pg_hba_file_rules.error` is non-null when a line failed to parse; that line is ignored. Reload after editing:

```sql
SELECT pg_reload_conf();
```

Then reconnect and prove the behavior: a `sslmode=disable` connection must be rejected, a `verify-full` connection must succeed, and a non-matching role or address must be denied. Some TLS settings require a restart rather than a reload; check the target version's documentation.

## Managed platforms

- Amazon RDS/Aurora: `rds.force_ssl` in a parameter group, security groups, IAM database authentication and certificate bundles; `pg_hba` is not directly editable.
- Cloud SQL: `cloudsql.ssl_mode` (`ENCRYPTED_ONLY` or `TRUSTED_CLIENT_CERTIFICATE_REQUIRED`), authorized networks, IAM authentication and a server CA.
- Azure Database for PostgreSQL: `require_secure_transport`, firewall rules, Microsoft Entra authentication and certificate trust.
- Supabase and other managed providers: TLS is normally terminated at the pooler or proxy; verify end-to-end encryption, the certificate chain and whether the database sees the client identity.

Record which control the provider owns and which the application must still enforce.

## Sources

- PostgreSQL 19, *Client Authentication* and `pg_hba.conf`: https://www.postgresql.org/docs/19/auth-pg-hba-conf.html (referenced 2026-12-07).
- PostgreSQL 19, *Secure TCP/IP Connections with SSL*: https://www.postgresql.org/docs/19/ssl-tcp.html (referenced 2026-12-07).
- PostgreSQL 19, `pg_stat_ssl`: https://www.postgresql.org/docs/19/monitoring-stats.html (referenced 2026-12-07).
- PostgreSQL 19, *Connection Settings* (`max_connections`, `superuser_reserved_connections`): https://www.postgresql.org/docs/19/runtime-config-connection.html (referenced 2026-12-07).
- PostgreSQL 19, `CREATE ROLE` connection limit: https://www.postgresql.org/docs/19/sql-createrole.html (referenced 2026-12-07).
- RFC 8446, TLS 1.3: https://www.rfc-editor.org/rfc/rfc8446 (referenced 2026-12-07).
- Amazon RDS for PostgreSQL SSL/TLS: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/PostgreSQL.Concepts.General.SSL.html (referenced 2026-12-07; platform-conditional).
- Google Cloud SQL for PostgreSQL SSL/TLS: https://cloud.google.com/sql/docs/postgres/configure-ssl-instance (referenced 2026-12-07; platform-conditional).
- Microsoft Azure Database for PostgreSQL security: https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-security (referenced 2026-12-07; platform-conditional).
- OWASP, *Transport Layer Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html (referenced 2026-12-07).

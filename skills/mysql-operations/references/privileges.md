# Privileges, accounts and TLS

## When to load this reference

Load when auditing accounts, replacing a `root` application login, designing roles or dynamic privileges, choosing an authentication plugin, or requiring TLS.

## Inventory

```sql
SELECT user, host, plugin, account_locked, password_expired, password_last_changed
FROM mysql.user ORDER BY user, host;
SELECT * FROM mysql.global_grants;          -- MySQL 8.0+ dynamic privileges
SHOW GRANTS FOR 'app'@'%';
SHOW GRANTS FOR CURRENT_USER();
```

- `mysql.user` is the account table; `mysql.global_grants` holds dynamic privileges on 8.0+.
- Always scope by both user and host. `'app'@'%'` is broader than `'app'@'10.0.%'`.
- Remove anonymous accounts and test accounts.
- Verify no account has an empty password and that defaults were changed.

## Least privilege

- The application account is not `root`, has no `SUPER`, and has no `FILE` unless it imports/exports files.
- Grant only the DML/DDL the application needs, on the schemas it uses.
- Separate roles: application read/write, migration (DDL), reporting (read-only), replication, admin.
- Revoke `ALL` grants that were added for convenience.
- Set `ALTER USER ... PASSWORD EXPIRE` policy and account locking for humans.

```sql
CREATE ROLE app_rw, app_ro, migrator;
GRANT SELECT, INSERT, UPDATE, DELETE ON appdb.* TO app_rw;
GRANT SELECT ON appdb.* TO app_ro;
GRANT app_rw TO 'app'@'10.0.%';
ALTER USER 'app'@'10.0.%' DEFAULT ROLE app_rw;
```

## Dynamic privileges (MySQL 8.0+)

`SUPER` is a broad legacy privilege. Prefer specific dynamic privileges such as `SYSTEM_VARIABLES_ADMIN`, `REPLICATION_SLAVE_ADMIN` (newer name `REPLICATION_REPLICA_ADMIN` in some releases), `BACKUP_ADMIN`, `CLONE_ADMIN`, `PROCESS` and `SESSION_VARIABLES_ADMIN`. Check what the target version names and exposes; managed platforms may control them.

## Authentication plugins

```sql
SELECT user, host, plugin FROM mysql.user;
ALTER USER 'app'@'%' IDENTIFIED WITH caching_sha2_password BY '...';
```

- `caching_sha2_password` is the modern default and requires a driver that supports it (or TLS/RSA key exchange).
- `mysql_native_password` is deprecated and disabled by default in newer releases. Do not plan new accounts on it.
- Driver compatibility matters: an old client may fail against a modern plugin even though the server is fine.

## TLS

```sql
SHOW VARIABLES LIKE '%ssl%';
SHOW STATUS LIKE 'Ssl%';
SELECT user, host, ssl_type FROM mysql.user;
ALTER USER 'app'@'%' REQUIRE SSL;
-- or stronger:
ALTER USER 'app'@'%' REQUIRE X509;
SET GLOBAL require_secure_transport = ON;   -- if appropriate
```

- `REQUIRE SSL` forces an encrypted connection; `REQUIRE X509` additionally requires a client certificate.
- `require_secure_transport=ON` rejects non-TLS connections globally; verify every client (including monitoring and replication) can use TLS first.
- Managed services often terminate TLS at the endpoint; check the provider's CA instructions.
- TLS protects in transit, not at rest. Encryption at rest is a separate keyring/tablespace/provider control.

## Encryption at rest

- Keyring plugin plus tablespace encryption, or provider-managed volume encryption.
- Encrypted backups are separate from encrypted data files.
- Key management and rotation are part of the design; a lost key is data loss.

## Audit checklist

- [ ] No application account with `root`, `SUPER` or global `ALL`.
- [ ] Every account has a strong password or certificate auth and a modern plugin.
- [ ] Remote accounts require TLS where supported.
- [ ] Roles separate app, migration, reporting and replication.
- [ ] `FILE`, `PROCESS`, replication and admin privileges are limited to accounts that need them.
- [ ] `mysql.user` and `mysql.global_grants` reviewed; anonymous and test accounts removed.
- [ ] Grant changes recorded with `SHOW GRANTS` before and after.
- [ ] Defaults on a managed platform documented (what you cannot change).

## Failure modes

- Removing `SUPER` from an account that silently needed a dynamic privilege breaks a job. Test in staging.
- Changing the default auth plugin breaks old drivers.
- Revoking a grant needed by a foreign key or trigger causes runtime errors.
- Enabling `require_secure_transport` before updating all clients locks them out.

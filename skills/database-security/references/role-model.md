# Role model and privileges

## When to load this reference

Load when designing the role taxonomy, separating object ownership from runtime access, auditing existing grants, writing default privileges, or removing `PUBLIC` access. It assumes the application authorization policy already exists; this reference implements database enforcement.

## Role taxonomy

| Actor | Attributes | Owns | Must never |
|---|---|---|---|
| Object owner | `NOLOGIN`, no superuser | Schema, tables, sequences | Accept application connections |
| Migration role | Login, member of owner, bounded pool | Nothing directly; creates as owner | Serve runtime traffic |
| Runtime role | Login, member of read/write groups, limits | Nothing | Change schema, read audit, bypass isolation |
| Read-only role | Login, read group, statement timeout | Nothing | Write or export unrestricted sensitive data |
| Worker role | Login, narrower than runtime | Nothing | Inherit unused write grants |
| Operations role | Login, monitoring and named maintenance grants | Nothing | Read application rows |
| Replication role | Login with replication rights, TLS or certificate | Nothing | General SQL access |
| Break-glass | Login, time-bound, alerted | Temporary elevation | Remain enabled after use |

Use `NOLOGIN` group roles to carry privileges and a small number of login identities. One credential per consumer and environment; no shared human superuser.

## Ownership

Keep the runtime identity away from ownership. A common arrangement:

```sql
CREATE ROLE app_owner NOLOGIN;
CREATE ROLE app_rw NOLOGIN;
CREATE ROLE app_ro NOLOGIN;

CREATE ROLE app LOGIN PASSWORD '<from-secret-manager>' IN ROLE app_rw CONNECTION LIMIT 50;
CREATE ROLE migrator LOGIN PASSWORD '<from-secret-manager>' IN ROLE app_owner CONNECTION LIMIT 5;

ALTER SCHEMA app OWNER TO app_owner;
ALTER TABLE app.invoice OWNER TO app_owner;
ALTER ROLE app SET search_path = app, pg_catalog;
ALTER ROLE app SET statement_timeout = '30s';
ALTER ROLE app SET lock_timeout = '5s';
```

`IN ROLE` grants membership; with the default `INHERIT` the member uses group privileges automatically. Choose `NOINHERIT` deliberately only when privilege activation must be explicit through `SET ROLE`.

Ownership transfer has a wide blast radius:

```sql
-- Current database only. List objects and take a verified backup first.
REASSIGN OWNED BY old_owner TO app_owner;
-- Removes remaining objects owned by old_owner in this database.
DROP OWNED BY old_owner;
```

`DROP OWNED` can drop tables, not only grants. Both commands are per database. Require approval and state the objects affected.

## Grant matrix

| Object | Privileges | Notes |
|---|---|---|
| Database | `CONNECT`, `TEMP`, `CREATE` | Grant `CONNECT`; avoid `CREATE` for runtime. |
| Schema | `USAGE`, `CREATE` | `USAGE` resolves names; `CREATE` for the owner/migrator only. |
| Table | `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER` | `GRANT ALL` includes destructive and locking rights. |
| Column | `SELECT`, `INSERT`, `UPDATE`, `REFERENCES` | Field-level restriction; row policies still apply. |
| Sequence | `USAGE`, `SELECT`, `UPDATE` | Serial defaults need sequence access; identity columns differ. |
| Function | `EXECUTE` | Often granted to `PUBLIC` by default; revoke and grant explicitly. |
| Type/domain | `USAGE` | Needed in queries and signatures. |
| Large object | `SELECT`, `UPDATE` | Rare; review separately. |

Grant to groups, then membership to logins:

```sql
GRANT CONNECT ON DATABASE appdb TO app_rw, app_ro;
GRANT USAGE ON SCHEMA app TO app_rw, app_ro;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA app TO app_rw;
GRANT SELECT ON ALL TABLES IN SCHEMA app TO app_ro;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA app TO app_rw;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON DATABASE appdb FROM PUBLIC;
```

## Future objects and defaults

Grants on existing objects do not cover objects created later. For each creating role:

```sql
ALTER DEFAULT PRIVILEGES FOR ROLE app_owner IN SCHEMA app
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_rw;
ALTER DEFAULT PRIVILEGES FOR ROLE app_owner IN SCHEMA app
  GRANT SELECT ON TABLES TO app_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE app_owner IN SCHEMA app
  GRANT USAGE, SELECT ON SEQUENCES TO app_rw;
```

Default privileges apply to objects created by that role afterwards; they do not rewrite history. Audit them alongside explicit grants, and re-check after changing migration ownership.

## `search_path` and definer functions

- Pin `search_path` per role and per definer function; include `pg_catalog` explicitly if the engine does not search it first.
- Remove `CREATE` from schemas reachable by untrusted roles.
- Schema-qualify tables, functions and operators in security-relevant code.
- For `SECURITY DEFINER`, set a fixed `search_path` in the function definition, give the owner only the needed privileges, and revoke `EXECUTE` from `PUBLIC`.

## Audit queries

```sql
-- Table and schema ACLs (empty ACL means defaults still apply)
SELECT n.nspname, c.relname, c.relacl, pg_get_userbyid(c.relowner) AS owner
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'app' ORDER BY 1, 2;

-- Explicit role membership
SELECT r.rolname AS member, g.rolname AS granted, m.admin_option, m.inherit_option
FROM pg_auth_members m
JOIN pg_roles r ON r.oid = m.member
JOIN pg_roles g ON g.oid = m.roleid
ORDER BY 1, 2;
```

Repeat the equivalent checks in `information_schema` or engine catalogs for portability. An empty ACL is not proof of least privilege; it usually means the default still grants something.

## Sources

- PostgreSQL 19, *Database Roles* and *Privileges*: https://www.postgresql.org/docs/19/user-manag.html (accessed 2026-12-08).
- PostgreSQL 19, `GRANT`, `REVOKE` and `ALTER DEFAULT PRIVILEGES`: https://www.postgresql.org/docs/19/sql-grant.html (accessed 2026-12-08).
- MySQL 8.4 Reference Manual, *Access Control and Account Management*: https://dev.mysql.com/doc/refman/8.4/en/access-control.html (accessed 2026-12-08).
- MongoDB documentation, *Role-Based Access Control*: https://www.mongodb.com/docs/manual/core/authorization/ (accessed 2026-12-08).
- OWASP, *Database Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (accessed 2026-12-08).

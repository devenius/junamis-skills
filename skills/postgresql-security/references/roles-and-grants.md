# Roles, ownership and privileges

## When to load this reference

Load when designing the role matrix, separating object ownership from runtime access, auditing existing grants, writing `ALTER DEFAULT PRIVILEGES`, or removing `PUBLIC` access. This reference assumes the application authorization policy already exists; it implements database enforcement.

## Role taxonomy

| Role | Attributes | Purpose | Must not |
|---|---|---|---|
| `app_owner` | `NOLOGIN`, no superuser | Owns the application schema and objects | Log in or serve traffic. |
| `app_rw` | `NOLOGIN` | Group role carrying read/write grants | Own objects or bypass RLS. |
| `app_ro` | `NOLOGIN` | Group role carrying read-only grants | Write or see other tenants. |
| `app` | `LOGIN`, member of `app_rw`, connection limit | Application runtime | Own objects, read `audit_log`, change schema. |
| `migrator` | `LOGIN`, membership in `app_owner`, connection limit | Apply reviewed migrations | Serve application queries. |
| `analyst` | `LOGIN`, member of `app_ro`, statement timeout | Read-only analysis | Export unrestricted PII or write. |
| `ops` | `LOGIN`, `pg_monitor`, explicit maintenance grants | Monitoring and maintenance | Read application rows or alter schema. |
| `replicator` | `LOGIN REPLICATION` | Physical/logical replication | General SQL access. |

Use `NOLOGIN` group roles for privileges and a small number of `LOGIN` identities. Do not create a shared human superuser; if the platform requires one, vault it, rotate it and record every use.

```sql
CREATE ROLE app_owner NOLOGIN;
CREATE ROLE app_rw NOLOGIN;
CREATE ROLE app_ro NOLOGIN;

CREATE ROLE app LOGIN PASSWORD '<secret>' IN ROLE app_rw CONNECTION LIMIT 50;
CREATE ROLE migrator LOGIN PASSWORD '<secret>' IN ROLE app_owner CONNECTION LIMIT 5;
CREATE ROLE analyst LOGIN PASSWORD '<secret>' IN ROLE app_ro CONNECTION LIMIT 10;

ALTER ROLE app SET search_path = app, pg_catalog;
ALTER ROLE app SET statement_timeout = '30s';
ALTER ROLE app SET lock_timeout = '5s';
ALTER ROLE app SET idle_in_transaction_session_timeout = '60s';
```

`IN ROLE` grants membership and, with the default `INHERIT`, the member automatically uses the group's privileges. Use `NOINHERIT` only when privilege activation must be explicit with `SET ROLE`.

## Ownership

```sql
CREATE SCHEMA app AUTHORIZATION app_owner;
ALTER SCHEMA app OWNER TO app_owner;
ALTER TABLE app.invoice OWNER TO app_owner;
ALTER SEQUENCE app.invoice_id_seq OWNER TO app_owner;
```

The runtime role owns nothing. The migration role is a member of the owner and creates objects as the owner, for example `SET ROLE app_owner;` inside the migration session, so default privileges and ownership stay consistent.

Ownership migration has a wide blast radius:

```sql
-- Current database only; repeat deliberately in each database.
REASSIGN OWNED BY old_owner TO app_owner;
-- Drops objects owned by old_owner and revokes its privileges in this database.
DROP OWNED BY old_owner;
```

`REASSIGN OWNED` and `DROP OWNED` do not affect other databases. Before either, list the objects, take a backup, confirm shared objects, and get approval. `DROP OWNED` can remove tables, not just grants.

## Privilege matrix

| Object | Privileges | Notes |
|---|---|---|
| Database | `CONNECT`, `TEMP`, `CREATE` | Grant `CONNECT`; avoid `CREATE` for runtime. |
| Schema | `USAGE`, `CREATE` | `USAGE` is required to resolve names; `CREATE` only for the owner/migrator. |
| Table | `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER` | `GRANT ALL` includes destructive and locking rights; grant explicitly. |
| Column | `SELECT`, `INSERT`, `UPDATE`, `REFERENCES` | Use for field-level restriction; RLS still governs rows. |
| Sequence | `USAGE`, `SELECT`, `UPDATE` | `serial`/`bigserial` defaults need sequence access; identity columns manage their sequence internally. |
| Function/procedure | `EXECUTE` | Granted to `PUBLIC` by default; revoke and grant explicitly. |
| Type/domain | `USAGE` | Needed to use the type in queries and function signatures. |
| Foreign server | `USAGE` | Needed for foreign tables; pair with user mapping. |
| Large object | `SELECT`, `UPDATE` | Rarely needed; review separately. |

Grant to group roles, then grant membership to login roles:

```sql
GRANT CONNECT ON DATABASE appdb TO app_rw, app_ro;
GRANT USAGE ON SCHEMA app TO app_rw, app_ro;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA app TO app_rw;
GRANT SELECT ON ALL TABLES IN SCHEMA app TO app_ro;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA app TO app_rw;

GRANT EXECUTE ON FUNCTION app.create_invoice(uuid, numeric) TO app_rw;
```

`GRANT ... ON ALL TABLES IN SCHEMA` affects only existing objects. Future objects need default privileges. It also grants every table in that schema, so keep `audit_log` and other sensitive tables in a separate schema that the runtime group cannot `USAGE`.

## Default privileges

```sql
ALTER DEFAULT PRIVILEGES FOR ROLE app_owner IN SCHEMA app
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_rw;
ALTER DEFAULT PRIVILEGES FOR ROLE app_owner IN SCHEMA app
  GRANT SELECT ON TABLES TO app_ro;
ALTER DEFAULT PRIVILEGES FOR ROLE app_owner IN SCHEMA app
  GRANT USAGE, SELECT ON SEQUENCES TO app_rw;
ALTER DEFAULT PRIVILEGES FOR ROLE app_owner IN SCHEMA app
  GRANT EXECUTE ON FUNCTIONS TO app_rw;
```

`FOR ROLE` is the role that will create the object, not the role receiving the grant. If migrations create objects as `migrator`, add equivalent entries `FOR ROLE migrator` or make migrations `SET ROLE app_owner`. Default privileges never retroactively fix existing objects.

## Removing PUBLIC access

```sql
REVOKE ALL ON DATABASE appdb FROM PUBLIC;
GRANT CONNECT ON DATABASE appdb TO app_rw, app_ro;

REVOKE ALL ON SCHEMA public FROM PUBLIC;
-- PostgreSQL 15+ already revokes CREATE on public from PUBLIC and
-- makes pg_database_owner the owner; older clusters need the explicit revoke.
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;
```

Review before revoking `USAGE` on `public`: extensions and unqualified objects may live there. Prefer a dedicated extension schema, grant `USAGE` only where needed, and schema-qualify calls. `PUBLIC` also has default `TEMP` and `CONNECT` on databases; revoke and grant deliberately.

## search_path

```sql
ALTER ROLE app SET search_path = pg_catalog, app, pg_temp;
-- Alternative when the application schema is fully trusted:
-- ALTER ROLE app SET search_path = app, pg_catalog, pg_temp;
```

`pg_catalog` is always searched; if omitted, it is searched before user schemas. If listed, it is searched in the listed position. Put `pg_catalog` first, the trusted application schema next and `pg_temp` last; never put a schema the login role can create before trusted objects, because a user-created function or operator can shadow a trusted one. For sensitive functions, schema-qualify every object and use a function-level `SET search_path`. Check effective settings with `SHOW search_path;` and `SELECT * FROM pg_db_role_setting;`.

## Verification

```sql
SELECT rolname, rolsuper, rolbypassrls, rolcanlogin, rolconnlimit, rolvaliduntil
FROM pg_roles ORDER BY rolsuper DESC, rolname;

SELECT m.member::regrole AS member, m.roleid::regrole AS granted_role,
       m.admin_option
FROM pg_auth_members m;

SELECT has_table_privilege('app_rw', 'app.invoice', 'SELECT') AS can_select,
       has_table_privilege('app_rw', 'app.invoice', 'DELETE') AS can_delete,
       has_schema_privilege('app_rw', 'app', 'CREATE') AS can_create;

SELECT relname, relacl FROM pg_class
WHERE relnamespace = 'app'::regnamespace AND relkind IN ('r', 'S');

SELECT * FROM pg_default_acl;
```

Run the denied tests as the real login role in a separate connection. A superuser session that uses `SET ROLE` does not reproduce every RLS and ownership path.

## Sources

- PostgreSQL 19, *Database Roles* and role attributes: https://www.postgresql.org/docs/19/user-manag.html (referenced 2026-12-07).
- PostgreSQL 19, `GRANT` and `REVOKE`: https://www.postgresql.org/docs/19/sql-grant.html (referenced 2026-12-07).
- PostgreSQL 19, `ALTER DEFAULT PRIVILEGES`: https://www.postgresql.org/docs/19/sql-alterdefaultprivileges.html (referenced 2026-12-07).
- PostgreSQL 19, *Privileges* and `REASSIGN OWNED`/`DROP OWNED`: https://www.postgresql.org/docs/19/ddl-priv.html (referenced 2026-12-07).
- PostgreSQL 19, *Predefined Roles*: https://www.postgresql.org/docs/19/predefined-roles.html (referenced 2026-12-07).
- OWASP, *Authorization Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html (referenced 2026-12-07).

# Hardening SECURITY DEFINER functions

## When to load this reference

Load when writing or reviewing a `SECURITY DEFINER` function, investigating a possible privilege-escalation path, or deciding whether elevation is needed at all. A definer function runs with the privileges of its owner; that is the whole risk.

## Risk model

- The function executes with the owner's rights, not the caller's. If the owner is a superuser or the table owner, the function can bypass grants and, unless forced, row-level security.
- `EXECUTE` is granted to `PUBLIC` by default on new functions. Without an explicit revoke, any login that can reach the schema can call it.
- A mutable `search_path` lets a caller shadow a function, operator or table used by the definer body.
- Dynamic SQL built by string concatenation turns the function into a SQL-injection proxy with elevated rights.

Prefer `SECURITY INVOKER` (the default). Use `SECURITY DEFINER` only when a narrow operation must exceed the caller's grants, and keep the elevated surface as small as possible.

## Secure template

```sql
CREATE OR REPLACE FUNCTION app.approve_invoice(p_invoice_id uuid, p_actor uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app, pg_temp
SET statement_timeout = '5s'
AS $$
DECLARE
  v_tenant uuid := current_setting('app.tenant_id', true)::uuid;
BEGIN
  IF v_tenant IS NULL THEN
    RAISE EXCEPTION 'tenant context missing' USING ERRCODE = '42501';
  END IF;

  UPDATE app.invoice
     SET status = 'approved', approved_by = p_actor, approved_at = now()
   WHERE id = p_invoice_id
     AND tenant_id = v_tenant
     AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'invoice not found or not approvable' USING ERRCODE = 'P0002';
  END IF;
END;
$$;

ALTER FUNCTION app.approve_invoice(uuid, uuid) OWNER TO app_definer;
REVOKE ALL ON FUNCTION app.approve_invoice(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.approve_invoice(uuid, uuid) TO app_rw;
```

`app_definer` is a dedicated `NOLOGIN` role with no superuser, `CREATEROLE`, `CREATEDB` or `BYPASSRLS`, and only the object privileges the function needs. Grant it `USAGE` on the schema and only the table, sequence or function privileges the body actually uses. Do not make the function owner the application runtime or a shared human account.

## search_path

`SET search_path = pg_catalog, app, pg_temp` puts the system catalog first, the trusted application schema next and the temporary schema last. A caller who can create objects in a schema earlier in the path can shadow a trusted object. The runtime role must not have `CREATE` on `app` or `public`.

- Schema-qualify every table, function and operator in security-sensitive code even with a pinned path.
- `pg_temp` is searched first for relation names when it is not listed; listing it last removes that surprise for relations.
- Verify the effective configuration in `pg_proc.proconfig`; a comment claiming a safe path is not evidence.
- Do not set `search_path` from a caller-controlled value. Pin it in the function definition or with `ALTER FUNCTION`.

## Ownership and RLS

A function owned by the table owner can bypass RLS on that table unless the table is `FORCE ROW LEVEL SECURITY`. Two controls, preferably both:

1. Make the function owner a dedicated role that is **not** the table owner, so RLS applies to the definer's queries.
2. Force RLS on the table and filter by tenant explicitly in the function, so an ownership mistake does not expose all rows.

Do not rely on `SET row_security = on` alone: it does not make a non-forced table owner subject to policies. Test the function as the runtime role with two tenants.

## Grants

```sql
REVOKE ALL ON FUNCTION app.approve_invoice(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.approve_invoice(uuid, uuid) TO app_rw;
```

- Grant to a group role, not to individual humans.
- A trigger function does not need `EXECUTE` for the trigger to fire, but revoke `PUBLIC` anyway.
- Review `proacl` after every migration; a later `CREATE OR REPLACE` preserves the ACL, but a drop-and-recreate resets it to the default `PUBLIC` execute.
- If the function is overloaded, revoke and grant the exact signature.

## Dynamic SQL

Use `format()` with `%I` for identifiers and `%L` for literals, and bind values with `USING`:

```sql
EXECUTE format(
  'SELECT count(*) FROM %I.%I WHERE tenant_id = $1',
  v_schema, v_table
) INTO v_count USING v_tenant;
```

Validate `v_schema` and `v_table` against an allow-list (`to_regclass`, `pg_class`, a fixed mapping) before formatting. Never interpolate a caller-supplied identifier or value directly. A `SECURITY DEFINER` function that executes arbitrary SQL is equivalent to giving the caller the owner's role.

Prefer `LANGUAGE sql` with `SECURITY INVOKER` for simple reads; use PL/pgSQL when procedural control is genuinely needed. Keep the function's privileges narrow even if the body is reviewed: the next edit may not be.

## Inspection

```sql
SELECT n.nspname, p.proname, pg_get_userbyid(p.proowner) AS owner,
       p.prosecdef, p.proconfig, p.proacl
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE p.prosecdef
ORDER BY n.nspname, p.proname;
```

Find definer functions with no pinned `search_path`:

```sql
SELECT n.nspname, p.proname
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE p.prosecdef
  AND NOT EXISTS (
    SELECT 1 FROM unnest(coalesce(p.proconfig, '{}')) AS c
    WHERE c LIKE 'search_path=%'
  );
```

Find definer functions still executable by `PUBLIC`:

```sql
SELECT n.nspname, p.proname, a.privilege_type
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
CROSS JOIN LATERAL aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) AS a
WHERE p.prosecdef AND a.grantee = 0 AND a.privilege_type = 'EXECUTE';
```

`grantee = 0` is the `PUBLIC` pseudo-role. A null `proacl` means the default ACL, which grants `EXECUTE` to `PUBLIC`; the query accounts for that with `acldefault`.

## Tests

1. Call the function as the runtime role with a valid object and context: expect success.
2. Call it as an analyst or another unprivileged role: expect `permission denied for function`.
3. Call it with another tenant's object ID: expect no rows changed and the documented error, not another tenant's data.
4. Call it with the tenant context missing: expect the function's explicit failure, not an all-tenant operation.
5. Attempt to create a shadowing object in a schema earlier in the path as the runtime role: expect `permission denied for schema`.
6. Inspect `proconfig`, `proacl` and the owner after the test; a drop/recreate can silently restore `PUBLIC` execute.

## Sources

- PostgreSQL 19, `CREATE FUNCTION` and `SECURITY DEFINER`: https://www.postgresql.org/docs/19/sql-createfunction.html (referenced 2026-12-07).
- PostgreSQL 19, *Writing SECURITY DEFINER Functions Safely*: https://www.postgresql.org/docs/19/sql-createfunction.html#SQL-CREATEFUNCTION-SECURITY (referenced 2026-12-07).
- PostgreSQL 19, *Row Security Policies* (owner bypass and `FORCE`): https://www.postgresql.org/docs/19/ddl-rowsecurity.html (referenced 2026-12-07).
- PostgreSQL 19, `format` and `quote_ident`: https://www.postgresql.org/docs/19/functions-string.html (referenced 2026-12-07).
- PostgreSQL 19, `aclexplode` and default ACLs: https://www.postgresql.org/docs/19/functions-info.html (referenced 2026-12-07).
- OWASP, *Database Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (referenced 2026-12-07).

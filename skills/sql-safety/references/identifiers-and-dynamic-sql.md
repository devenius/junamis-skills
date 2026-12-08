# Identifiers and dynamic SQL

Parameters bind values. They cannot bind a table name, column name, sort direction, operator or keyword. When those come from outside, you need an allow-list, not a placeholder and not string escaping.

## Why `ORDER BY ?` is wrong

```sql
-- The placeholder is a string literal; this orders by the constant, not the column.
SELECT * FROM orders ORDER BY ?;
```

On many drivers it runs without error and simply does nothing useful; on others it errors. Either way it is not what the request means.

## Allow-list by mapping

Map a request key to a fixed, application-owned value:

```python
SORT_COLUMNS = {
    "created": "created_at",
    "total": "total_amount",
    "customer": "customer_name",
}
SORT_DIRECTIONS = {"asc": "ASC", "desc": "DESC"}

column = SORT_COLUMNS.get(request.args.get("sort"))
direction = SORT_DIRECTIONS.get(request.args.get("dir", "asc"))
if column is None or direction is None:
    raise BadRequest("unsupported sort")
sql = f"SELECT ... FROM orders ORDER BY {column} {direction} LIMIT %s"
cur.execute(sql, (limit,))
```

The interpolated pieces come from a closed set defined in code. User input only selects a key; it never becomes SQL text.

Rules:

- The allow-list lives next to the query, not in a distant config that can drift.
- Reject unknown keys with an error; do not fall back silently to something else.
- Never validate with a regex like `^[a-zA-Z_]+$` alone: it still permits `password_hash` or a column the user should not sort or filter on. Authorization is part of the allow-list.
- Quote the chosen identifier with the engine's quoting function if it is not already a plain lowercase name.

## Filtering

A filter field is also an identifier:

```python
FILTERS = {"status": "status", "region": "region_code"}
col = FILTERS.get(name)
if col is None:
    raise BadRequest
sql = f"SELECT ... WHERE {col} = %s"
cur.execute(sql, (value,))
```

The column comes from the map; the value is bound. Do not build `WHERE {field} {operator} {value}` from three user inputs; map the whole predicate.

## Quoting helpers

Every engine has a way to quote an identifier: PostgreSQL and SQLite use double quotes `"name"`, MySQL uses backticks `` `name` `` (double quotes only in ANSI_QUOTES mode). Helpers exist in drivers (`psycopg2.sql.Identifier`, `sqlalchemy.quoted_name`, Knex's identifier support, PDO's `quote` is for values and does not quote identifiers).

Quoting prevents syntax errors and injection through the name, but it does not authorize access. A quoted `"secret_table"` is still the secret table. Use quoting only for names you already trust, and prefer the allow-list.

## Dynamic SQL in stored procedures

```sql
-- PostgreSQL: quote the identifier and bind the value.
EXECUTE format('SELECT * FROM %I WHERE id = $1', table_name) USING id;
```

`%I` quotes an identifier, `%L` quotes a literal (avoid; bind instead). Even with `%I`, `table_name` should be from a fixed map. The same principle applies to `PREPARE`/`EXECUTE` in MySQL and to `sqlite3_prepare` in application code.

## Whole-statement input

Never accept a full SQL statement from a user and run it with an application role. If a product needs ad-hoc SQL (a BI tool, an admin console), isolate it: a read-only role, a separate database, a timeout, and an explicit statement that this is an admin feature, not a normal query path.

## Review checklist

- Grep for interpolated SQL and classify each interpolation.
- Every identifier is from a fixed map; unknown input is rejected.
- Sort direction is mapped to the literal `ASC`/`DESC`.
- Filter/operator combinations are mapped, not assembled.
- Quoting helper used only on trusted names.
- Ad-hoc SQL, if any, is read-only and isolated.
- Tests include an out-of-range sort key and a filter field that should be forbidden.

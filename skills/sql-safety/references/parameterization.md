# Parameterization

The single most effective defense against SQL injection is to keep SQL structure and data values separate, then bind the values through the database API. This file covers how to do that correctly across the common contexts.

## The rule

```text
SQL text  = fixed structure (keywords, table names, column names, operators)
parameters = every value that came from outside the program
```

If a value is concatenated into the SQL text before it is prepared, parameterization cannot help: the parser has already seen it as syntax.

## Unsafe vs safe

```python
# Unsafe: the value is part of the structure.
cur.execute(f"SELECT * FROM users WHERE email = '{email}'")

# Safe: the driver sends the structure and the value separately.
cur.execute("SELECT * FROM users WHERE email = %s", (email,))
```

```javascript
// Unsafe
db.query(`SELECT * FROM users WHERE email = '${email}'`);

// Safe (node-postgres)
db.query('SELECT * FROM users WHERE email = $1', [email]);
```

The placeholder style is driver-specific: `$1` (PostgreSQL), `?` (MySQL/SQLite/many drivers), `%s` or `%(name)s` (psycopg), `:name` (SQLAlchemy text with binds, Oracle). Use the driver's documented style; mixing styles silently fails or, worse, is ignored.

## Prepared statements

A prepared statement parses and plans the SQL once, then executes with different parameter values. Benefits: injection safety and, sometimes, performance. Caveats:

- Server-side prepares persist per connection; pooled connections can accumulate them.
- A generic plan can be worse than a custom plan on skewed data. PostgreSQL switches between custom and generic plans; drivers expose thresholds (e.g. `prepareThreshold` in the JDBC driver). Measure before forcing one.
- Some poolers (transaction-mode) do not support session-level prepared statements; use the pooler's supported mode or a driver-level emulate mode.
- Prepared statements protect values, not identifiers.

## `IN` lists

A placeholder stands for one value. An `IN` list needs one placeholder per element, generated from the length, with the values bound:

```python
ids = [1, 2, 3]
placeholders = ",".join(["%s"] * len(ids))
cur.execute(f"SELECT * FROM t WHERE id IN ({placeholders})", ids)
```

Better where supported: bind an array (`WHERE id = ANY(%s)` on PostgreSQL with an array parameter) or use a table-valued parameter. Never `",".join(str(i) for i in ids)` into the SQL.

Guard the empty list: `IN ()` is a syntax error; skip the predicate or use a false condition.

## Bulk insert

Use the driver's batch or `executemany`, or a multi-row `VALUES` with generated placeholders:

```python
rows = [(1, "a"), (2, "b")]
cur.executemany("INSERT INTO t (id, name) VALUES (%s, %s)", rows)
```

Some drivers optimize this into one round trip. Do not build `VALUES (...), (...)` by string concatenation of values.

## `LIKE` and special characters

The value is bound, but `%` and `_` inside user input still act as wildcards. If they must be literal, escape them and use an `ESCAPE` clause:

```sql
WHERE name LIKE '%' || :term || '%' ESCAPE '\'
```

Escape `\`, `%` and `_` in `term` in the application. This is a correctness issue, not injection: the value is still data.

## Stored procedures and dynamic SQL

Binding the arguments of a procedure call protects the call, not SQL built *inside* the procedure. If a procedure uses `EXECUTE`, bind values into it (`EXECUTE ... USING`, PostgreSQL) and allow-list identifiers (`format('%I', ...)` quotes an identifier but does not restrict which table is chosen). Audit procedure bodies with the same rule.

## ORMs do not remove the problem

An ORM's query builder is safe when you pass values as parameters:

```python
session.execute(select(User).where(User.email == email))   # safe
session.execute(text(f"SELECT * FROM users WHERE email = '{email}'"))  # unsafe
```

Raw fragments, `text()` with interpolation, and string-built `ORDER BY` are the usual ORM injection points. Review raw/`extra`/literal escapes.

## Testing

- Send a payload such as `' OR '1'='1` and confirm it is matched as a literal, not as a condition.
- Send a payload that would change the result set if interpreted (`'; --`, `1; DROP TABLE ...` in a test database).
- Confirm the parameter count matches the placeholders (mismatch is a common runtime error).
- For dynamic identifiers, send an invalid key and confirm it is rejected, not quoted into the query.

## Checklist

- Every external value is bound.
- Placeholder style matches the driver.
- `IN` lists and bulk inserts use generated placeholders, not joined values.
- Identifiers come from an allow-list, not parameters and not concatenation.
- Dynamic SQL inside procedures is audited too.
- Tests include an injection attempt.

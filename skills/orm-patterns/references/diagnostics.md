# Diagnostics

Make ORM behavior observable before changing it. The order is: count, read the
SQL, inspect object state, inspect the plan, then decide.

## 1. Count statements

- Enable query logging at the ORM or driver layer, not by guessing.
- For one request, capture the statements and how many times each repeats.
  A repeated statement with a different bind value is the signature of N+1.
- In tests, assert a query count for a representative endpoint. A count
  assertion is more durable than a latency assertion in CI.

Tool-specific entry points (verify in the installed version):

- SQLAlchemy: engine `echo=True`, `logging` for `sqlalchemy.engine`, or event
  listeners on `before_cursor_execute`.
- TypeORM: `logging` options on the DataSource.
- Prisma: query logging configuration on the client.
- Drizzle: the driver's logger.

## 2. Read the SQL

- Look for `SELECT *`, missing predicates, repeated parent rows, nested loops
  in application code, and offset pagination.
- Redact parameters before sharing logs. They can contain personal data and
  secrets.
- Check that the SQL you think the ORM emits is the SQL it emits. Relation
  includes, lazy accessors and serializer hooks can each add statements.

## 3. Inspect object state

For ORMs with a managed graph (SQLAlchemy, TypeORM):

- Is the object persistent, dirty, detached or removed?
- Is the identity map returning an old copy of a row that changed elsewhere?
- Did a commit expire the object, so the next access reloads?
- Did a rollback leave in-memory attributes inconsistent with the database?

For ORMs without a managed graph (Prisma, Drizzle), the equivalent questions
are: where is the transaction context, and is every call using it?

## 4. Inspect the plan

- Run `EXPLAIN` on representative data, and `EXPLAIN ANALYZE` only on a safe
  copy or with care in production.
- If the plan shows a sequential scan on a large table, the problem may be a
  missing index rather than the ORM. Hand that to `database-performance`.
- Do not treat estimates as proof; row estimates can be wrong.

## 5. Trace transaction boundaries

- Log `BEGIN`, `COMMIT` and `ROLLBACK`, or use the ORM's transaction events.
- Check that the whole invariant is inside one transaction and that no HTTP
  call happens inside it.
- Check that the same session/connection serves the ORM and any raw SQL in the
  same unit of work.

## Minimal evidence record

```text
Stack: <ORM> <version>, <language/runtime>, <database> <version>
Symptom: <latency or error>
Statements: <count> total, <repeat pattern>
Sample SQL (redacted): ...
Object state: ...
Plan: ...
Transaction: ...
Before/after: ...
Unverified: ...
```

If you cannot produce this record because there is no database, no logs or no
installed version, say so and mark the investigation blocked.

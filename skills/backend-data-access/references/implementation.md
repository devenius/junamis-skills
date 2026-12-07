# Data-access implementation patterns

## When to load this reference

Load when building or changing the persistence seam: choosing the client lifecycle, designing the repository and unit-of-work API, passing a transaction handle, shaping projections and DTOs, containing an ORM, routing reads, or sequencing a migration against a deploy. Load it before editing the repository layer.

## 1. Draw the boundary

```
transport / job -> use case (invariants, commit point)
    -> repository function (intent, query, DTO) -> driver / ORM -> engine
```

Rules:

- Transport and domain code import repository functions, never the driver or query builder.
- The repository owns SQL/ORM details, projections and error translation.
- The use case owns the transaction boundary and passes the handle down.
- DTO mappers live at the seam; they are the only shape that escapes.

A repository is not a generic `BaseRepository<T>` with `findAll`, `updateAny` and a query-builder escape hatch. Name the operations the caller needs.

## 2. Client lifecycle and pool budget

| Runtime | Construction | Pool guidance | Shutdown |
|---|---|---|---|
| Long-lived Node/Java/Go service | One module-scoped pool per process | Bound per instance; reuse across requests | Drain and close on `SIGTERM` |
| Container with several replicas | One pool per container | `replicas × pool + workers + admin < server limit` | Close on termination grace period |
| Serverless function | Small pool per warm instance, external pooler if offered | Assume many instances; never assume one warm process | Host-managed; verify |
| Edge runtime | HTTP data API | No TCP pool assumption | Request-scoped |
| Worker | One pool per worker deployable | Often smaller than web; watch long transactions | Close after the queue drains |

```ts
// Long-lived process: create once, reuse, close deliberately.
import { Pool } from 'pg'
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 })
process.on('SIGTERM', () => pool.end())
```

The snippet is an example, not a universal size. Verify the driver option names and the server limit. A pooler in transaction mode may not preserve session state, prepared statements or advisory locks; test the exact feature through the pooler.

## 3. Repository API and projections

```ts
// Persistence module: explicit inputs, explicit columns, DTO output.
export async function getInvoiceForViewer(
  db: Db, input: { invoiceId: string; viewerId: string },
): Promise<InvoiceView | null> {
  const row = await db.oneOrNone(
    `SELECT id, number, status, total_minor, currency, issued_at
       FROM invoice WHERE id = $1 AND owner_id = $2`,
    [input.invoiceId, input.viewerId],
  )
  return row && toInvoiceView(row)
}
```

| Decision | Default |
|---|---|
| Function name | Verb + aggregate + intent (`getInvoiceForViewer`, `listOpenOrders`) |
| Input | Scalar IDs and a validated filter object; no request object |
| Authorization | Owner/tenant predicate inside the query |
| Columns | Explicit list; never `SELECT *` in a public function |
| Ordering | Stable key plus a tiebreaker |
| Pagination | Cursor for changing sets; offset only for small stable sets |
| Output | Plain DTO with strings/numbers/booleans; no entity or lazy proxy |
| Missing/denied | Return `null` or not-found; do not reveal existence when policy hides it |

Convert at the seam:

| Storage type | DTO choice | Note |
|---|---|---|
| `timestamptz` | ISO 8601 string in UTC | Document the format; do not send a driver object |
| Decimal / numeric money | Integer minor units plus currency, or a string | Avoid binary floating point |
| `bytea` / blob | URL or base64 with an explicit contract | Do not inline large binary in JSON |
| Enum | String value with a documented set | Do not expose ORM enum objects |

## 4. Unit of work and transaction handle

```ts
export async function placeOrder(input: PlaceOrderInput) {
  return db.transaction(async (tx) => {
    const order = await orders.insert(tx, input)
    await inventory.reserve(tx, input.items)
    return { orderId: order.id }
  })
}
```

| Rule | Failure it prevents |
|---|---|
| Handle is an explicit parameter | Concurrent requests sharing hidden state |
| Same handle for every participating write | Partial commit |
| Commit/rollback at one boundary | Double commit or swallowed rollback |
| No remote call inside the callback | Locks held during provider latency |
| Callback returns a DTO or ID | Entity escapes after the session closes |
| Nested calls documented | A nested callback silently opening a second transaction |

If the ORM uses a global or async-local transaction context, verify its scope under concurrency. Prefer explicit passing where the API allows it. A repository callable both inside and outside a transaction should take an optional handle with a clear default, or provide two named functions.

## 5. ORM containment

| Leak | Symptom | Fix |
|---|---|---|
| Entity returned from repository | Lazy-load error after session close, cyclic JSON, internal fields | Map to a DTO inside the module |
| Lazy relation touched in transport | N+1 queries or `LazyInitializationError` | Eager-select what the DTO needs, or a second batch query |
| Query builder in a function signature | Callers compose queries and bypass authorization | Accept filters, return a DTO |
| ORM error parsed in handler | Vendor-specific code scattered, leaks messages | Translate once in the repository |
| Change tracking kept across requests | Stale writes, memory growth | Scope the session to the request/unit of work |

Translate errors to a small set at the seam: `not_found`, `conflict`/unique violation, `invalid_reference`/foreign key, `serialization_failure`, `deadlock`, `timeout`, `unavailable`, `unexpected`. Retry policy for the last four belongs to `database-transactions` (planned) and `backend-resilience`; the repository should expose enough classification without leaking the driver.

## 6. Read/write split

| Read requirement | Route | Why |
|---|---|---|
| Read immediately after the caller's write | Primary or session stickiness | Replica lag can return stale data |
| Permission, ownership or balance check | Primary | Stale authorization is a security bug |
| Read inside an open write transaction | Same handle | A second connection cannot see uncommitted state |
| Analytics or dashboard tolerant of lag | Replica | Offload the primary |

Implement routing in one place (a connection selector), not in every repository function. Record the replica lag budget. If the project has no replica, do not invent a split; state that the primary serves both.

## 7. Migration ordering

The data layer must work with both schema shapes during a rolling deploy.

1. **Expand:** add the nullable column/table/index without removing the old path.
2. **Deploy compatible code:** write both shapes if needed; read the old shape until the backfill is complete.
3. **Backfill:** batched, idempotent, resumable, throttled.
4. **Switch and contract:** deploy reads of the new shape, then remove the old column/table in a later release.

Do not deploy code that requires a column before the migration ran, and do not drop a column while old instances still read it. The migration tool, rehearsal and rollback note are covered by `database-migrations`; this skill owns the order relative to repositories and code.

## 8. Test seam

| Test | What it proves |
|---|---|
| Repository integration test against the real engine/container | SQL, constraints, mapping and transaction semantics |
| Forced failure between two writes | Rollback and connection release |
| Concurrent writers on one row | Guard and conflict behavior |
| Pool saturation test on the deployment shape | Budget and timeout behavior |
| Read-after-write through the configured route | Primary/stickiness correctness |
| DTO serialization test | No entity, lazy proxy, `Date`, decimal class or binary buffer |
| Old-code/new-code migration rehearsal | Deploy-order compatibility |

Fake the repository at the use-case boundary if needed; do not mock the ORM internals and claim transaction correctness. Use a disposable database per suite.

## Sources

- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-07: https://www.postgresql.org/docs/current/transaction-iso.html
- PostgreSQL 19, *Explicit Locking*, accessed 2026-12-07: https://www.postgresql.org/docs/current/explicit-locking.html
- MySQL 8.4 Reference Manual, *InnoDB Locking and Transaction Model*, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-transaction-model.html
- PgBouncer, *Features* (session, transaction and statement pooling), accessed 2026-12-07: https://www.pgbouncer.org/features.html
- Martin Fowler, *Repository* and *Unit of Work*, accessed 2026-12-07: https://martinfowler.com/eaaCatalog/repository.html
- Google SRE Book, *Handling Overload*, accessed 2026-12-07: https://sre.google/sre-book/handling-overload/

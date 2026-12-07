# Prisma failure modes and error triage

## When to load this reference

Load when a Prisma call, migration or deploy fails and the error code or symptom must be mapped to a cause and a safe recovery. Also load before writing an error handler or a runbook.

## 1. Classify first

| Class | Typical codes | First question |
|---|---|---|
| Configuration/connectivity | P1000, P1001, P1002, P1003, P1010, P1011, P1013, P1017 | Can the process reach the database with this URL and role? |
| Schema/validation | P1012, P2005, P2006, P2009, P2021, P2022 | Is the generated client and migration state aligned with the live schema? |
| Constraint/data | P2000, P2002, P2003, P2011, P2014, P2020, P2025 | Which invariant did the data violate? |
| Pool/runtime | P2024, P2037, P1008 | Is the pool budget or a long transaction the cause? |
| Transaction | P2028, P2034 | Is retry needed, and is the transaction too long? |
| Raw SQL | P2010, P2016, P2029 | Is the SQL valid and parameterized for this provider? |
| Migration | P3000–P3024 | Is history, shadow DB or lock state inconsistent? |
| Introspection | P4000–P4002 | Is the database empty or inconsistent? |

`PrismaClientKnownRequestError.code`, `meta` and `clientVersion` are structured; map them once at the data-access seam into a small domain error set. Do not leak raw Prisma errors to transport.

## 2. Highest-risk situations

| Situation | Why it is dangerous | Safe response |
|---|---|---|
| `prisma db push` against production/shared DB | Bypasses migration history and review; can drop data | Stop. Diff schema, history and live catalog; use a reviewed migration or baseline |
| `db push --accept-data-loss` in a deploy script | Explicitly authorizes destructive change | Remove the flag and the step; require approval and a restore path |
| Destructive migration without expand/contract | Old code or data disappears before backfill | Restore or fix forward; rehearse on a copy |
| Failed migration left in place (P3009/P3018) | New migrations refuse to apply | Reproduce, resolve the recorded failure deliberately, then continue |
| Drift between schema, history and database | Next migration is computed from a false baseline | Reconcile on a copy; do not "just reset" production |
| Interactive transaction around a remote call | Locks and a connection held for seconds | Move the call outside; use outbox or post-commit work |
| Client created per request | Pool and connection explosion | One module-scoped client; fix lifecycle |
| Stale generated client | Type/runtime mismatch after schema change | Regenerate, rebuild, clear duplicate copies |

## 3. Error map

### Connectivity and configuration

- **P1000** authentication failed: wrong role/password, or the role cannot access the database.
- **P1001** cannot reach the server: host, port, network, TLS or proxy.
- **P1002** reached but timed out: network path, pooler, or server overload.
- **P1013** invalid connection string: scheme, escaping, missing password, bad parameter.
- **P1017** server closed the connection: idle timeout, pooler restart, failover, or a crash.
- **P1012** schema validation: unknown attribute/type, missing argument, duplicate field, or an unknown preview feature. Read the full message; it names the location.

### Data and constraints

- **P2002** unique constraint. Inspect `meta.target`; handle idempotently rather than retrying blindly. An `upsert` can still race; catch the unique violation.
- **P2003** foreign key failure. With `relationMode = "prisma"` the error text and enforcement differ; create-time checks are not fully emulated.
- **P2011/P2012/P2013** null or missing required input: schema and caller disagree.
- **P2014/P2015/P2018** required relation missing or violated: check the order of writes and referential actions.
- **P2025** required record not found: `update`/`delete` by a non-existent key, or a guard predicate matched nothing.
- **P2021/P2022** table/column does not exist: migration not applied, wrong schema/search path, or stale client.
- **P2033** integer overflow: use `BigInt` or narrow the value.

### Pool and transactions

- **P2024** timed out fetching a connection. Check pool budget, leaked checkouts and long transactions before raising `max`. In v7 the pool and timeout belong to the adapter.
- **P2037** too many database connections opened. This is a topology/lifecycle failure, not a query failure.
- **P2028** transaction API error: expired transaction, timeout, or invalid use of the transaction handle.
- **P2034** write conflict or deadlock: retry the whole transaction with bounded exponential backoff and jitter. Do not retry validation or constraint errors.
- **P2029** query parameter limit exceeded: batch large `in` lists or bulk writes.

### Migrations

- **P3005** schema not empty: baseline an existing database instead of replaying initial migrations.
- **P3006/P3018** migration failed in shadow or target: read the inner database error; fix forward on a copy.
- **P3009** failed migration recorded: resolve it deliberately before applying new migrations.
- **P3014** shadow database cannot be created: grant create-database permission or configure `shadowDatabaseUrl`.
- **P3019** provider mismatch with `migration_lock.toml`: do not silently switch providers in one history.
- **P3021/P3022** foreign keys or direct DDL unsupported: this provider needs `relationMode = "prisma"` or a different migration path.

## 4. Recovery sequence

1. Stop the failing or destructive operation; remove it from automated deploys.
2. Preserve the exact error, code, `meta`, SQL and migration name.
3. Determine whether the write committed. Do not "retry" a destructive statement until this is known.
4. Reproduce on a disposable copy with the same versions and schema state.
5. Choose: fix forward, restore, or baseline. Write down the blast radius and what cannot be undone.
6. Add a regression check: a negative test for the constraint, a query-count assertion, a migration rehearsal, or a pool concurrency test.
7. Report what was not exercised (production locking, failover, restore).

## 5. Error-handling shape

```ts
import { Prisma } from "../generated/prisma/client";

function mapPrismaError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002": return { kind: "conflict" as const, fields: error.meta?.target };
      case "P2025": return { kind: "not_found" as const };
      case "P2003": return { kind: "relation_violation" as const };
      case "P2034": return { kind: "retryable_conflict" as const };
      default: return { kind: "data_error" as const, code: error.code };
    }
  }
  if (error instanceof Prisma.PrismaClientValidationError) {
    return { kind: "invalid_input" as const };
  }
  return { kind: "unknown" as const };
}
```

Retry only `P2034` (and provider-documented transient connectivity errors) with a bounded budget. Never retry `P2002` without understanding the idempotency key.

## Sources

- Prisma, *Error reference* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/error-reference
- Prisma, *Handling exceptions and errors* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/debugging-and-troubleshooting/handling-exceptions-and-errors
- Prisma, *Transactions and batch queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions
- Prisma, *Connection pool* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- Prisma, *Releases* (accessed 2026-12-07): https://github.com/prisma/prisma/releases

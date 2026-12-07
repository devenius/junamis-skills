---
name: nestjs-persistence
description: "Wire the database boundary of a NestJS service: discover the installed ORM or driver (TypeORM, Prisma, Drizzle, Mongoose, MikroORM, Sequelize, Kysely, raw pg), define repositories and the unit of work, propagate one transaction handle, generate and order migrations, size connection pools, and fix N+1, pagination and tenant-filter gaps with real-database tests."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nestjs
  category: backend
  kind: capability
---

# NestJS persistence

## Purpose and activation

Own how a NestJS application reaches its database. The deliverable is a named persistence technology, one connection lifecycle per process, a repository boundary that fits the project, one explicit transaction owner per invariant, a reviewed migration sequence, a pool budget, and a test that proves the SQL and rollback behavior against a real engine.

Activate when:

- a service writes an order and an audit or outbox row and both must commit or neither;
- a transaction opens in a controller, a repository opens another, or writes land on different connections;
- a migration must add a non-null column, backfill data or drop an old shape without downtime;
- multiple replicas exhaust the database connection limit or requests queue on pool acquisition;
- tenant filters exist in some repository methods but not others, or soft-deleted rows leak into checks;
- a page triggers one query per row, pagination duplicates rows, or a replica read hides the caller's write;
- repository mocks pass while constraints, SQL and migrations remain unproven.

The task belongs here when the question is **which persistence library is installed, where the database boundary lives, who owns the transaction, how schema changes ship, and how connections and queries are bounded**. Schema and index design, isolation theory, and engine internals belong to the database family.

## When not to use

| Concern | Use instead |
|---|---|
| Tables, keys, constraints, normalization, data types, index design | `database`, `database-modeling` (planned) |
| Which isolation level prevents an anomaly, lock modes, deadlock theory | `database-transactions` (planned); this skill places the transaction |
| A measured slow query, execution plan or index strategy | `database-performance` (planned) |
| Rollout and rehearsal mechanics for a live schema change | `database-migrations`; this skill orders it against Nest code |
| Queue consumer retries, idempotency and outbox relay operation | `nestjs-workers`; this skill owns the write boundary |
| Module/provider ownership of the data source and repository tokens | `nestjs-architecture` |
| Request validation, response DTOs and entity leakage at the HTTP edge | `nestjs-controllers`, `backend-validation` |
| Tenant and principal authorization policy | `nestjs-security`, `authentication-authorization` |
| Migration jobs, startup order, health and connection env vars | `nestjs-deployment` |
| Framework-neutral repository and unit-of-work theory | `backend-data-access` |

## Project discovery

Record evidence; never infer an ORM from a folder name or from the Nest documentation's examples.

| Area | Evidence to collect |
|---|---|
| Nest and Node | Installed `@nestjs/core` major, Node major, module format (ESM or CJS), package manager. |
| Persistence library | ORM or query builder and exact version, database driver and version, engine and version. |
| Integration style | `@nestjs/typeorm`, `@nestjs/mongoose`, `@nestjs/drizzle`, `@nestjs/sequelize`, `@mikro-orm/nestjs`, a Prisma provider, or a plain client behind a custom provider. |
| Wiring | `forRoot`/`forRootAsync`/`forFeature`, named connections, duplicate clients, lifecycle hooks, test overrides. |
| Schema source | Entities, Prisma schema, Drizzle table functions, Mongoose schemas, MikroORM entities, migration directory. |
| Migration tool | CLI and commands, migration table, locking, generation source, seeding, startup `migrationsRun`. |
| Transactions | Every multi-write use case, who opens the transaction, how the handle reaches repositories, nesting behavior. |
| Queries | Relation loading, projections, pagination, tenant and soft-delete filters, raw SQL escape hatches. |
| Connections | Pool size, acquire/idle/statement timeouts, replicas, external pooler, per-replica pools. |
| Tests | Repository integration suite, disposable database, migration test, cleanup strategy. |

Version gates: verify the installed integration package and driver before citing an API. `@nestjs/typeorm`, `@nestjs/mongoose`, `@nestjs/drizzle`, `@nestjs/sequelize`, `@nestjs/config` and `@nestjs/terminus` have independent majors; Prisma 7 changed driver adapters and pooling defaults; MikroORM and TypeORM change transaction and migration APIs across majors.

```bash
node -p "require('@nestjs/core/package.json').version"
node -p "process.version"
pnpm list @nestjs/typeorm typeorm @nestjs/mongoose mongoose @nestjs/drizzle drizzle-orm \
  @nestjs/sequelize sequelize @mikro-orm/core @mikro-orm/nestjs @prisma/client prisma pg --depth 0
rg -n "TypeOrmModule|MongooseModule|DrizzleModule|SequelizeModule|MikroOrmModule|PrismaService|new Pool" src
rg -n "synchronize|migrationsRun|migration:|drizzle-kit|prisma migrate" . --glob '!node_modules'
```

## Workflow

1. **Identify the stack and one real data path.** Trace controller or job → service → repository → driver → engine. Mark every client construction, query and transaction boundary before changing anything.
2. **Name the invariant and its rows.** Decide whether it is a single-statement constraint, one multi-row transaction, or an eventually consistent workflow. Do not wrap unrelated writes in a transaction "for safety".
3. **Fix the repository boundary.** Keep the client, query builder, entities and mappers inside a server-only persistence module. Public functions take scalar or validated inputs and return DTOs. Do not impose a repository abstraction the project does not use.
4. **Choose one transaction owner.** Open the transaction in the use case, pass the transaction-scoped client explicitly to each participating repository call, and commit or roll back once. Keep remote calls, file I/O and queue publishes outside it.
5. **Design the schema change.** For a live system use expand/contract: add compatible schema, deploy dual-compatible code, backfill in batches, switch reads and writes, then remove the old path in a later release.
6. **Size the pool and timeouts.** Compute a shared budget across replicas, workers, migration clients and any pooler. Set acquire, idle, statement and lock timeouts from measured latency, not from defaults.
7. **Make queries intentional.** Select only needed columns, batch or join where the page needs relations, paginate with a stable ordering key, and enforce tenant and soft-delete predicates inside the repository query.
8. **Prove it against a real engine.** Run the success, conflict, rollback and migration paths on the installed engine or a disposable container. Record what was not exercised against production.

### Persistence boundary

| Project shape | Safe default | Avoid |
|---|---|---|
| Nest integration package | Provider/module wiring from the installed package; inject its client or repository | Assuming every integration offers the same repository API |
| Prisma | `PrismaService` provider with `$connect`/`$disconnect`; query through model delegates | Creating a client per request or per module |
| Drizzle | `@nestjs/drizzle` or one `pg`/driver pool exposed by a provider; queries through the typed `db` | Mixing a second pool in a feature module |
| Mongoose | `MongooseModule.forRootAsync`/`forFeature`; models injected by token | Calling `mongoose.connect()` inside a service |
| Plain driver | One provider owns the pool and exposes narrow query functions | `new Pool()` inside controllers or repositories |
| Multiple databases | Named connections registered once; explicit tokens | Relying on the default connection by accident |

### Transaction ownership

| Situation | Boundary | Handle to pass |
|---|---|---|
| Single insert or read | No explicit transaction | Repository call |
| Parent plus children | One transaction | Transaction client / manager / session |
| Read-modify-write with a guard | One transaction plus a conditional update or lock | Same handle for read and write |
| Write plus domain event | One transaction with an outbox row | Same handle; relay after commit |
| Write plus email or provider call | Local transaction only | Dispatch after commit |
| Batch backfill | Batched transactions with a checkpoint | New handle per batch |
| Report needing one snapshot | Read-only transaction if supported | Same handle for the whole report |

The handle is a parameter, not module state. Never issue parallel queries on one transaction connection unless the driver explicitly supports it; never let async work outlive the transaction and write after commit.

### Migration safety

- `synchronize: true` is not a production migration strategy. Turning it off only in production without a migration path leaves the schema unmanaged.
- Generate migrations from the committed schema, review the SQL, and treat a migration that has run anywhere as immutable; fix forward.
- Run migrations as a controlled job before new code receives traffic, not from every replica at startup. Nest's Drizzle documentation explicitly warns about per-instance startup migration; the TypeORM integration documents `migrationsRun` but does not serialize runners.
- Use expand/contract for drops, renames and non-null additions. Backfill in bounded, resumable batches, then add the constraint.
- Know the rollback limit: some DDL is transactional, some is not, and a data backfill may be irreversible. A code rollback must still work with the migrated schema.

## Correctness, security, performance and operability

### Correctness

- One process has one pool per database unless a measured reason exists for more. Duplicate providers create duplicate pools and hide connection growth.
- One invariant has one transaction owner. Every participating write uses the transaction-scoped handle, not a global manager.
- Repository functions return plain DTOs. Entities, lazy proxies and change-tracked objects do not escape the persistence module.
- Pagination uses a stable key plus a tiebreaker. Offset pagination on a changing set produces duplicates and gaps.
- Read-after-write traffic goes to the primary or a sticky session; a replica read can hide the caller's commit.
- Migrations and code deploy in an order that keeps old and new instances working during the rollout.

### Security

- Treat every repository function as reachable by an untrusted caller. Resolve the principal and include the owner or tenant predicate in the query; the policy decision remains at the use-case boundary.
- Parameterize every value. Allowlist sort columns and identifiers; never concatenate request data into SQL.
- Select explicit columns. A broad record exposes new fields automatically and can leak secrets or internal state.
- Keep connection strings and raw SQL in server-only modules. Do not re-export the client through a shared barrel.
- Soft-deleted rows must not satisfy uniqueness, ownership or balance checks unless the domain explicitly allows it.
- Log identifiers, durations and error classes, never full rows, bind parameters, tokens or personal data.

### Performance

- Pool budget: `sum(replicas × pool size) + workers + migration/admin clients + pooler reserve < engine connection limit`. Measure the limit.
- An acquire timeout longer than the request deadline turns pool exhaustion into a slow outage. Bound waiting and fail fast.
- A transaction holds a connection for its whole duration. Keep it short; do not stream a large export inside one.
- Fix N+1 at the query shape: select relations in one query, batch by key, or use a dataloader. Do not hide it with a per-row cache.
- Project only rendered fields and bound page size. A count query on every page can dominate the request.

### Operability

- Set connect, acquire, statement, lock and idle-in-transaction timeouts. A hung connection is worse than an error.
- Observe pool wait time, active/idle connections, transaction duration, slow queries, replica lag and error rate.
- Drain and close the pool on shutdown where the process owns it, after in-flight work stops and before the process exits.
- Version-dependent advice: nested transaction semantics, savepoint behavior, lazy loading, pool defaults, Prisma driver adapters and migration locking differ by version. Record what was verified.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong ORM assumed | Advice names decorators, repositories or migration commands the project does not have | Re-run discovery from dependencies and source; follow the installed library |
| Split transaction | One write commits while its partner does not | Find every client/handle in the path; route all writes through one transaction |
| Escaped async work | A write happens after commit or after the request ends | Await inside the boundary; move post-commit work to an outbox or job |
| Long transaction | Locks held during a provider call; pool exhaustion | Move remote I/O out; shorten the transaction; add a timeout |
| Destructive migration | Column dropped before backfill; old instances fail | Expand/contract; roll back code, fix forward with a compatible migration |
| Concurrent migration | Startup deadlock or duplicate DDL across replicas | Run one migration job; serialize with a lock where the tool supports it |
| Pool exhaustion | `too many connections`, rising acquire wait | Recompute the budget, fix leaks, add a pooler; do not only raise `max` |
| N+1 | One query per row; latency grows with page size | Eager-select or batch relations; assert query count in a test |
| Tenant bypass | A new repository method omits the tenant predicate | Centralize scoping; add a test that tries another tenant's ID |
| Mocked SQL | Repository mock passes but constraints or migrations fail | Add a real-engine integration test for the changed path |

Recovery: stop the leaking or destructive path, preserve logs and connection counts, determine whether the write committed, then fix the boundary. Do not raise pool size or disable a constraint as the first response. If the engine, ORM major or topology is unknown, report `blocked` with the missing fact.

## Verification and completion criteria

- **Discovery record:** name the ORM/integration, driver, engine and versions, with the commands used.
- **Transaction:** force a failure between two writes; assert no partial state, no outbox row, and that the connection returns to the pool.
- **Concurrency:** run N writers against the guarded row; record successes, conflicts and the invariant result.
- **Migration:** run old code, expand, new code, backfill and contract against a disposable copy; record incompatibilities and rollback limits.
- **Pool:** drive concurrency on the deployment shape; assert connections and acquire wait stay within budget and timeouts produce a defined error.
- **Query shape:** assert the page issues a bounded number of queries, the DTO is JSON-safe, and cross-tenant or soft-deleted rows are absent.
- **Real engine:** run transactions, constraints and migrations against the engine or a disposable container, not a mocked ORM.
- **Evidence:** record commands, versions, row counts and observations. Mark anything not run as `unverified`.

Complete when the persistence stack is named, one pool serves the process, each multi-write invariant has one transaction owner, repositories return narrow DTOs, schema changes use a reviewed expand/contract sequence, the pool fits the shared budget, tenant scoping is enforced and tested, and a real-database test exercises the changed path.

## Related first-party skills

Load only what the task needs. All NestJS siblings are ready; cross-domain plans are marked `(planned)`.

| Skill | Load when | Boundary |
|---|---|---|
| `nestjs` | The stack is undiscovered or several NestJS capabilities compete | Family entry and smallest child set |
| `nestjs-architecture` | Module/provider ownership of the data source or repository tokens is unclear | DI and module boundaries |
| `nestjs-security` | Principal/tenant context or authorization before writes is involved | Policy and request context |
| `nestjs-workers` | A consumer writes to the same tables, or an outbox relay is needed | Job delivery and idempotency |
| `nestjs-deployment` | Migration jobs, startup order, health or connection configuration must change | Runtime and release |
| `nestjs-testing` | The real-database or migration test harness is missing | Test module and fixtures |
| `database` | Engine, schema or persistence approach is still open | Family entry point |
| `database-migrations` | A live schema or data change must ship | Migration strategy and rehearsal |
| `database-transactions` (planned) | Isolation, locking or retry semantics dominate | Transaction policy |
| `database-performance` (planned) | A query plan or index is the real problem | Query tuning |
| `backend-data-access` | The framework-neutral repository or pool pattern is the question | Data-access architecture |
| `typeorm` (planned), `prisma` (planned), `drizzle` (planned) | The project uses that library and its query API is needed | Technology-specific syntax |

## External recommendations

None for this capability. Use the installed ORM's official transaction, migration and pooling documentation plus the NestJS integration page. The optional `nestjs-community` family recommendation is not a substitute for verifying the ORM version and is never bundled. When the family recommendation is loaded, it remains optional and must not override the project's discovered stack.

## Sources

- NestJS, *Databases* (accessed 2026-12-07): https://docs.nestjs.com/techniques/database
- NestJS, *TypeORM* (accessed 2026-12-07): https://docs.nestjs.com/data/typeorm
- NestJS, *Prisma* (accessed 2026-12-07): https://docs.nestjs.com/data/prisma
- NestJS, *Drizzle* (accessed 2026-12-07): https://docs.nestjs.com/data/drizzle
- NestJS, *MongoDB* (accessed 2026-12-07): https://docs.nestjs.com/data/mongodb
- NestJS, *MikroORM* (accessed 2026-12-07): https://docs.nestjs.com/data/mikroorm
- NestJS, *Sequelize* (accessed 2026-12-07): https://docs.nestjs.com/data/sequelize
- Prisma, *Connection pool* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- TypeORM, *Transactions* (accessed 2026-12-07): https://typeorm.io/docs/transactions
- node-postgres, *Pool* (accessed 2026-12-07): https://node-postgres.com/apis/pool

Version-dependent note: NestJS 12, Prisma 7 and the current TypeORM, Drizzle and MikroORM majors do not share transaction or pooling APIs. Re-check the installed versions before applying any claim.

## Reference map

| File | Load when |
|---|---|
| [Persistence discovery](references/discovery.md) | Identifying the installed ORM/integration, wiring and migration tool before advising |
| [Transactions](references/transactions.md) | Choosing the boundary, propagating a handle, handling nesting, retries and outbox writes |
| [Migrations](references/migrations.md) | Planning expand/contract, backfills, locking, deploy order and rollback limits |
| [Pools and queries](references/pools-and-queries.md) | Sizing pools, setting timeouts, fixing N+1, pagination, tenant filters and replica reads |
| [Sources and version notes](references/sources.md) | Confirming an ORM, pool or migration claim against the installed versions |

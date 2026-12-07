---
name: backend-data-access
description: "Use when the persistence seam of a backend service needs a boundary: designing repositories and a unit of work, fixing connection lifecycle or pool exhaustion, placing transactions and passing their handle, shaping projections and DTOs, containing ORM entities, routing reads and writes across replicas, or ordering migrations against code deploys."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: backend
  category: backend
  kind: capability
---

# Backend data access

## Purpose and activation

Own the persistence seam between use cases and the datastore. The deliverable is a small repository and unit-of-work API with a justified connection lifecycle, explicit transaction placement, narrow projections and DTOs, contained ORM behavior, an honest read/write topology and a migration order that matches the deploy.

Activate when:

- a data client is created per request, per module or inline, and the database reports too many connections;
- a page, handler or job builds queries directly instead of calling a repository;
- a transaction is opened in a controller and a second one inside a service, or a handle is hidden in global state;
- ORM entities, lazy relations or query builders leak into transport, domain or client code;
- reads go to a replica and the UI does not see its own write;
- a migration and the code that depends on it deploy in the wrong order;

The task belongs here when the question is **where the data client lives, how a query is exposed, who owns the transaction handle, and what shape leaves the persistence layer**. It does not belong here when the question is the business invariant, isolation mechanics, schema design or HTTP contract.

## When not to use

| Concern | Use instead |
|---|---|
| Whether an invariant holds under retry, idempotency records, outbox semantics | `backend-business-logic`; this skill supplies the repository and unit of work it calls |
| Isolation levels, lock modes, deadlock retry and serialization-failure policy | `database-transactions` (planned) |
| Schema, keys, constraints, normalization and data types | `database`, `database-modeling` (planned) |
| Writing and sequencing a live schema or data change | `database-migrations` |
| A measured slow query, index design or execution plan | `database-performance` (planned) |
| HTTP resource design, status codes and public error envelopes | `api-design-rest`, `backend-http-api` |
| Input validation, coercion and mass assignment at the edge | `backend-validation` |
| Authentication protocol, session verification and permission policy | `authentication-authorization` (planned) |
| Job contract, scheduled work and dead-letter handling | `backend-background-work` |
| Timeout budgets, circuit breakers and bulkheads | `backend-resilience` |
| Framework routing, dependency injection and request scoping | The matching framework skill (`nestjs` is planned) |

## Project discovery

Record evidence; never infer a runtime, driver or topology from a folder name.

| Area | Evidence to collect |
|---|---|
| Runtime and topology | Long-lived process, container, serverless function, edge runtime, worker; instance count and autoscaling behavior. |
| Engine and driver | Engine and version, driver/ORM and version, TLS, connection string source, statement and connect timeouts. |
| Client construction | Every place a client or pool is created; module scope, request scope, per-call; development reload behavior. |
| Pool budget | Per-instance pool size, number of instances and workers, external pooler mode and its connection limit. |
| Repository surface | Existing modules, public functions, return types, whether query builders or entities escape, naming conventions. |
| Transactions | Which operations write more than one row, where the transaction opens, how the handle is passed, nested behavior. |
| Projections and DTOs | Select lists, mappers, serialization types (dates, decimals, binary), pagination and ordering. |
| ORM behavior | Lazy relations, identity map, change tracking, cascade rules, raw query escape hatches, error types. |
| Read/write topology | Primary and replicas, routing rule, replication lag, read-your-writes requirement, failover behavior. |
| Acceptance | Bounded connections under load, one transaction owner, no entity leakage, read-after-write correct, migration order proven. |

Version gates: verify the installed ORM's transaction API, the driver's pool options, the pooler mode and the replica lag before sizing or routing. Naming a pool size, isolation guarantee or replica behavior without those facts is a guess.

## Workflow

1. **Map one real data path.** Trace caller → use case → repository → driver → engine. Mark where the client is created, where the transaction starts and what shape returns.
2. **Fix the boundary.** Put the client, repositories, mappers and transaction manager behind a server-only module. Transport, domain and UI call intention-revealing functions, not query builders.
3. **Choose the client lifecycle.** Use the table below. Size the pool as a shared budget, not per module, and close it on shutdown where the process owns it.
4. **Place the unit of work.** One use case owns one transaction. Pass the handle explicitly to every participating repository call; commit or roll back at the boundary. Isolation policy stays with `database-transactions` (planned).
5. **Design the repository API.** One module per aggregate, explicit scalar or validated-object inputs, DTO outputs, deterministic ordering and bounded pagination.
6. **Project and map.** Select only needed columns, map to a serializable DTO, convert dates, decimals and binary data deliberately, and redact internal fields.
7. **Contain the ORM.** No entities, lazy relations, change-tracking proxies or ORM-specific types outside the persistence module. Translate ORM errors to a small data-error set once.
8. **Decide read/write routing.** Send reads that require freshness to the primary; send tolerant reads to replicas with a documented lag budget and a fallback.
9. **Order the migration and verify.** Expand, deploy compatible code, backfill, switch reads, then contract; test old and new code, pool saturation and read-after-write against the real engine. Migration depth belongs to `database-migrations`.

### Connection lifecycle

| Runtime | Safe default | Avoid | Decide by |
|---|---|---|---|
| Long-lived server or container | One pool per process, module-scoped, bounded | A new pool per request or per repository instance | Process lifetime and pool overhead |
| Serverless function | Small per-instance pool plus an external pooler where available | Assuming one instance or a warm process | Provider concurrency and connection limit |
| Edge runtime | HTTP-based data API or driver | A TCP driver that needs a long-lived socket | Driver transport support |
| CLI or migration job | Short-lived client, explicit close | Leaving the process without draining | Job duration and error path |
| Tests | Per-test schema/transaction isolation, one pool per suite | One shared database with unordered tests | Parallelism and cleanup cost |

The pool budget is: `sum(instances × pool size) + workers + migration/admin clients + pooler reserve < server connection limit`. Measure the real limit; do not quote a default as universal.

### Transaction placement

| Operation | Transaction | Owner |
|---|---|---|
| Single read or single insert | No explicit transaction | Repository call |
| Read-modify-write with a guard | Yes | Use case |
| Parent plus children | Yes | Use case |
| Multiple aggregates in one invariant | Yes | Use case |
| Write followed by external call | Local transaction only | Use case; external call after commit |
| Large backfill or import | Batched transactions | Batch runner |
| Read-only report needing one snapshot | Read-only transaction if required | Reporting function |

Rules: the transaction handle is an explicit parameter; it is never module state, a request-global singleton or a value stored in a cache. A repository function reused inside and outside a transaction takes an optional handle with a documented default, or exposes separate variants. Commit and rollback happen once, at the boundary.

### Repository and DTO rules

| Rule | Reason |
|---|---|
| One module per aggregate, intention-revealing names | Callers express intent, not query mechanics |
| Explicit inputs, no raw request or ORM entity | Prevents mass assignment and hidden coupling |
| Select explicit columns | New columns do not leak automatically |
| Return DTOs, not entities | Avoids lazy loading, cycles and accidental fields |
| Deterministic ordering and a bounded page | Stable pagination and predictable cost |
| Owner or tenant filter inside the query | Authorization cannot be forgotten after fetching |
| Translate errors at the seam | Transport never parses driver codes |

### Read/write split

| Read | Route | Reason |
|---|---|---|
| Immediately after the caller's write | Primary or sticky session | Replica lag can hide the write |
| Authorization or ownership check | Primary | A stale replica can grant or deny incorrectly |
| Dashboard tolerant of seconds of lag | Replica with a lag budget | Offloads the primary |
| Report inside a write transaction | Same handle and connection | A second connection cannot see uncommitted state |

Never open a second connection for a read inside an open transaction and expect it to see uncommitted writes. Never route a security decision to a lagging replica.

### Migration ordering

Expand/contract is the default for any breaking change. The deploy sequence is: migrate expand → deploy code that reads both shapes → backfill → switch reads → wait one deploy cycle → contract. Old code must keep working until it is gone. A migration that has run anywhere is immutable; fix forward. Detailed rehearsal and rollback belong to `database-migrations`.

## Correctness, security, performance and operability

### Correctness

- One client lifecycle per runtime, not one per module by accident. Verify with a connection count under load.
- One transaction owner per use case; all participating writes use the same handle.
- A repository function is the only public data API. Query builders, entities and lazy relations stay inside the module.
- Projections are explicit and DTOs are serializable. Convert dates, decimals and binary values at the boundary.
- Reads that must see the caller's write go to the primary. Replica lag is a correctness property, not only a performance one.

### Security

- Treat every repository function as reachable by an untrusted caller. Resolve the principal inside the function and include ownership in the query. The authorization decision belongs at the application/use-case edge (`backend-architecture`); the owner/tenant predicate in the repository is defense-in-depth enforcement, not a replacement for that decision.
- Select explicit columns; a broad record exposes new fields by default. Redact secrets and internal flags in the DTO.
- Keep connection strings, drivers and raw SQL in server-only modules; do not re-export them through a shared barrel.
- Parameterize every value. Never concatenate identifiers, filters or sort keys; allowlist column names.
- Log identifiers and durations, never full rows, tokens, connection strings or personal data.

### Performance

- Project only rendered columns and bound every list. Use a stable ordering key with cursor pagination under writes.
- Pool size is a shared budget across instances, workers, migrations and poolers. An unbounded pool turns latency into an outage.
- A transaction holds a connection for its whole duration. Remote calls and long computations inside it reduce effective concurrency.

### Operability

- Set connect, statement, lock and idle-in-transaction timeouts. A hung connection is worse than a fast failure.
- Drain and close pools on shutdown where the process owns them; confirm the host's termination behavior.
- Observe pool wait time, active/idle connections, transaction duration, slow queries, replica lag and error rate.
- Version-dependent advice: pool defaults, nested transaction semantics, lazy-loading behavior, pooler compatibility and DDL transactionality differ by version. Record what was verified.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Connection explosion | `too many connections`, rising pool wait, timeouts at peak | Reduce per-instance pool, add or fix the pooler, cap instances, retest the budget |
| Leaked connection | Pool wait grows while database is idle; checkout never returns | Find the path missing release/rollback; add a checkout timeout and a test |
| Transaction gap | One write commits and the related one does not | Introduce one unit of work and an explicit handle; test the failure path |
| Long transaction | Locks held during a provider call, pool exhaustion | Move the call outside; use outbox or a post-commit job |
| ORM leakage | Lazy-load error, cyclic serialization, internal column in the response | Return a DTO; select explicit columns; keep entities inside the module |
| Stale replica read | Caller writes then reads an old value | Route read-your-writes to the primary; add a lag check |
| Migration ordering break | New code reads a missing column, or old code reads a dropped one | Expand/contract; roll back the code or fix forward; never hand-edit the schema |
| Pooler incompatibility | Prepared statement or session feature fails only through the pooler | Use session pooling or remove session state; test through the real topology |
| Swallowed data error | Caller sees success after a failed write | Remove the catch; translate and propagate a typed error; add a negative test |

Recovery: stop the leaking path, reduce concurrency to protect the database, preserve logs and connection counts, then fix the lifecycle or boundary. Do not raise the pool limit as the first response; it moves the failure to the database. If the engine, pooler mode or instance count is unknown, report `blocked` and name the missing fact.

## Verification and completion criteria

- **Connection budget:** a concurrency test on the deployment shape stays below the configured pool and the database limit; record pool wait and errors.
- **Rollback:** force a failure between two writes; assert no partial state and that the connection returns to the pool.
- **Read-after-write:** write through the primary and immediately read through the configured route; assert the caller sees the write.
- **Projection:** a test asserts the public DTO is JSON-safe, has no ORM entity or lazy proxy and omits internal columns.
- **Migration order:** run old code, expand, new code, backfill and contract against a production-like copy; record any incompatibility.
- **Real engine:** transactions, constraints and pool behavior run against the engine or a disposable container, not a mocked ORM.
- **Evidence:** record engine, driver and ORM versions, commands, instance count, pool settings and anything not exercised. Never claim an unrun check passed.

Complete when the client lifecycle matches the runtime, the pool fits the shared budget, one unit of work owns each multi-write use case, repository functions return narrow DTOs, ORM types stay inside the persistence module, read/write routing respects freshness, migration order is proven, and a real-database test exercises the path.

## Related first-party skills

Load only what the task needs. Planned cross-domain skills are marked `(planned)`; batch siblings are ready.

| Skill | Load when | Boundary |
|---|---|---|
| `backend-business-logic` | The use case invariant, idempotency or commit point is being designed | Business logic sets the boundary; this skill supplies the mechanism |
| `database-transactions` (planned) | Isolation, locking, deadlock or retry semantics dominate | Transaction policy; this skill places the transaction |
| `database` | Engine, schema or persistence approach is still open | Family entry point |
| `database-migrations` | A schema or data change must ship | Expand/contract, rehearsal and rollback |
| `backend-http-api` | The transport contract calls this layer | HTTP mechanics |
| `backend-background-work` | A worker or outbox relay shares the pool or repository | Job contract |
| `backend-resilience` | Timeouts, retries or pool saturation are the dominant risk | Resilience policy |
| `backend-testing` | The real-database or concurrency harness is missing | Test implementation |
| `security` | Credential handling, tenant isolation or data exposure crosses the seam | Security review |
| `reliability` | Failover, restore or an active incident is involved | Operational response |
| `nextjs-data-access` | The runtime is Next.js and its server-only/data-function rules apply | Framework-specific layer |

## External recommendations

None. The project's engine, driver and ORM documentation is authoritative for API behavior, and no external skill is required or bundled. First-party fallback: this skill, its references, and the relevant database or framework skill for implementation detail only.

## Sources

- PostgreSQL 19, *Transaction Isolation* and *Explicit Locking* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL 8.4 Reference Manual, *Transaction Isolation Levels* and *InnoDB Locking*, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html
- PgBouncer, *Features* (pooling modes), accessed 2026-12-07: https://www.pgbouncer.org/features.html
- Martin Fowler, *Repository* and *Unit of Work*, accessed 2026-12-07: https://martinfowler.com/eaaCatalog/repository.html
- The Twelve-Factor App, *IV. Backing services* and *VI. Processes*, accessed 2026-12-07: https://12factor.net/backing-services
- RFC 9110, *HTTP Semantics*, June 2022, section 9.2.2 (safe and idempotent methods), accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9110.html
- OWASP ASVS 5.0.0, published 2025-05-30, accessed 2026-12-07: https://owasp.org/www-project-application-security-verification-standard/
- OWASP API Security Top 10 2023, API1 and API3, accessed 2026-12-07: https://owasp.org/API-Security/editions/2023/en/0x11-t10/
- Google SRE Book, *Handling Overload* and *Addressing Cascading Failures*, accessed 2026-12-07: https://sre.google/sre-book/handling-overload/
- Martin Kleppmann, *Designing Data-Intensive Applications* (2017), for replication lag and read-your-writes terminology.

## Reference map

| File | Load when |
|---|---|
| [Implementation patterns](references/implementation.md) | Designing repositories, unit of work, client lifecycle, projections, ORM containment, read/write routing and migration order |
| [Failure modes](references/failure-modes.md) | Diagnosing pool exhaustion, leaks, transaction gaps, entity leakage, N+1, stale replicas and deploy-order breaks |
| [Sources and version notes](references/sources.md) | Confirming a pool, isolation, pooler or ORM claim against the installed versions and topology |

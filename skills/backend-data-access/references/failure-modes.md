# Data-access failure modes

## When to load this reference

Load when the persistence seam is failing or suspected: connection limits, pool wait, a transaction that never commits, partial writes, entity leakage, N+1 queries, stale replica reads or a migration that broke a deploy. Load it to diagnose and choose a regression test.

## 1. Triage

Establish the **runtime** (long-lived, container, serverless, edge, worker), the **engine/driver/ORM versions**, the **topology** (primary, replicas, pooler mode), the **pool settings** and the **affected path**. Then determine whether the failure is active: data corruption or cross-tenant exposure first, availability second, performance third.

Contain before refactoring:

- stop the leaking path or worker;
- lower concurrency or the per-instance pool to protect the database;
- preserve connection counts, pool wait, transaction duration and error codes;
- do not print connection strings, tokens or full rows.

## 2. Connection and pool failures

| Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|
| `too many connections` at peak | Pool × instances + workers exceeds the server limit | Reduce per-instance pool, add/fix the pooler, cap instances | Compute and test the shared budget |
| Pool wait time grows, database CPU low | Connections checked out but not released | Find the path missing release/rollback; add checkout timeout | Use structured `try/finally`; test failure paths |
| Connections grow across hot reload | A new pool per module reload | Reuse a global slot in development | Module-scoped singleton |
| Serverless exhausts connections | Many short-lived instances, each with a pool | External pooler or HTTP driver; smaller pool | Model the provider concurrency |
| Idle-in-transaction sessions | Transaction opened but not committed/rolled back | Set `idle_in_transaction_session_timeout`; fix the owner | One commit/rollback at the boundary |
| Pooler rejects a feature | Transaction pooling drops session state or prepared statements | Use session pooling or remove the session dependency | Test through the real topology |
| Timeout is shorter than the work | Statement/connect timeout too aggressive | Raise only after measuring; optimize the query | Budget per operation, not one global guess |

Do not raise the pool limit as the first fix. The database limit is shared by every deployable; a larger pool can turn a slow query into a total outage.

## 3. Transaction and unit-of-work failures

| Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|
| One write committed, the other missing | Two separate transactions or two connections | Repair the missing side; reconcile | One unit of work and one handle |
| Transaction never commits | Missing `await`, swallowed error, early return | Roll back, release, add finally | Explicit boundary and test |
| Second transaction inside the first | Repository opens its own transaction | Merge into one boundary or use a deliberate savepoint | Pass the handle; document nested behavior |
| Read inside a transaction misses a write | Read used a different connection | Use the same handle | No second connection inside the unit of work |
| Locks held during provider call | External I/O inside the transaction | Let it time out; move call out | Outbox or post-commit job |
| Retry reuses stale entities | Retry after rollback with the old object graph | Reload in the new transaction | Retry the whole unit of work |
| Commit error ignored | Driver/driver-pool error swallowed | Surface a typed failure; check state | No empty catch; log correlation ID |

## 4. ORM and projection failures

| Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|
| Lazy-load error after response | Entity escaped the session | Map to a DTO before return | Repository returns DTO only |
| Internal column in the API | `SELECT *` or full entity serialized | Remove the field, rotate if sensitive | Explicit projection and DTO |
| Cyclic JSON | Bidirectional entity relations serialized | Map a flat DTO | No entity in transport |
| N+1 queries | Lazy relations in a loop | Batch/join; preload what the DTO needs | Query-count assertion |
| Huge response | Unbounded list or broad columns | Add a limit, pagination and projection | Reject missing limit |
| Date/decimal renders wrong | Driver object crossed the boundary | Convert to ISO string / minor units | Serialization test |
| Unexpected cascade delete | ORM cascade behavior assumed | Restore from backup; contain | Explicit cascade test and schema review |
| Error text leaks schema | Driver error returned raw | Translate at the seam; redact logs | Typed data errors |

## 5. Read/write split failures

| Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|
| Caller cannot see own write | Read routed to a lagging replica | Route to primary or make the session sticky | Read-your-writes test |
| Permission check uses stale data | Authorization read from a replica | Recheck on primary; audit access | Security reads go to primary |
| Replica lag spikes during backfill | Bulk writes overwhelm replay | Throttle backfill; pause reads or fall back | Lag budget and alert |
| Read after failover fails | Connection string pinned to an old primary | Use the managed endpoint/failover mechanism | Failover rehearsal |
| Report sees inconsistent tables | Multiple reads at different snapshots | One read-only transaction or a single query | Snapshot requirement stated |

## 6. Migration and deploy-order failures

| Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|
| New code reads a missing column | Code deployed before expand | Roll back code or apply expand immediately | Ordered pipeline: expand then deploy |
| Old code errors after contract | Column dropped while old instances run | Restore column or roll back; wait one cycle | Expand/contract with compatibility window |
| Backfill overwrites newer writes | Non-idempotent or stale snapshot | Stop, reconcile by key, rerun idempotently | Batched resumable backfill with a version guard |
| Constraint add fails on existing rows | Data not cleaned first | Fix data, then validate | Deduplicate/backfill before constraint |
| DDL partially applied | Engine does not roll back DDL | Forward-repair migration, not hand-editing | Check transactionality; rehearse |
| Migration history diverges | Edited an applied migration | Reconcile history; never edit applied files | Immutable migrations; checksums |

Detailed rehearsal and rollback belong to `database-migrations`. This skill's rule is simpler: every repository version must work with the schema shape that is live at that moment.

## 7. Security failures at the seam

| Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|
| Cross-tenant read | Query filtered after fetch or trusted input | Contain, audit, notify; fix predicate | Owner/tenant filter inside the query as defense in depth; the policy decision stays at the application edge |
| Mass assignment | Request object passed into repository | Whitelist fields and map explicitly | Explicit input type |
| SQL injection | Identifier or value concatenated | Block path; review logs; parameterize | Parameterized values, allowlisted identifiers |
| Secret in client bundle | Data module re-exported through a shared barrel | Rotate; move behind server-only | Boundary check in build |
| Full row in logs | Logging bound parameters or entity | Purge/rotate if sensitive | Log identifiers and durations only |
| App role is schema owner | Shared superuser credentials | Split roles and rotate | Least-privilege application role |

## 8. Reporting

Report the runtime and versions, pool budget and observed connection count, transaction owner, the failing query or repository function, the repair performed and the tests added. State what was not exercised. Do not claim a pool size, an isolation guarantee or a replica behavior that was not measured.

## Sources

- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-07: https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL 8.4 Reference Manual, *Deadlocks in InnoDB*, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks.html
- PgBouncer, *Features*, accessed 2026-12-07: https://www.pgbouncer.org/features.html
- RFC 9110, *HTTP Semantics*, June 2022, section 9.2.2, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9110.html
- OWASP API Security Top 10 2023, API1 and API3, accessed 2026-12-07: https://owasp.org/API-Security/editions/2023/en/0x11-t10/
- Google SRE Book, *Handling Overload* and *Addressing Cascading Failures*, accessed 2026-12-07: https://sre.google/sre-book/handling-overload/

---
name: postgresql-concurrency
description: "Use when PostgreSQL transactions contend: choosing an isolation level, preventing lost updates or write skew, picking row or table lock modes, designing a SKIP LOCKED queue, diagnosing deadlocks and blocking chains, setting lock and idle timeouts, or keeping long transactions from holding back vacuum."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: postgresql
  category: data-persistence
  kind: capability
---

# PostgreSQL concurrency

## Purpose and activation

Own PostgreSQL concurrency semantics: how MVCC snapshots and tuple versions behave, which isolation level prevents which anomaly, how row and table locks are acquired, how deadlocks form and are retried, and how long transactions hold back vacuum. The deliverable is a transaction and locking design that preserves a stated invariant under real concurrent interleavings.

Activate when:

- two workers dequeue the same job, or `SELECT ... FOR UPDATE SKIP LOCKED` returns nothing while the queue looks full;
- `deadlock detected` appears between multi-row updates, or one session blocks another indefinitely;
- a booking or balance invariant must survive two simultaneous writers;
- the choice between read committed, repeatable read and serializable is disputed;
- `pg_stat_activity` shows sessions `idle in transaction`, and autovacuum cannot keep up;
- a migration's `ACCESS EXCLUSIVE` lock queues behind a long report and stalls new queries;
- retries on `40001` or `40P01` duplicate a side effect or amplify load.

Do not activate for a single slow query with no contention, schema design alone, or generic cross-engine transaction policy.

## When not to use

| Concern | Use instead |
|---|---|
| Generic transaction boundaries, outbox, cross-engine retry classification | `database-transactions` (planned) |
| Query plan, index choice, statistics or pagination without contention | `postgresql-queries` |
| Table design, keys, constraints, index definitions, partitioning | `postgresql-schema` |
| Autovacuum configuration, bloat, wraparound, `VACUUM FULL` scheduling | `postgresql-operations` |
| HTTP timeouts, circuit breakers, request-level retries | `backend-resilience` |
| ORM session scope, unit of work and connection lifecycle | `backend-data-access` and the detected ORM skill |
| Replica lag, failover, backup and recovery | `postgresql-operations` |
| Queue semantics after replacing the database queue with a broker | `message-queues` (planned) |
| Role grants, row-level security or connection authentication | `postgresql-security` |

## Project discovery

Record evidence before choosing a mechanism. The invariant, not the symptom, drives the design.

| Area | Evidence to collect |
|---|---|
| Version and settings | `SHOW server_version;`, `default_transaction_isolation`, `deadlock_timeout`, `lock_timeout`, `statement_timeout`, `idle_in_transaction_session_timeout`, `idle_session_timeout`, `max_prepared_transactions`. |
| Topology | Primary and replicas, pooler mode, transaction versus session pooling, connection reuse, application instance count. |
| Invariant | The condition that must never be false, and the two concurrent histories that could break it. |
| Code path | Where the transaction opens and commits, isolation level, ORM lock modes, retries, side effects and external calls inside the transaction. |
| Current locks | `pg_locks`, `pg_stat_activity` state and wait events, `pg_blocking_pids`, recent deadlock logs. |
| Workload | Read/write ratio, hot rows, transaction duration, queue claim rate, batch jobs, reporting queries. |
| Vacuum horizon | Oldest `backend_xmin`, replication slots, prepared transactions, `idle in transaction` sessions, autovacuum activity. |
| Acceptance | A concurrent test that would fail today and pass after the change, plus a bound on lock wait and retries. |

Version gates: `idle_session_timeout` is PostgreSQL 14 and later, `transaction_timeout` is 17 and later; `SKIP LOCKED`, `FOR NO KEY UPDATE` and partitioning lock behavior differ by release. Confirm the clause exists on the target major before recommending it.

## Workflow

1. **State the invariant and the breaking interleaving.** Write both concurrent histories explicitly. "Balance never negative" and "a slot has one booking" produce different mechanisms.
2. **Discover version, settings and topology.** Record isolation default, timeout values, pooler mode and server major.
3. **Inspect the current transaction.** Locate boundaries, lock modes, retry loops, ORM behavior and any network call or user think-time inside the transaction.
4. **Choose the weakest sufficient mechanism.** Prefer a database-enforced guard over a read-then-write check, and a row lock over serializable, and serializable over a global advisory lock.
5. **Fix lock order.** Define a deterministic order for multi-row updates, or collapse them into one statement. Document the order where it cannot be avoided.
6. **Bound the wait.** Set `lock_timeout`, `statement_timeout` and `idle_in_transaction_session_timeout` for the workload. Use `SET LOCAL` so the setting does not leak through a pooler.
7. **Design the retry.** Retry `40001` and `40P01` only, re-run the whole transaction, cap attempts with exponential backoff and jitter, and make side effects idempotent.
8. **Test interleavings.** Use two or more real sessions with barriers. Assert the final state, force a deadlock and a serialization failure, and count retries and duplicate effects.
9. **Check vacuum impact.** Confirm no long transaction, slot or prepared transaction retains an old xmin; add monitoring for the horizon and lock waits.
10. **Report.** Isolation level, lock modes, order, timeouts, retry policy, test evidence and residual risk. Return changes; do not apply destructive intervention unilaterally.

### Mechanism selection

| Need | Weakest mechanism | Caveat |
|---|---|---|
| Prevent a lost update on one row | Atomic conditional `UPDATE ... WHERE version = $1` | Caller must treat zero rows as a conflict and retry or report. |
| Serialize a short read-modify-write | `SELECT ... FOR UPDATE` on the specific row | Holds a lock until commit; must use an indexed predicate. |
| Protect a parent key from deletion or key change | `FOR KEY SHARE` (often implicit via foreign key) | Conflicts with `FOR UPDATE`, so parent updates can block FK checks. |
| Prevent write skew across rows | `SERIALIZABLE` with SSI, or a conflict row/constraint | Expect `40001`; retry the whole transaction. |
| Claim jobs without blocking workers | `FOR UPDATE SKIP LOCKED` with `LIMIT` | Visibility is intentionally incomplete; fairness is not guaranteed. |
| Single global operation across instances | Transaction-scoped advisory lock | Session-scoped locks leak on pooled connections. |
| Duplicate creation | Unique constraint | The database picks the winner; translate the violation. |

### Isolation summary

| Level | Snapshot | Prevents | Still allows |
|---|---|---|---|
| Read committed | New snapshot per statement | Dirty reads | Nonrepeatable reads, phantoms, lost updates, write skew |
| Repeatable read | One snapshot per transaction | Nonrepeatable reads, phantoms; concurrent update becomes `40001` | Write skew |
| Serializable | SSI over a transaction snapshot | Write skew and serialization anomalies | `40001` under contention; retry required |

PostgreSQL's repeatable read is stronger than the SQL standard's minimum and differs from some other engines. Do not import another database's anomaly table; see [isolation](references/isolation.md).

## Correctness, security, performance and operability

### Correctness

- The invariant has one enforcement point, backed by a constraint or a lock that the database actually honors.
- A row lock does not prevent write skew. If the rule spans rows, use serializable, a conflict row or a constraint.
- A retried transaction starts from a fresh read. Never reuse entities or decisions loaded before an abort.
- The transaction body is idempotent or guarded by a unique key; a serialization failure must not duplicate an external effect.
- `READ ONLY` does not mean lock-free, and `DEFERRABLE` read-only serializable transactions can wait for a safe snapshot.

### Security

- Do not grant broad `pg_signal_backend` or superuser access just to clear locks. Terminating another session is a privileged, destructive action.
- Lock and query monitoring exposes SQL text, role names and application identifiers; restrict access and redact before sharing.
- An advisory lock key is not an authorization mechanism. Any role that can call the function can take the lock; scope privileges deliberately.
- Row-level security predicates interact with locking and `SKIP LOCKED`; verify that a worker cannot see or claim rows outside its tenant.
- Keep credentials and connection strings out of diagnostic output and lock reports.

### Performance

- Short transactions are the primary concurrency control. Move network calls, file writes and user think-time outside the transaction.
- Lock the fewest rows: an unindexed `FOR UPDATE` predicate can lock a large fraction of a table and increase deadlock probability.
- `SKIP LOCKED` improves throughput but weakens visibility and fairness. Measure claim latency and empty claims, not only throughput.
- Serializable and `FOR UPDATE` reduce concurrency by design. Measure wait time and retry rate before widening their scope.
- A long report holds a snapshot and can block vacuum; run it on a replica or with a bounded statement timeout where acceptable.

### Operability

- Set `lock_timeout` below `statement_timeout`, and set `idle_in_transaction_session_timeout` for every pooled application role. A blocked queue can stall all later queries.
- Monitor `pg_locks`, `pg_stat_activity.wait_event_type`, `pg_blocking_pids`, deadlock counts and the oldest xmin.
- Log lock waits above a threshold with `log_lock_waits`; keep `deadlock_timeout` short enough to detect but not so short that it adds overhead.
- Any `pg_terminate_backend`, `pg_cancel_backend`, `VACUUM FULL` or `REINDEX` on a live system needs approval, a named target and a blast-radius statement.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| `idle in transaction` | Session holds snapshot and locks; vacuum lags | Set the timeout, find the leaked code path, roll back and fix the boundary. |
| Write skew | Both transactions commit despite a cross-row rule | Use serializable, a conflict row or a constraint; add a concurrent test. |
| Unindexed `FOR UPDATE` | Many rows locked, deadlocks rise | Add the predicate index; lock by primary key or a narrow key set. |
| Inconsistent lock order | Deadlocks between two multi-row updates | Standardize order or use one statement; retry `40P01`. |
| Duplicate retry effect | Two charges, emails or events after `40001` | Make the transaction idempotent; add a unique key or outbox. |
| Long report blocks DDL | `ACCESS EXCLUSIVE` waits and queues new queries | Set `lock_timeout`; cancel the report or run it on a replica; retry the DDL later. |
| `SKIP LOCKED` starvation | Workers see an inconsistent queue and some rows wait forever | Bound claims, use a visible `run_at`, monitor empty claims; accept fairness limits. |
| Advisory lock leak | Lock survives on a pooled connection | Prefer transaction-scoped locks; release on every path; reset session state on release. |
| Orphaned prepared transaction | Locks and xmin held indefinitely | Monitor `pg_prepared_xacts`; resolve with the owner; keep `max_prepared_transactions` deliberate. |
| Retry storm | Immediate retries amplify contention | Cap attempts, add jitter, shed load and surface a terminal error. |
| Blanket termination | All blockers killed, in-flight work lost | Refuse; identify blockers and intervene on named sessions with approval. |

Recovery order: stop the harmful transaction, preserve `pg_stat_activity`, `pg_locks` and logs, identify the blocker chain, then fix the boundary or lock order. Do not terminate sessions as the first response.

## Verification and completion criteria

- **Interleaving test:** two real sessions run the breaking history; the invariant holds after the change and the test fails on the old code.
- **Serialization and deadlock:** force `40001` and `40P01`; assert the retry succeeds within the cap and no side effect duplicates.
- **Lock scope:** show the predicate uses an index and the number of locked rows is bounded.
- **Timeouts:** prove the session fails with a timeout rather than waiting forever; confirm settings do not leak through the pooler.
- **Vacuum:** no test session remains `idle in transaction`; the oldest xmin is not held by an abandoned transaction, slot or prepared transaction.
- **Evidence:** record the server major, isolation level, lock modes, timeout values, concurrency count and observed results. Never claim an unrun test passed.

Complete when the breaking interleaving is reproduced, the chosen mechanism prevents it, timeouts and retries are exercised under concurrency, vacuum impact is checked, and residual deadlock or write-skew paths are documented.

## Related first-party skills

Load only what the task needs. Batch siblings are ready; planned cross-domain skills are marked.

| Skill | Load when | Boundary |
|---|---|---|
| `postgresql` | Version, provider or shared rules are unresolved | Family entry point |
| `postgresql-queries` | A statement is slow without contention or a lock waits on a bad plan | Plans and indexes |
| `postgresql-schema` | The fix needs an index, unique constraint, exclusion constraint or partition | Schema and DDL |
| `postgresql-operations` | Vacuum, bloat, wraparound or xmin horizon is the dominant risk | Maintenance and capacity |
| `postgresql-security` | RLS, grants or privileged lock intervention is involved | Roles and policy |
| `database-transactions` (planned) | Cross-engine transaction boundary, outbox or retry policy is needed | Generic policy; this skill owns PostgreSQL semantics |
| `backend-business-logic` | The use-case invariant and idempotency record must be designed | Business boundary |
| `backend-data-access` | ORM session scope, pooler behavior or unit of work is the question | Persistence seam |
| `backend-resilience` | The retry budget spans HTTP, jobs and the database | End-to-end resilience |
| `message-queues` (planned) | The database queue is being replaced by a broker | Queue architecture |

## External recommendations

None. Concurrency behavior must be verified on the installed PostgreSQL major and the actual pooler; no external skill, extension or tuning pack is required or bundled. First-party fallback is this skill and the PostgreSQL 19 documentation below.

## Sources

- PostgreSQL 19, *Concurrency Control* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/mvcc.html
- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-07: https://www.postgresql.org/docs/19/transaction-iso.html
- PostgreSQL 19, *Explicit Locking*, accessed 2026-12-07: https://www.postgresql.org/docs/19/explicit-locking.html
- PostgreSQL 19, *SELECT* locking clause, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-select.html
- PostgreSQL 19, *Routine Vacuuming*, accessed 2026-12-07: https://www.postgresql.org/docs/19/routine-vacuuming.html
- PostgreSQL 19, *Client Connection Defaults* — timeouts, accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-client.html
- PostgreSQL 19, *Lock Management* — `deadlock_timeout`, accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-locks.html
- PostgreSQL 19, *Monitoring Database Activity*, accessed 2026-12-07: https://www.postgresql.org/docs/19/monitoring-stats.html

## Reference map

| File | Load when |
|---|---|
| [MVCC and vacuum contract](references/mvcc.md) | Tuple visibility, snapshots, HOT updates, dead tuples and xmin horizons |
| [Isolation and anomalies](references/isolation.md) | Choosing a level, anomaly-by-isolation table, serializable retries and write skew |
| [Locking](references/locking.md) | Row and table lock modes, compatibility, `SKIP LOCKED`, advisory locks |
| [Deadlocks](references/deadlocks.md) | Formation, detection, lock ordering, retry loops and diagnosis |
| [Monitoring](references/monitoring.md) | `pg_locks`, `pg_stat_activity`, blocking chains, timeouts and logging |
| [Failure modes](references/failure-modes.md) | Idle transactions, bloat, prepared transactions and recovery |
| [Sources and version notes](references/sources.md) | Confirming a clause, timeout or behavior against the installed major |

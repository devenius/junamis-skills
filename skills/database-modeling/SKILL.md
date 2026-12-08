---
name: database-modeling
description: "Use when shaping durable data before DDL is written: enumerating entities, candidate keys and relationships; making nullability, type, unit and time-zone semantics explicit; mapping business invariants to constraints; deciding tenancy, ownership and referential actions; and choosing deliberate normalization or denormalization. Produces a logical model whose rules the database enforces against concurrent writers, then hands engine translation and rollout to the engine and migration skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: database
  category: data-persistence
  kind: capability
---

# Database modeling

## Purpose and activation

Own the durable shape of the data: entities, candidate keys, relationships, nullability, types, constraints, ownership and the normalization decision. The outcome is a logical model in which every stated invariant has an enforcement mechanism that survives concurrent writers, plus an explicit translation target for the engine.

Activate when:

- modeling new entities, keys, relationships, invitations, memberships or lifecycle states;
- reviewing an existing schema for ambiguous timestamps, mismatched totals, orphan rows or duplicate active records;
- deciding whether a derived value belongs in a column or in a query;
- choosing tenant-scoped keys and uniqueness rules;
- deciding `NULL` versus sentinel, enum versus lookup table, or which exact numeric type holds money;
- translating a logical model into engine-specific DDL and needing the invariant list first.

Do not activate for a single slow query, a live rollout sequence, or transaction isolation; those are separate capabilities even when they touch the same tables.

## When not to use

| Concern | Use instead |
|---|---|
| Rename, drop, retype or `NOT NULL` on a live table | `database-migrations` |
| A query is slow, an index is missing, or a plan regressed | `database-performance` |
| Two writes must be atomic, or isolation and retries are disputed | `database-transactions` |
| Roles, grants, row-level security or tenant enforcement | `database-security` |
| Backup, restore, replication or failover | `database-reliability` |
| Engine physical DDL, partitioning, index internals | `postgresql-schema`; `mysql-schema`, `sqlite-design`, `mongodb-modeling` (planned) |
| A single dialect expression or statement shape | `sql` (planned) |
| ORM mapping mechanics or migration-tool behavior | the detected ORM skill (`prisma-schema`, `drizzle-schema`) |

## Project discovery

Read the catalog, not the ORM model or a wiki diagram. Record what is observed and what is assumed.

| Area | Evidence to collect |
|---|---|
| Engine, driver, extensions | Engine and major/minor, driver or ORM version, extensions or compatibility mode; version query output. |
| Existing objects | Tables, columns, types, nullability, primary/unique/check/foreign keys, indexes, comments. |
| Data reality | Row estimates, null counts, distinct counts, duplicate candidates, orphan candidates, sample values. |
| Invariants | Rules stated by the product owner or encoded in application code; which are "never" and which are "usually". |
| Lifecycle | States, transitions, soft deletes, validity ranges, retention, audit and legal hold. |
| Tenancy | Tenant key, ownership chain, whether every child row carries the tenant key. |
| Writers | Every code path that inserts or updates each entity, including jobs and imports. |
| Conventions | Naming, identifier strategy, timestamp policy, money units, enum style, schema layout. |
| Acceptance | The bad row that must fail, the tenant boundary that must hold, the read path that must stay bounded. |

Engine-neutral discovery first, then the engine catalog. PostgreSQL: `pg_class`, `pg_attribute`, `pg_constraint`, `pg_index`, `pg_get_constraintdef()`. MySQL: `information_schema.COLUMNS`, `TABLE_CONSTRAINTS`, `KEY_COLUMN_USAGE`, `CHECK_CONSTRAINTS`, `SHOW CREATE TABLE`. SQLite: `sqlite_schema`, `PRAGMA table_info`, `PRAGMA foreign_key_list`, `PRAGMA index_list`. MongoDB: `listCollections` with `validator`, sample documents and index stats.

If the live schema and the migration history disagree, stop and resolve the drift before designing more.

## Workflow

1. **Collect rules in plain language.** Enumerate the statements that must never be false. Separate hard invariants from preferences and reporting conventions.
2. **Classify each invariant.** Row-local, cross-row in one table, cross-table, or temporal. The class determines where it can be enforced; see the ladder below.
3. **Name entities and candidate keys.** Give each entity one canonical name and one primary identifier. Justify every candidate key with the business fact that makes it unique.
4. **Draw relationships and cardinalities.** Resolve many-to-many links with an explicit join entity when the link carries attributes, lifecycle or tenancy.
5. **Choose nullability and types.** State the meaning of absence per column, the unit and precision of every number, and the time-zone policy for every instant.
6. **Place each invariant at the strongest practical point.** Prefer declarative constraints. Use a trigger only for a rule the engine cannot express, and document its concurrency behavior.
7. **Start normalized; denormalize deliberately.** Name the measured read path, the single writer of the duplicate, the refresh mechanism, the staleness tolerance and the reconciliation query.
8. **Define referential actions per relationship.** Choose restrict, cascade, set null or soft delete from the business meaning, not from cleanup convenience.
9. **Translate to the engine.** Produce DDL or a mapping for the detected engine; gate every type, constraint form and deferrability claim on the installed version.
10. **Verify with adversarial fixtures.** Insert rows that should fail and rows that should succeed; check tenancy on every key and unique constraint.
11. **Hand off.** Give the model, the invariant-to-mechanism mapping, rejected alternatives, open questions, and any rule left application-enforced. Hand breaking changes to `database-migrations` with a rollout note.

### Enforcement ladder

| Invariant class | First choice | Then | Residual risk |
|---|---|---|---|
| Value shape, unit, range | Type plus `NOT NULL` | `CHECK` | `CHECK` passes on `NULL`; combine with `NOT NULL`. |
| Unique business key | `UNIQUE` / primary key | Partial or filtered unique index | Multiple `NULL`s are allowed by default in many engines. |
| Parent exists | Foreign key | Deferrable foreign key | Referencing column may be unindexed. |
| Child lifecycle | Foreign key with explicit action | Soft delete plus application rule | Cascade can erase audit or financial history. |
| One active record per owner | Partial unique index | Conflict row plus transaction | Check-then-insert races without the constraint. |
| Non-overlapping periods | Exclusion constraint (where supported) | Conflict row or serialized transaction | Half-open interval boundaries must be stated. |
| Cross-row aggregate rule | Materialized conflict row | Serializable transaction or trigger | A row lock alone cannot protect it. |
| Genuinely unenforceable | Documented application check | Reconciliation job and alert | The race is accepted explicitly, not hidden. |

### Keys and identity

| Decision | Default | Qualify |
|---|---|---|
| Surrogate primary key | `bigint` identity, or time-ordered UUID where distributed generation is required | Random UUIDv4 as a clustered key harms insert locality. |
| Natural key | Only when stable, short and truly unique | Business values change; cascading key updates are expensive. |
| External identifier | Separate column with its own unique constraint | Never let an external system own the internal key. |
| Tenant-scoped uniqueness | `UNIQUE (tenant_id, business_key)` | A global `UNIQUE (email)` leaks and collides across tenants. |
| Composite key | Join tables and strict parent-child rows | Wide keys propagate into every secondary index. |
| Soft delete | `deleted_at` plus partial uniqueness for live rows | A plain unique constraint blocks re-creating a deleted record. |

### Normalize or denormalize

| Signal | Prefer | Required note |
|---|---|---|
| Write-heavy, correctness-critical | Normalized | Duplication needs an owner. |
| A measured read joins many tables for one screen | Deliberate denormalization | Name the read path, its percentile target and staleness tolerance. |
| Totals or counts disagree with detail rows | Derive, or maintain with one writer | Add a reconciliation query and an alert. |
| Reporting scan competes with OLTP | Separate read model or materialized view | State refresh lag and rebuild cost. |
| "We may need it later" | Normalize | Speculative columns become unowned data. |

BCNF is a diagnostic, not a score. A rule that produces five joins for one hot screen is a trade-off to document, not a failure.

## Correctness, security, performance and operations

### Correctness

- Every hard invariant has exactly one enforcement point. If application code also checks it, the database constraint remains authoritative and the code handles the violation.
- `NULL` means unknown or not applicable, never "empty", "zero" or "deleted". Do not mix sentinels and nulls in one column.
- Money uses exact numeric or integer minor units with a stated currency; never floating point. Instants use a zone-aware type and one storage policy; dates use a date type.
- Timestamps have an owner: application, database default or trigger. `created_at` is immutable; `updated_at` changes through one mechanism.
- Validity ranges use half-open intervals `[valid_from, valid_to)` so adjacent periods neither overlap nor leave gaps.
- A foreign key does not index the referencing side in PostgreSQL or SQLite; verify the engine's behavior and add the index when parent changes would scan.
- A unique constraint treats `NULL`s according to the engine default. Decide explicitly whether nulls may duplicate.
- Denormalized values have a named writer and a reconciliation path. Two writers are a defect.

### Security

- The schema owner is not the application role. Modeling names the owner and the tenant key; role design belongs to `database-security`.
- Every tenant-owned table carries the tenant key, and every unique constraint and reference that must not cross tenants includes it.
- Sensitive columns are identified at modeling time so encryption, masking and retention can be designed around them.

### Performance

- The model must support the top access paths without unbounded fan-out. Check cardinality and expected row counts per screen.
- Deliberate duplication is accepted only for a measured read path, and its write cost is stated.
- Avoid optional columns that force every query to branch; split a state machine into explicit states where impossible combinations must not exist.
- Hand plan and index tuning to `database-performance`; this capability only ensures the shape can be queried efficiently.

### Operations

- Naming is an operational interface: one canonical term per concept, stable column names, comments where meaning is not obvious.
- Retention, archival and legal hold are modeled, not left to ad hoc deletes.
- Any breaking model change is handed to `database-migrations` as expand/contract; never bundle a rename or retype into "modeling".
- Version-dependent advice: identity columns, generated columns, exclusion constraints, partial indexes, deferrable constraints, `NULLS NOT DISTINCT`, strict tables and document validation differ by engine and version. Verify on the target before recommending.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Uniqueness only in application code | Two concurrent requests both pass the check | Add the database constraint, translate the violation, then backfill duplicates. |
| Tenant key omitted from a key | Cross-tenant collision or reference | Rebuild the key with the tenant column; audit every constraint. |
| Blanket cascade delete | Financial or audit history disappears | Replace with restrict or soft delete; require approval for destructive cleanup. |
| Denormalized copy with no owner | Totals, counts or statuses drift | Name one writer and a reconciliation query, or derive the value. |
| Nullable column as a state machine | Impossible combinations become representable | Add checks or split states into explicit rows. |
| Lossy type choice | Rounded money, ambiguous instants, truncated identifiers, case-insensitive collisions | Choose an exact type and explicit collation; migrate with a verified plan. |
| Over-normalization | Five joins for one hot screen | Document the trade-off; denormalize only with evidence. |
| Soft delete versus uniqueness | Recreating a deleted record fails | Use a partial unique index on live rows only. |
| Polymorphic reference | No foreign key can enforce the target | Model each target explicitly, or accept and document the orphan risk. |
| Destructive model change | Dropped column or narrowed type loses data | Stop; require a backup, approval and an expand/contract path. |

Recovery: preserve the observed DDL and the failing row, correct the model, and re-run the adversarial fixture. If the data or catalog cannot be inspected, report `blocked` and name the missing evidence rather than inventing cardinalities.

## Verification and completion criteria

The model is ready when:

- every stated invariant appears in an invariant-to-mechanism table with its enforcement point;
- adversarial fixtures reject duplicate active rows, negative quantities, orphans, overlapping periods and cross-tenant references, and accept legitimate neighbours;
- tenant scoping is checked on every key, unique constraint and reference;
- null, unit, precision, time-zone and collation semantics are explicit;
- each denormalized value has a writer, refresh path and reconciliation query;
- referential actions match business meaning and destructive paths have approval;
- the engine and version are recorded and every version-dependent form is gated;
- breaking changes are handed to `database-migrations` with rollout and rollback notes;
- no migration, DDL or fixture is reported as run unless it was actually run.

Fixture shape, adapted to the engine:

```text
-- expect failure
insert a second active membership for the same (tenant, user);
insert a child row whose tenant differs from its parent;
insert an order total that disagrees with its line items;
insert overlapping validity ranges for one entity;
-- expect success
insert the same business key in a different tenant;
re-create a soft-deleted record;
insert adjacent, non-overlapping validity ranges.
```

If no database copy is available, return the fixtures and expected outcomes as a test plan and mark execution `blocked`.

## Related first-party skills

Load only what the task needs; genuinely planned cross-domain IDs are marked `(planned)`.

| Skill | Load when | Boundary |
|---|---|---|
| `database` | The problem spans several persistence concerns | Family entry point and shared rules |
| `database-migrations` | Any breaking change, backfill or live rollout | Sequencing, rehearsal and rollback |
| `database-transactions` | An invariant spans statements or needs isolation | Atomicity and retry policy |
| `database-security` | Roles, RLS, tenancy enforcement or sensitive data | Access control around the model |
| `database-reliability` | Retention, backup or recovery affects the model | Durability and restore |
| `database-performance` | The read path needs measurement or indexes | Plan and index tuning |
| `postgresql-schema` | The target is PostgreSQL and DDL is next | Physical DDL and locks |
| `prisma-schema`, `drizzle-schema` | Mapping or migration-tool behavior matters | The database constraint stays authoritative |
| `mysql-schema`, `sqlite-design`, `mongodb-modeling` (planned) | The target is MySQL, SQLite or MongoDB | Engine-specific physical design |
| `sql` (planned) | A dialect expression is the question | Statement-level SQL |

## External recommendations

None. No external skill is required, bundled or enabled by default. An ORM or modeling tool's conventions are not a substitute for invariant analysis; official engine documentation and this capability are the first-party fallback.

## Sources

- PostgreSQL 19, *Constraints* (released 2026-11-19), accessed 2026-12-08: https://www.postgresql.org/docs/current/ddl-constraints.html
- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL 8.4 Reference Manual, *CHECK Constraints*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- SQLite, *Datatypes In SQLite* (page updated 2026-12-05), accessed 2026-12-08: https://sqlite.org/datatype3.html
- SQLite, *Foreign Key Support* (page updated 2026-12-05), accessed 2026-12-08: https://sqlite.org/foreignkeys.html
- SQLite, *Transaction* (page updated 2026-02-18), accessed 2026-12-08: https://sqlite.org/lang_transaction.html
- MongoDB, *Schema Validation*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/schema-validation/

## Reference map

- [Modeling decisions](references/modeling-decisions.md): load for invariant classification, key selection, nullability, temporal modeling and tenancy patterns.
- [Engine translation](references/engine-translation.md): load when turning the logical model into PostgreSQL, MySQL, SQLite or MongoDB definitions, including version caveats.
- [Verification fixtures](references/verification-fixtures.md): load when writing the adversarial rows and acceptance queries for a model review.
- [Failure modes](references/failure-modes.md): load when diagnosing drift, orphans, duplicate active records, cascade surprises or recovery.

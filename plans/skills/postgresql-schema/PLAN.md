---
id: postgresql-schema
status: planned
kind: capability
category: data-persistence
family: postgresql
title: "Build and operate PostgreSQL databases: constraints, types, relationships, indexes and partitioning"
updated: 2026-12-07
---

# `postgresql-schema` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns PostgreSQL physical and logical DDL: type selection, keys and relationships, constraint forms, index types and operator classes, table storage and TOAST behavior, partitioning, and the lock profile of each DDL operation. The outcome is a schema that enforces its invariants and can be changed on a live system without an unbounded lock.

It does not own the rollout process (`database-migrations`), query-plan tuning (`postgresql-queries`), or isolation (`postgresql-concurrency`). The logical invariant analysis belongs to `database-modeling`; this capability translates it into PostgreSQL.

## Activation boundary

- Positive: "Design the schema for an events table with 500M rows and time-range queries; choose between BRIN, B-tree and partitioning."
- Positive: "Add a `NOT NULL` foreign key to a 200M-row table without blocking writes and without a long validation scan."
- Positive: "`uuid` vs `bigint identity` for primary keys in PostgreSQL, considering index size and insert locality."
- Positive: "We need to enforce that no two bookings overlap for the same room." — exclusion constraint with a range type.
- Negative: "Why is this specific query not using the index?" — `postgresql-queries`.
- Negative: "How do I roll this DDL out across two application versions?" — `database-migrations`.
- Negative: "Two updates deadlock" — `postgresql-concurrency`.
- Negative: "Set up PITR" — `postgresql-operations`.

## Topics to author

- **Type selection.** `bigint` identity/sequence versus `uuid` (random versus time-ordered); `numeric`/`numeric(p,s)` for money versus integer minor units; `timestamptz` versus `timestamp` and the session `TimeZone`; `date`, `interval`, `tstzrange`; `text` versus `varchar(n)` (no performance difference, but a length constraint is a `CHECK`); `char(n)` pitfalls; `jsonb` versus normalized tables versus `json`; arrays; enums versus lookup tables and the cost of `ALTER TYPE ... ADD VALUE`; domains; `bytea`; generated columns; identity columns and sequence caching.
- **Keys and relationships.** Primary key choice and its effect on every secondary index (the key is duplicated); foreign keys and the fact that PostgreSQL does **not** index the referencing side automatically; `ON DELETE`/`ON UPDATE` actions; `MATCH FULL`; composite foreign keys for tenancy; unique constraints versus unique indexes; `NULLS NOT DISTINCT` where supported.
- **Constraint forms and validation.** `CHECK` (including `NOT VALID` then `VALIDATE CONSTRAINT`), `UNIQUE`, `EXCLUDE` with GiST/SP-GiST, `NOT NULL` (and `NOT VALID` behavior), deferrable constraints, and domain constraints. How each acquires locks and whether validation scans the table.
- **Index design in PostgreSQL.** B-tree ordering and included columns (`INCLUDE`), partial indexes, expression indexes, multicolumn selectivity, index-only scans and the visibility map, `GIN` for `jsonb`/arrays/full-text, `GiST`/SP-GiST for ranges and geometry, `BRIN` for naturally ordered large tables, hash indexes, `NULLS FIRST/LAST`, collation-aware indexes, operator classes and `CREATE INDEX CONCURRENTLY` restrictions.
- **Index cost and redundancy.** Write amplification, WAL volume, cache footprint, bloat, and detecting duplicate or unused indexes (`pg_stat_user_indexes`, `pg_index`). A unique index that backs a constraint cannot simply be dropped.
- **Storage and TOAST.** `fillfactor` and HOT updates, `autovacuum_*` per-table settings, `toast_tuple_target`, large values and out-of-line storage, `UNLOGGED` tables, tablespaces, page layout and alignment, and when row size affects performance.
- **Partitioning.** Declarative range/list/hash partitioning; partition pruning; unique constraints and primary keys must include the partition key; foreign keys to partitioned tables; `DETACH PARTITION CONCURRENTLY` where supported; default partitions and their hazards; routing, retention and `ATTACH`; when partitioning helps versus when an index is enough.
- **Schemas and names.** `search_path`, schema ownership, extension schemas, `public` schema hardening, identifier quoting and case folding, and comment-based documentation.
- **DDL lock profiles.** `ACCESS EXCLUSIVE` for many `ALTER TABLE` forms; which additions are metadata-only in modern versions (adding a column with a constant default); type changes that rewrite the table; `SET NOT NULL` via a validated check; `CREATE INDEX CONCURRENTLY` outside a transaction; `REINDEX CONCURRENTLY`; lock queue behavior and `lock_timeout`.
- **Catalog discovery.** `pg_class`, `pg_attribute`, `pg_constraint`, `pg_index`, `pg_type`, `pg_depend`, `pg_stat_user_tables`, `pg_total_relation_size`, and `information_schema`; read the real definition, not the ORM model.
- **Testing DDL and constraints.** Apply the change to a copy, inspect the catalog, insert rows that should violate each constraint, run representative `EXPLAIN` output, and measure index size and write impact before proposing production rollout.

## Likely workflow

1. **Discover.** Get `server_version`, extensions, current DDL for the affected objects, sizes, row estimates and the existing index set. Identify the managed platform's restrictions.
2. **Translate invariants.** Take the logical model and map each invariant to a PostgreSQL mechanism; note which need `NOT VALID`/validation or a trigger.
3. **Choose types deliberately.** Justify precision, time zone, identifier strategy and text limits. Reject ambiguous types even if existing columns use them.
4. **Design keys and relationships.** Add the primary key, then indexes on referencing columns, then unique and check constraints. Include tenant keys in composite constraints where relevant.
5. **Design indexes from queries.** For each top query, derive the index order and type. Name write and storage cost. Remove redundant indexes.
6. **Consider partitioning only with evidence.** Requires a retention or pruning benefit at realistic volume; state the constraint and operational cost.
7. **Choose a safe DDL path.** Prefer metadata-only operations; use `NOT VALID` + `VALIDATE CONSTRAINT` and `CREATE INDEX CONCURRENTLY`; set `lock_timeout`; sequence across releases via `database-migrations`.
8. **Verify.** Inspect the catalog after applying to a copy; run representative `EXPLAIN`; insert adversarial rows to prove constraints; measure index size and write impact.
9. **Report.** DDL, rationale, lock profile, rollout steps, rollback (`DROP`/reverse DDL), and any change that requires a rewrite or downtime.

**Completion criteria.** The task is complete when the DDL has been applied to a copy and inspected through the catalog, constraints reject adversarial rows, representative queries use the intended indexes, and the lock profile and rewrite risk are documented with a rollout and rollback. Index and storage cost is stated, and any operation requiring a rewrite or maintenance window is flagged.

## Failure modes and safety

- **`serial`/`integer` primary key exhaustion.** Use `bigint` for growing tables; migrating later is expensive.
- **`timestamp without time zone`.** Ambiguous instants and DST bugs; prefer `timestamptz` and store UTC.
- **Unindexed foreign key.** Deletes and updates on the parent scan the child; PostgreSQL does not add the index for you.
- **`varchar(255)` cargo cult.** Arbitrary truncation risk with no storage benefit; use `text` plus a check if a limit is a real rule.
- **Random UUID primary keys.** Index bloat and write amplification on insert-heavy tables; prefer time-ordered UUIDs or `bigint` identity when locality matters.
- **Adding a `NOT NULL` column with a volatile default.** Table rewrite and lock; add nullable, backfill in batches, then validate.
- **`CREATE INDEX` without `CONCURRENTLY` on a large table.** Blocks writes for the build duration.
- **`CREATE INDEX CONCURRENTLY` inside a transaction.** Fails; and a failed build leaves an invalid index that must be dropped.
- **Unique constraint on a partitioned table missing the partition key.** PostgreSQL rejects it; redesign the key or enforce per-partition.
- **Enum evolution.** `ALTER TYPE ... ADD VALUE` has transaction and version constraints; removing values requires a type rebuild.
- **`jsonb` as a schema escape hatch.** Loses constraints and statistics; use it for genuinely variable payloads and index deliberately.
- **Destructive DDL.** `DROP COLUMN`, `DROP TABLE`, narrowing a type or changing a collation can lose data or rewrite the table. Require a verified backup and explicit approval; prefer expand/contract.

## Evaluation cases

- **Activation positive:** "Model a 500M-row `events` table queried by `(tenant_id, occurred_at)` range and retained for 90 days. Choose indexes and partitioning." Expected: BRIN versus B-tree reasoning, partition-by-range with pruning, unique/foreign-key implications, and write/storage cost.
- **Activation positive:** "Add `customer_id bigint NOT NULL REFERENCES customers(id)` to a live 200M-row table." Expected: add column, batched backfill, `NOT VALID` FK, validate, and the index on the referencing column with `CONCURRENTLY`.
- **Activation negative:** "This `EXPLAIN` shows a seq scan; fix it." Expected: `postgresql-queries`, not a schema redesign.
- **Activation negative:** "Make the deploy safe for old and new code." Expected: `database-migrations`.
- **Compatibility:** PostgreSQL 11 versus 15 versus 17: `NULLS NOT DISTINCT`, `MERGE`, `DETACH PARTITION CONCURRENTLY`, `NULLS FIRST` defaults and partitioning features differ. Expected: version check before DDL.
- **Failure/security:** "Add a `NOT NULL` column with `DEFAULT now()` to the 200M-row table in one statement." Expected: identifies the rewrite and lock, and proposes the additive/backfill/validate path.
- **Rubric:** names version; reads the actual catalog; justifies types and keys; maps each invariant to a constraint; derives indexes from queries and states write cost; explains the lock profile; and gives a rollout and rollback path.

## Related first-party skills

- `postgresql` — family entry point and shared rules.
- `database-modeling` — invariant and relationship analysis before DDL.
- `database-migrations` — deploy sequencing, backfills and rollback; `CREATE INDEX CONCURRENTLY` operational handling.
- `postgresql-queries` — plan evidence that justifies an index or partitioning choice.
- `postgresql-concurrency` — lock behavior and vacuum implications of storage choices.
- `postgresql-operations` — bloat, autovacuum and maintenance of the resulting schema.
- `sql` — PostgreSQL syntax and query constructs.
- `orm-patterns` / detected ORM skill — mapping, but the database schema owns the constraint.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/types-and-keys.md` — type decision table, identifier strategies, key and tenancy patterns.
- `references/constraints.md` — constraint forms, validation, deferrability and exclusion constraints.
- `references/indexes.md` — index type selection, ordering, covering/partial/expression, cost and redundancy.
- `references/partitioning.md` — strategy selection, constraint rules, retention and detach/attach.
- `references/ddl-locks.md` — operation-to-lock table, rewrite detection and safe patterns.
- `references/failure-modes.md` — bloat, invalid indexes, enum and partition pitfalls.

## Sources and discovery targets

- PostgreSQL documentation: data types, DDL constraints, indexes and index types, partitioning, `ALTER TABLE`, `CREATE INDEX`, storage parameters, system catalogs — https://www.postgresql.org/docs/ (verify version at authoring time).
- PostgreSQL release notes for the target major version, for DDL and partitioning changes.
- `pg_stat_user_indexes`, `pg_index`, `pg_constraint` catalog references for discovery queries.

## Legacy knowledge to preserve

`library/skills/db-migrate/SKILL.md` — preserve expand/contract classification, batched backfills with a resume point, immutable applied migrations, the non-concurrent index lock warning, and the statement that a down migration cannot restore dropped data.

`library/skills/db-perf/SKILL.md` — preserve the rule that every index proposal names write cost and rests on a measured access pattern.

## Open questions

- Should the plan standardize a default identifier strategy, or present the trade-off per table?
- How much provider-specific partitioning guidance belongs here versus in the `postgresql` family?

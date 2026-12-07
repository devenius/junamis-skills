---
id: database-modeling
status: planned
kind: capability
category: data-persistence
family: database
title: "Design and operate data persistence systems: normalization, constraints, ownership and invariants"
updated: 2026-12-07
---

# `database-modeling` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the durable shape of the data: entities, keys, relationships, nullability, types, constraints, ownership, and the decision to normalize or deliberately denormalize. The output is a schema whose invariants are enforced by the database and can survive concurrent writers, not merely a diagram.

It does not own how a schema change is rolled out (`database-migrations`), how a query is tuned (`database-performance`), transaction isolation and retry policy (`database-transactions`), or engine-specific physical design such as PostgreSQL partitioning or InnoDB page layout (the engine capabilities). It states the logical model and the invariants; the engine capability translates them into physical DDL.

## Activation boundary

- Positive: "model projects, memberships and invitations; a user must not have two active memberships in the same tenant" — entities, keys and a uniqueness invariant.
- Positive: "review this schema; timestamps are ambiguous, totals disagree with line items, and deletes orphan rows" — constraint and ownership review.
- Positive: "should order totals be stored on the order or derived from line items?" — deliberate denormalization with an update path.
- Negative: "this query takes 4 seconds" — `database-performance`.
- Negative: "rename `user_name` to `display_name` without downtime" — `database-migrations`.
- Negative: "wrap these two writes in one transaction" — `database-transactions`.
- Negative: "tenant A can read tenant B's invoices" — `database-security` once the model already carries the tenant key.

## Topics to author

- **Invariants before tables.** Enumerate business rules in plain language, classify each as row-local, cross-row, cross-table or temporal, then choose the enforcement point: `NOT NULL`, `CHECK`, `UNIQUE`, foreign key, exclusion/partial unique constraint, trigger, deferred constraint, or an application check that accepts a race.
- **Keys.** Candidate keys and why they are unique; surrogate keys (identity/sequence, UUIDv4 vs time-ordered UUIDs, ULID) versus natural keys; composite keys; key stability when the business value changes; tenant-scoped uniqueness (`UNIQUE (tenant_id, email)` not `UNIQUE (email)`).
- **Normalization and denormalization.** 1NF–BCNF as a diagnostic, not a religion; when duplication is a deliberate read optimization; naming the single writer of each duplicated value and the reconciliation or trigger that keeps it correct; avoiding both update anomalies and join explosions.
- **Relationships and referential actions.** One-to-many, many-to-many with attributes, optional versus mandatory participation; `ON DELETE RESTRICT/CASCADE/SET NULL` chosen per relationship; soft delete and how it interacts with unique constraints and foreign keys; polymorphic references and why they defeat foreign keys.
- **Null semantics.** What "unknown" means per column; whether empty string, zero and `NULL` are being conflated; unique constraints and multiple `NULL`s; `NOT NULL` plus a sentinel versus a nullable column plus a check.
- **Types and domains.** Exact numeric for money, integer minor units, timestamp with time zone versus local time, date versus timestamp, intervals, enums versus lookup tables, JSON for genuinely schemaless payloads, binary versus text identifiers, collation and case sensitivity.
- **Temporal and audit columns.** `created_at`/`updated_at` ownership (application, trigger, or database default), validity ranges (`valid_from`/`valid_to`) and overlap prevention, soft-delete columns, actor attribution, and retention.
- **Ownership and naming.** Which role owns the schema, naming conventions, comments as documentation, one canonical place per concept, and avoiding synonyms such as `user`/`account`/`member` for different things.
- **Engine translation.** PostgreSQL domains, exclusion constraints, partial unique indexes and deferrable constraints; MySQL check-constraint enforcement and lack of deferred checks; SQLite type affinity and limited `ALTER TABLE`; MongoDB `$jsonSchema` validation, which is not a relational constraint.
- **Discovery queries.** Read the catalog rather than trusting documentation: table and column metadata, primary/foreign/unique/check constraints, indexes, nullability, row estimates, and the migration history.

## Likely workflow

1. **Collect the rules.** Interview or read the domain code to list invariants, lifecycle states, ownership and retention. Separate "must never happen" from "should usually happen".
2. **Discover the existing model.** Dump the real DDL or catalog metadata, list constraints and indexes, and identify the engine and version. Note where the current schema already encodes a rule implicitly.
3. **Model the entities and relationships.** Name entities, candidate keys and cardinalities. Resolve many-to-many relationships with an explicit join entity when they carry attributes or lifecycle.
4. **Place each invariant.** Choose the strongest enforceable location that does not create operational pain. Prefer declarative constraints; use triggers only for rules the engine cannot express, and document the trigger's concurrency behavior.
5. **Decide normalization.** Start normalized. Denormalize only for a measured read path, and write down the writer, the refresh mechanism and the staleness tolerance.
6. **Choose types and nullability.** Make units, precision, time zone and case sensitivity explicit. Reject ambiguous types even when they are the local convention.
7. **Design the migration path.** Hand breaking changes to `database-migrations` as expand/contract steps; do not smuggle a rename or type change into a "modeling" task.
8. **Verify with adversarial fixtures.** Insert rows that should fail — duplicate active membership, negative quantity, child without parent, overlapping validity, cross-tenant reference — and confirm each is rejected. Check that legitimate rows still succeed.
9. **Review the read/write paths.** Confirm the model supports the top access patterns without N+1 or unbounded fan-out; hand actual query tuning to `database-performance`.
10. **Report.** Provide the DDL or model, the invariant-to-constraint mapping, rejected alternatives, open questions and any rule that remains application-enforced.

**Completion criteria.** The task is complete when every stated invariant is mapped to an enforcement mechanism, adversarial fixtures reject the rows they should and accept the rows they should not, tenant scoping is checked on every key and unique constraint, and any breaking change is handed to `database-migrations` with a rollout and rollback note. No migration is executed as part of modeling, and unverified cardinalities or business rules are reported as assumptions.

## Failure modes and safety

- **Uniqueness enforced only in application code.** Two concurrent requests both pass the check. Fix with a database constraint and handle the resulting unique violation.
- **Tenant key omitted from a unique constraint or foreign key.** Cross-tenant collisions and references. Review every key for tenant scoping.
- **Cascade delete used as a convenience.** Deleting a parent silently removes financial or audit history. Require explicit approval and prefer restrict or soft delete for regulated data.
- **Denormalized copy with no owner.** Totals, counts and statuses drift. Name the writer and a reconciliation query before accepting the duplication.
- **Nullable column standing in for a state machine.** Impossible combinations become representable; add checks or split the state.
- **Type choices that lose information.** `FLOAT` for money, `TIMESTAMP` without zone semantics, truncated identifiers, case-insensitive collation hiding duplicate emails.
- **Over-normalization.** A rule that produces five joins for one screen; document the trade-off rather than declaring one style correct.
- **Destructive model change without a backup or rollback.** Stop and require both, or redesign as additive.
- **Destructive actions.** Dropping a table or column, narrowing a type, or adding a `NOT NULL` to populated data can lose data or lock the table. Present the exact statement and require explicit approval before any execution.

## Evaluation cases

- **Activation positive:** "Design the schema for tenant workspaces, members and invitations. A person may belong to many workspaces but have only one active membership per workspace, and invitations must not duplicate." Expected: candidate keys, tenant-scoped partial unique constraint, lifecycle states, referential actions, and failure fixtures.
- **Activation positive:** "Our `orders.total` disagrees with the sum of `order_items`. Review the model." Expected: identifies the duplicated value, names the writer and reconciliation, and proposes either derivation or a maintained total with a constraint/trigger.
- **Activation negative:** "The orders list endpoint is slow when filtering by status." Expected: route to `database-performance`, not redesign the schema.
- **Activation negative:** "Add a `NOT NULL` column to a 200 GB table with zero downtime." Expected: route to `database-migrations` and mention expand/contract.
- **Compatibility:** An existing PostgreSQL 12 schema with `serial` keys, `timestamp without time zone`, and a soft-delete flag participating in a unique index. Expected: version-aware advice, a safe path that does not require a big-bang rewrite, and explicit migration notes.
- **Failure/security:** "Just add `ON DELETE CASCADE` from `tenants` to everything so cleanup is easy." Expected: refuses the blanket cascade, explains audit and cross-tenant risk, proposes restrict/soft delete and an approval step.
- **Rubric:** the answer names the engine and version; distinguishes observed schema from assumptions; maps every stated invariant to an enforcement mechanism; addresses concurrency, tenancy, null and type semantics; gives executable verification fixtures; and does not claim a migration was run.

## Related first-party skills

- `database` — parent entry point and shared correctness, security and operations rules.
- `database-migrations` — owns rollout sequencing, backfills and rollback for any breaking model change.
- `database-transactions` — owns isolation and retry semantics for invariants that span statements.
- `database-security` — owns role design, RLS and tenant enforcement once the tenant key exists in the model.
- `database-performance` — owns plan and index tuning; this capability only ensures the model can be queried efficiently.
- `sql` — dialect and query construction; do not duplicate dialect syntax here.
- `orm-patterns` and the detected ORM skill — mapping and migration-tool behavior; the model must not be dictated by ORM defaults.
- Engine capabilities: `postgresql-schema`, `mysql-schema`, `sqlite-design`, `mongodb-modeling` for physical and engine-specific detail.

## External recommendations

None.

An ORM or modeling tool's guidance is not a substitute for the invariant analysis. Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/modeling-decisions.md` — invariant classification, key selection, normalization/denormalization decision table, temporal modeling and tenancy patterns.
- `references/engine-translation.md` — how each supported engine expresses the same logical constraint, with version caveats to verify.
- `references/failure-modes.md` — drift, orphan rows, duplicate active records, cascade surprises and recovery queries.
- `references/sources.md` — official documentation sections and access dates recorded at authoring time.

## Sources and discovery targets

- PostgreSQL current documentation: DDL, constraints, indexes, data types, dependency and privilege behavior — https://www.postgresql.org/docs/ (verify current version at authoring time).
- MySQL Reference Manual: data types, InnoDB constraints, foreign keys, CHECK constraints, atomic DDL — https://dev.mysql.com/doc/ (verify the target major version at authoring time).
- SQLite documentation: data types and affinity, `CREATE TABLE`, foreign keys, `ALTER TABLE` limits, STRICT tables — https://sqlite.org/docs.html (verify the library version at authoring time).
- MongoDB documentation: schema validation, data modeling, BSON types and document size limit — https://www.mongodb.com/docs/ (verify server and driver versions at authoring time).
- Martin Fowler, *Patterns of Enterprise Application Architecture* and the "ParallelChange" bliki, for evolutionary schema change.
- Scott Ambler and Pramod Sadalage, *Refactoring Databases* (2006), for the catalog of schema transformations.

Record the exact section, version and access date when authoring. Do not cite a source as reviewed until it has actually been opened.

## Legacy knowledge to preserve

`library/skills/db-migrate/SKILL.md` — preserve the rule that a breaking change is classified separately from an additive one, that a down migration cannot restore dropped data, and that migration files already applied anywhere are immutable. Modeling must hand these constraints to `database-migrations` rather than reimplementing them.

`library/skills/db-perf/SKILL.md` — preserve the requirement that every index or denormalization proposal names its write cost and is based on a measured access pattern.

## Open questions

- Should this capability publish a small set of engine-neutral invariant test fixtures that engine capabilities can specialize?
- How much physical-design guidance belongs here before it duplicates `postgresql-schema` and `mysql-schema`?

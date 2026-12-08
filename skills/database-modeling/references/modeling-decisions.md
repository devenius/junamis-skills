# Modeling decisions

## When to load this reference

Load when turning business rules into a logical model: classifying invariants, choosing keys, deciding nullability and types, modeling time ranges or tenancy, or arguing for or against denormalization. Load it before writing DDL so the rule, not the table, drives the design.

## Invariant classification

Write each rule as a sentence that must never be false, then classify it. The class limits where it can be enforced.

| Class | Example | Enforceable by |
|---|---|---|
| Row-local | `quantity > 0`; `ends_at > starts_at` on one row | Type, `NOT NULL`, `CHECK` |
| Cross-row, same table | One active membership per person per workspace | Partial unique index, exclusion constraint |
| Cross-table | An order line must reference an existing product | Foreign key |
| Temporal | Billing periods must not overlap for one subscription | Exclusion constraint, conflict row, serialized transaction |
| Aggregate | Account balance equals the sum of its ledger entries | Derived value, materialized conflict row, trigger with documented concurrency |
| External | A tax rate matches the jurisdiction's published value | Application check plus reconciliation; never pretend the database knows |

For each rule record: owner, enforcement point, failure behavior, and whether a race is accepted. "Should usually" is not an invariant; keep it out of constraints that will reject legitimate data.

## Key selection

1. Name the business fact that makes a candidate key unique. If you cannot state it in one sentence, it is not a candidate key.
2. Prefer a stable surrogate primary key. Keep natural keys as additional unique constraints when the business relies on them.
3. Choose the surrogate type by generation and access pattern:
   - `bigint` identity for a single writer and compact indexes.
   - Time-ordered UUID (UUIDv7 or equivalent) when clients or services generate identifiers and insert locality matters.
   - Random UUIDv4 only when unpredictability is a requirement; accept index fragmentation and wider keys.
4. Put the tenant key in every composite key and unique constraint that must not cross tenants.
5. Use composite primary keys for join entities whose identity is exactly the pair; do not add a surrogate key that nobody uses.
6. Never let a mutable business value be the target of cascading key updates if a stable surrogate would avoid it.
7. Decide soft delete now. A partial unique index over live rows is usually required to let a deleted record be recreated.

## Nullability and absence

| Meaning of absence | Representation | Check |
|---|---|---|
| Not yet known | `NULL` | Queries must handle unknown explicitly. |
| Not applicable | `NULL` plus a state or type discriminator | `CHECK` that the value is null exactly when the state says so. |
| Known to be empty | Empty string or empty collection | Distinguish from `NULL` in queries and unique constraints. |
| Known to be zero | `0` | Do not use `NULL` for zero. |
| Deleted | `deleted_at` timestamp | Partial uniqueness and filtered reads. |

Rules:

- Most columns should be `NOT NULL`. A nullable column is a decision, not a default.
- A `CHECK` is satisfied by `NULL`. Pair it with `NOT NULL` when null must fail.
- Unique constraints usually allow multiple `NULL`s. Decide whether that is acceptable; use `NULLS NOT DISTINCT` only where the engine supports it.
- Do not encode a state machine in nullable columns. Impossible combinations become representable; use a state column plus checks, or separate tables.

## Types and domains

| Concept | Default | Avoid |
|---|---|---|
| Money | `numeric(p,s)` or integer minor units with a currency column | Floating point, locale-formatted strings, engine `money` types. |
| Instant | Zone-aware timestamp, stored in UTC | Local wall-clock timestamps for events. |
| Calendar date | `date` | Timestamp at midnight with an implied zone. |
| Identifier | Integer or UUID, binary only when measured | Overloaded strings with embedded meaning. |
| Status | Lookup table with a foreign key | Free text; enums that change often. |
| Variable payload | JSON with constraints on hot fields | JSON as an escape from modeling. |
| Duration | Integer plus a stated unit, or an interval type | Unitless numbers. |

Make the unit part of the name when the domain uses several (`amount_minor`, `duration_ms`). State case sensitivity and collation for every text key that participates in uniqueness or lookup.

## Temporal modeling

- Use half-open ranges `[valid_from, valid_to)`. Adjacent ranges share a boundary without overlapping.
- Represent "still current" with `valid_to IS NULL` only if the engine's exclusion or uniqueness form can express the open end; otherwise use a far-future sentinel with a documented meaning.
- Enforce non-overlap with an exclusion constraint where available, or a conflict row that both writers update.
- Keep event time and record time separate: when the fact happened versus when the row was written.
- Decide whether history is current-row updates plus an audit table, or a full temporal table. Both are valid; mixing them without a rule produces drift.
- Retention and legal hold are model concerns. A purge job that ignores references creates orphans.

## Tenancy patterns

| Pattern | Shape | Watch for |
|---|---|---|
| Shared schema, tenant column | `tenant_id` on every tenant-owned table | Missing tenant predicate in a query or constraint. |
| Schema per tenant | One schema per tenant, shared code | Migration fan-out and connection routing. |
| Database per tenant | Strong isolation, higher cost | Cross-tenant reporting and operational toil. |
| Hierarchical ownership | Tenant to workspace to resource | Child rows must repeat the tenant key if references can cross. |

For shared schema, every unique constraint that is tenant-scoped includes `tenant_id`, and every foreign key from a tenant-owned child to a shared parent must not let the child point at another tenant's data. A composite foreign key including `tenant_id` is often the simplest enforcement.

## Normalization and denormalization

Normalize first. Then denormalize only when all of these are true:

1. A named read path is measured and misses its budget.
2. The duplicated value has exactly one writer.
3. The refresh mechanism is defined: same transaction, trigger, materialized view or background job.
4. The staleness tolerance is stated in business terms.
5. A reconciliation query can detect drift, and someone owns the alert.

Denormalization decision table:

| Duplicate | Acceptable when | Required companion |
|---|---|---|
| Order total | Read path needs it and line items are immutable after close | Recompute on line change; nightly parity check |
| Counts | High-volume list view | Incremental update in the same transaction; periodic recount |
| Display name | Join cost is measured and name changes are rare | Writer updates all copies, or accept stale display |
| Status mirror | Cross-service read model | Event-driven update with lag metric |
| Search document | Query engine is separate | Reindex path and version marker |

Do not denormalize to avoid learning the query. A join is cheaper than an unowned duplicate until measurement says otherwise.

## Ownership and naming

- One canonical term per concept across schema, code and API. Synonyms (`user`, `account`, `member`) become join bugs.
- Name the schema owner, the migration role and the application role. Modeling decides the tenant key; `database-security` decides privileges.
- Comment constraints and unusual columns; a comment that restates the type is noise.
- Record rejected alternatives and open questions with the model. The next reviewer needs to know why the obvious option was not chosen.

## Sources

- PostgreSQL 19, *Constraints*, accessed 2026-12-08: https://www.postgresql.org/docs/current/ddl-constraints.html
- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL 8.4 Reference Manual, *CHECK Constraints*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html
- SQLite, *Datatypes In SQLite* (updated 2026-12-05), accessed 2026-12-08: https://sqlite.org/datatype3.html
- SQLite, *Foreign Key Support* (updated 2026-12-05), accessed 2026-12-08: https://sqlite.org/foreignkeys.html
- MongoDB, *Schema Validation*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/schema-validation/

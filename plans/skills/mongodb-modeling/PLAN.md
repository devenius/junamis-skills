---
id: mongodb-modeling
status: planned
kind: capability
category: data-persistence
family: mongodb
title: "Design and operate MongoDB document databases: embedding, references, schema validation and access patterns"
updated: 2026-12-07
---

# `mongodb-modeling` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns MongoDB document design: which data is embedded, which is referenced, how documents grow, how the model is validated, and how it evolves. The starting point is the access pattern, not the entity diagram. The outcome is a document shape that serves the top reads and writes without unbounded arrays, cross-document joins or schema drift.

It does not own index and aggregation tuning (`mongodb-queries`), transactions/replica sets/backup (`mongodb-operations`), or relational invariant modeling (`database-modeling`), though it applies that discipline.

## Activation boundary

- Positive: "Model a product catalog with variants, per-tenant pricing and localized descriptions for MongoDB."
- Positive: "An order embeds every status event and is approaching 16 MB; redesign it."
- Positive: "Should comments be embedded in a post or stored in a separate collection?"
- Positive: "Add `$jsonSchema` validation for required fields and allowed status values."
- Positive: "We duplicate the customer name in every order; how do we keep it consistent?"
- Negative: "Design the compound index for this query." — `mongodb-queries`.
- Negative: "Enable a replica set and transactions." — `mongodb-operations`.
- Negative: "Design the relational schema." — `database-modeling`.
- Negative: "Choose MongoDB or PostgreSQL." — `database`.

## Topics to author

- **Access-pattern-first modeling.** Enumerate the top queries and writes with cardinality and frequency before choosing a shape. Model for how the application reads, then verify writes and growth. A model without access patterns is a guess.
- **Embedding versus referencing.** One-to-few and data read together: embed. One-to-many with unbounded growth, independent lifecycle, or large subdocuments: reference. Many-to-many: reference with an array of ids or a join collection. State the trade-off in update cost and read count.
- **Bounded growth.** The 16 MB document limit; arrays that grow with time (events, messages, audit entries); the bucket pattern, outlier pattern and subset pattern; archiving old subdocuments; monitoring `$bsonSize`/`Object.bsonsize` distribution.
- **Duplication and consistency.** Denormalized copies avoid `$lookup` but drift. Name the writer, the update path and the reconciliation job. Prefer duplication for immutable display data, not for prices or balances unless the snapshot semantics are intentional.
- **Schema validation.** `$jsonSchema`, `validator` with `$and`/`$or`, `bsonType`, `required`, `enum`, `minimum`/`maximum`, `additionalProperties`; `validationLevel` (`strict`/`moderate`) and `validationAction` (`error`/`warn`); `collMod` to change validation; validation does not backfill or fix existing documents.
- **BSON types and field design.** `ObjectId` versus UUID versus natural key; `Date` (UTC milliseconds) versus string dates; `Decimal128` for money versus `Double`; `Int32`/`Int64`; `BinData`; field names consume space per document; avoid deeply nested structures that are hard to index.
- **Relationships and referential integrity.** No foreign keys; orphaned references; application-level cascade or cleanup jobs; `$lookup` cost; consistency across collections.
- **Tenancy.** Tenant field on every document, tenant-scoped unique indexes, per-tenant collections or databases for isolation, and query filters that cannot be forgotten. There is no row-level security; enforcement is application and index design.
- **Document versioning and migration.** Additive fields with defaults; lazy migration on read/write; batched backfill with a resume point; schema version fields; validation changes that must not reject old documents; rolling application versions reading both shapes.
- **Special collections and patterns.** Time-series collections, capped collections, TTL indexes for expiry, GridFS for large files, computed/aggregated documents, and the operational consequences of each.
- **Discovery.** `db.stats()`, `db.coll.stats()`, `$collStats`, `db.coll.aggregate([{ $sample: ... }])` for shape sampling, `$bsonSize`, index list, validator via `db.getCollectionInfos()`, and query patterns from the profiler.

## Likely workflow

1. **Collect access patterns.** List reads and writes with filters, sort, projection, cardinality and frequency. Identify the dominant path.
2. **Discover the deployment and data.** Server/FCV, existing collections, document size distribution, array lengths, validators, indexes and tenant fields.
3. **Choose the aggregate boundaries.** Which data must be atomic together; which is read together; which grows independently.
4. **Design the document shape.** Embed bounded, read-together data; reference unbounded or independent data. Name duplication and its writer.
5. **Bound growth.** Estimate worst-case document size; apply bucketing/outlier/subset patterns; set a monitoring signal.
6. **Add validation.** Encode required fields, types and enums; choose validation level/action; plan how existing documents are handled.
7. **Design tenancy.** Tenant key, indexes and query enforcement; decide collection-per-tenant only with evidence.
8. **Plan evolution.** Schema version, additive changes, lazy or batched migration with resume point, and dual-read during rollout.
9. **Verify.** Insert realistic documents, measure size and query behavior, attempt invalid writes, and test the migration on a copy.
10. **Report.** Shape, access-pattern justification, growth bound, validation, tenancy, migration path and residual risk.

**Completion criteria.** The task is complete when the dominant access patterns are written down, worst-case document size is bounded with a monitoring signal, validation has been tested with valid and invalid writes, and tenancy is enforced by key and index. Existing documents and the migration path are handled before validation tightens, and the migration is rehearsed on a copy.

## Failure modes and safety

- **Unbounded embedded array.** Document growth, rewrite cost and the 16 MB limit. Bucket or reference.
- **Modeling by entity instead of access pattern.** Forces `$lookup` and multiple round trips on the hot path.
- **No validation.** Missing fields and wrong types break queries silently; add `$jsonSchema` for relied-upon shape.
- **Validation that rejects old documents.** A strict validator added without a backfill blocks writes. Use `moderate` or migrate first.
- **Duplicated mutable data with no writer.** Prices, names and counts drift. Define ownership or derive at read time.
- **Orphaned references.** Deletes leave dangling ids; add cleanup or accept and document.
- **Tenant field missing on some documents.** Cross-tenant leaks and unique-index collisions. Backfill and validate.
- **Wrong BSON type.** `Double` for money, string dates, `Int32` overflow. Choose types deliberately.
- **Giant documents near 16 MB.** Even valid documents become slow and fragile. Keep a safety margin and monitor.
- **Migration without a resume point.** A long rewrite cannot restart safely. Batch and record progress.
- **Destructive changes.** `dropCollection`, `deleteMany`, validator changes that reject data, and collection renames require a backup and approval.

## Evaluation cases

- **Activation positive:** "Model products with variants, tenant pricing and localized descriptions; reads are by tenant and category." Expected: embed variants and localization within a bounded document, tenant key and indexes, validation, and growth estimate.
- **Activation positive:** "Order documents embed all status events and approach 16 MB." Expected: identifies unbounded growth, proposes bucketing or a separate events collection, and describes the migration and query impact.
- **Activation negative:** "Which index serves `{tenant: 1, status: 1}` sorted by `createdAt`?" — `mongodb-queries`.
- **Activation negative:** "Set up a three-member replica set." — `mongodb-operations`.
- **Compatibility:** MongoDB 4.0 without `$jsonSchema` refinements or time-series collections, or an Atlas tier with document limits. Expected: version discovery before recommending a feature.
- **Failure/security:** "Add a strict validator that requires `tenantId` on a collection where half the documents lack it." Expected: identifies the write breakage, proposes backfill or `moderate` validation, and a verification step.
- **Rubric:** starts from access patterns; justifies embed/reference and bounds growth; addresses validation, duplication ownership, tenancy and BSON types; gives a migration path; and does not treat documents as relational rows.

## Related first-party skills

- `mongodb` — family entry point and shared document rules.
- `database-modeling` — invariant and relationship discipline before document translation.
- `mongodb-queries` — indexes and aggregation that the model must support.
- `mongodb-operations` — transactions, replica sets and backup for the chosen model.
- `database-migrations` — expand/contract and batched backfill discipline.
- `database-security` — tenant isolation and sensitive-data handling.
- `backend-data-access` / detected ODM — document mapping and query construction.
- `sql` / relational engine skills — when the workload is actually relational and MongoDB is the wrong choice.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/embedding-and-references.md` — decision table, cardinality patterns and growth bounds.
- `references/validation.md` — `$jsonSchema`, validation levels/actions and backfill.
- `references/patterns.md` — bucket, outlier, subset, computed and versioning patterns.
- `references/tenancy.md` — tenant keys, indexes and collection/database isolation.
- `references/migration.md` — lazy and batched document migration with resume points.
- `references/failure-modes.md` — 16 MB limit, drift, orphans and rollback.

## Sources and discovery targets

- MongoDB documentation: data modeling, embedding versus referencing, schema validation, BSON types, document size limit, patterns, time-series, GridFS — https://www.mongodb.com/docs/ (verify server version at authoring time).
- MongoDB documentation: `$jsonSchema`, `collMod`, `$bsonSize`, `db.getCollectionInfos()`.
- MongoDB release notes for validation and time-series feature availability.
- The detected ODM documentation for mapping and migration behavior.

## Legacy knowledge to preserve

`library/skills/db-migrate/SKILL.md` — preserve expand/contract, batched backfill with a resume point, immutable applied changes and the data-loss disclosure. In MongoDB the migration is a document rewrite; the same rehearsal discipline applies.

`library/skills/db-perf/SKILL.md` — preserve access-pattern evidence and index write cost.

## Open questions

- Should the plan prescribe a maximum document size budget below 16 MB, or leave it to the workload?
- How much aggregation guidance belongs here versus `mongodb-queries` when the model is chosen for a pipeline?

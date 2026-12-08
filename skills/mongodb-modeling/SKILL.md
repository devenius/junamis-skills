---
name: mongodb-modeling
description: "Use when designing or reviewing MongoDB document shape: deciding what to embed versus reference, bounding arrays before they approach the 16 MB limit, adding $jsonSchema validation, owning duplicated data, choosing BSON types, enforcing multi-tenancy in the model, planning time-series or bucketed collections, and evolving documents with versioned, resumable migrations. Starts from access patterns, not entity diagrams."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mongodb
  category: data-persistence
  kind: capability
---

# MongoDB modeling

## Purpose and activation

Own the MongoDB document design: which data lives together in one document, which is referenced, how documents grow, how the shape is validated and how it evolves. The starting point is the access pattern, not the entity diagram. The outcome is a shape that serves the top reads and writes without unbounded arrays, cross-document joins on the hot path, or silent schema drift.

Activate when:

- modeling a new collection or redesigning one;
- deciding whether comments, events, variants or pricing are embedded or referenced;
- a document is approaching 16 MB or updates have become slow;
- adding or changing `$jsonSchema` validation;
- duplicated fields drift between collections;
- choosing `ObjectId` versus UUID versus a natural key, or `Decimal128` versus `Double`;
- a tenant key must be enforced across documents;
- planning a time-series, capped, bucketed or versioned collection;
- migrating document shape with old and new application versions running.

Do not activate for index tuning, aggregation optimization or replica-set/backup work.

## When not to use

| Concern | Use instead |
|---|---|
| Compound index order, `explain`, aggregation performance | `mongodb-queries` |
| Transactions, replica sets, backup, sharding, security | `mongodb-operations` |
| Relational invariants, normalization theory | `database-modeling` |
| Migration sequencing across engines | `database-migrations` |
| Tenant isolation policy and encryption | `database-security` |
| ODM mapping and repository code | `backend-data-access` |
| Deployment shape or version questions | `mongodb` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Access patterns | Top reads and writes: filter, sort, projection, cardinality, frequency, latency budget. |
| Deployment and version | Server major, FCV, replica set or sharded, Atlas tier. |
| Existing data | Collections, document count, size distribution (`$bsonSize`), array lengths, null/missing rates. |
| Validators | `db.getCollectionInfos()` to see `options.validator`, `validationLevel`, `validationAction`. |
| Indexes | Which indexes exist and which the model must support. |
| Tenancy | Tenant field presence, per-tenant collections or shared collection, unique constraints. |
| BSON types | Actual types per field via `$type` aggregation, not assumptions. |
| Application versions | How many run at once during deploy; can each read both shapes? |
| Acceptance | Read latency, document size budget, validation coverage, zero data loss during migration. |

## Workflow

1. **Collect access patterns.** List reads and writes with filters, sort, projection, cardinality and frequency. Identify the dominant path.
2. **Discover the data.** Sample shapes (`$sample`), measure size and array lengths, read validators and indexes.
3. **Choose aggregate boundaries.** Which data must be atomic together, read together, or grows independently.
4. **Design the shape.** Embed bounded, read-together data; reference unbounded or independently-lifecycled data. Name every duplication and its writer.
5. **Bound growth.** Estimate worst-case document size; apply bucketing, outlier or subset patterns; define a monitoring signal.
6. **Add validation.** Encode required fields, types and enums; choose level and action; plan for existing documents.
7. **Design tenancy.** Tenant key, tenant-scoped indexes, and query enforcement.
8. **Plan evolution.** Schema version, additive changes, lazy or batched migration with a resume point, dual-read rollout.
9. **Verify.** Insert realistic documents, measure size, attempt invalid writes, rehearse the migration on a copy.
10. **Report.** Shape, access-pattern justification, growth bound, validation, tenancy, migration path, residual risk.

### Embed or reference

| Relationship | Default | Reason |
|---|---|---|
| One-to-few, read together | Embed | One read, atomic update. |
| One-to-many, bounded | Embed or bucket | Bounded array stays small. |
| One-to-many, unbounded (events, messages, audit) | Reference or bucket | Arrays grow toward 16 MB and every update rewrites the document. |
| Independent lifecycle | Reference | A child changes on its own schedule. |
| Many-to-many | Reference (array of ids or join collection) | Embedding both sides duplicates data. |
| Large subdocuments rarely read with the parent | Reference | Avoids dragging payload on every parent read. |

State the trade-off in update cost and read count, not just "embed is faster".

### Growth bounds

- The hard limit is 16 MB per document. Design to a much smaller budget (for example 1 MB) unless the workload justifies more.
- Patterns: **bucket** (group events into fixed-size or time-window documents), **outlier** (flag the few huge documents and handle them separately), **subset** (embed the hot recent items, reference the rest).
- Archive or TTL-expire old subdocuments.
- Monitor the maximum and p95 document size, and maximum array length, over time.

### Validation

```javascript
db.runCommand({
  collMod: "orders",
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["tenantId", "status", "total"],
      properties: {
        tenantId: { bsonType: "string" },
        status: { enum: ["pending", "paid", "shipped", "cancelled"] },
        total: { bsonType: "decimal" }
      }
    }
  },
  validationLevel: "moderate",
  validationAction: "error"
})
```

- Validation does not backfill. Find violations with `$jsonSchema` in a `$match` (or `$nor`) before tightening.
- `moderate` avoids blocking writes to existing invalid documents; `strict` is the goal after a backfill.
- A validator that rejects documents old application versions still write will break a rolling deploy.

### BSON types

- Identifier: `ObjectId` or `UUID`; decide before the first write because `_id` is immutable.
- Time: `Date` (UTC ms), never strings for sortable time.
- Money: `Decimal128`, or integer minor units with a documented scale; `Double` is a defect for money.
- Counters: `Int64` when `Int32` could overflow.
- Keep nesting shallow enough to index and project.

## Correctness, security and operations

### Correctness

- Model by access pattern. A model without access patterns is a guess.
- Every duplication needs a writer, an update path and a reconciliation job, or it will drift.
- Duplicate immutable display data freely; duplicate mutable prices or balances only with deliberate snapshot semantics.
- There are no foreign keys: define cascade, cleanup or explicit orphan tolerance.
- One document is atomic; if an invariant spans documents, use a transaction (`mongodb-operations`) or redesign so it does not.

### Security

- A tenant field on every document, validated and indexed, with tenant-scoped unique indexes.
- There is no row-level security; a forgotten filter is a cross-tenant leak. Centralize the filter.
- Field-level encryption for sensitive fields depends on edition and version; verify.
- Do not log full documents containing PII.

### Operations

- Validation changes and backfills run in batches with a resume point, during a controlled window.
- Unbounded growth shows up as slow updates and cache pressure before it hits 16 MB.
- Time-series, capped and TTL collections change retention behavior; know which one you are using.
- Destructive changes (`dropCollection`, `deleteMany`, collection rename) need a backup and approval.

Version-dependent advice: `$jsonSchema` refinements, time-series options, `$bsonSize`, and `collMod` fields vary by major. Verify on the target.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Unbounded embedded array | Documents near 16 MB, slow updates | Bucket or reference; migrate in batches. |
| Entity-first model | `$lookup` on the hot path | Redesign around access patterns. |
| No validation | Missing fields and wrong types | Add `$jsonSchema` after a violation survey. |
| Validator rejects old documents | Writes fail after deploy | Use `moderate`, backfill, then tighten. |
| Duplicated data with no writer | Prices, names and counts drift | Assign an owner or derive at read time. |
| Orphaned references | Dangling ids after deletes | Cleanup job or documented acceptance. |
| Missing tenant field | Cross-tenant leak, unique collisions | Backfill, validate, add tenant-scoped indexes. |
| Wrong BSON type | Money rounding, date sort errors | Migrate types with a documented conversion. |
| Giant documents | Slow even when valid | Enforce a size budget and monitor. |
| Migration without resume point | Cannot restart safely | Batch, checkpoint, make idempotent. |

## Verification and completion criteria

The model is complete when:

- the dominant access patterns are written down and the shape is justified against them;
- worst-case document size is bounded and a monitoring signal exists;
- every duplication names its writer and reconciliation;
- validation has been tested with valid and invalid writes, and existing documents are handled before it tightens;
- tenancy is enforced by key, index and a centralized filter;
- BSON types are chosen explicitly for ids, time and money;
- a migration path is rehearsed on a copy with a resume point and rollback;
- residual risk (orphans, drift, size) is stated;
- no migration or test is reported as run unless it was.

Useful checks: `db.collection.aggregate([{ $sample: { size: 100 } }])`, `$bsonSize`, `db.collection.stats()`, `db.getCollectionInfos()`, inserting an invalid document and observing the rejection, and running the migration against a snapshot.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `mongodb` | Shared rules, deployment or child selection | Family entry |
| `mongodb-queries` | The model must support specific indexes or pipelines | Query/index |
| `mongodb-operations` | The model needs transactions or affects backup/sharding | Operations |
| `database-modeling` | Relational invariants and normalization reasoning | Cross-engine method |
| `database-migrations` | Expand/contract and batched backfill discipline | Migration method |
| `database-security` | Tenant isolation, encryption, PII | Security |
| `backend-data-access` | ODM mapping, repositories, migration hooks | Application layer |

## External recommendations

None. `catalog/external-skills.yaml` has no MongoDB-specific entry. First-party fallback is this skill, `mongodb`, and the official documentation below.

## Sources

- MongoDB, *Data Modeling*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/data-modeling/
- MongoDB, *Schema Validation*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/schema-validation/
- MongoDB, *Release Notes*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/release-notes/
- MongoDB Node.js driver 7.10.0 and PyMongo 4.20.2 release pages, accessed 2026-12-08.

See `references/sources.md` for the full table and caveats.

## Reference map

- [Embedding and references](references/embedding-and-references.md): load when choosing a shape or bounding growth.
- [Validation](references/validation.md): load when adding or changing a validator, or handling existing documents.
- [Patterns](references/patterns.md): load for bucket, outlier, subset, time-series, versioning and migration patterns.
- [Sources](references/sources.md): load when citing versions or documentation URLs.

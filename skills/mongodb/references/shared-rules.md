# Shared rules

Load this when any MongoDB task needs the cross-cutting facts that modeling, query and operations guidance must agree on.

## Document model

- A document is a BSON object; a collection holds documents of any shape. A single-document write is atomic.
- Maximum document size is 16 MB. This includes nested arrays and subdocuments. Design well below it; a valid 15 MB document is still slow and fragile.
- Field names are stored once per document. Long, repeated key names cost space across the whole collection.
- `_id` is mandatory, indexed, and immutable. Its type (ObjectId, UUID, natural key) is a schema decision.
- Arrays are indexed multikey: one index entry per element. Deep or unbounded arrays both grow documents and multiply index keys.
- There are no foreign keys, no joins by default and no row-level security.

## BSON types

| Need | Type | Note |
|---|---|---|
| Identifier | `ObjectId` or `UUID` (`BinData`) | Decide before writing data; `_id` cannot change. |
| Time | `Date` | UTC milliseconds; store a zone policy separately. Never store dates as strings for sorting. |
| Money | `Decimal128` | `Double` loses precision; `Int` minor units is also valid if documented. |
| Counters/ids | `Int32`/`Int64` | `Int32` overflow is silent; use `Int64` or `Decimal128` where needed. |
| Binary | `BinData` | Not a string. |
| Flexible payload | Embedded document | Keep nesting shallow enough to index. |

Type bracketing matters: a query for `{age: 30}` misses documents with `"30"`. Validate and query with the intended type.

## Validation

MongoDB enforces no schema by default. Add `$jsonSchema` (or query-operator validators) for fields the application relies on:

```javascript
db.createCollection("orders", {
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

- `validationLevel`: `strict` applies to inserts and updates of all documents; `moderate` lets existing invalid documents stay without blocking unrelated updates.
- `validationAction`: `error` rejects, `warn` logs and accepts.
- Validation does not backfill or repair existing documents. Query for violations first.
- Change rules with `collMod`; a tighter validator can block writes from old application versions and existing documents.

## Read and write semantics

- Write concern: `w:1` (primary acknowledged), `w:majority`, `j:true` (journaled), `wtimeout`. Acknowledged is not the same as durable across failover.
- Read concern: `local`, `majority`, `snapshot`, `linearizable`. `majority` reads data acknowledged by a majority; it can be slower.
- Read preference: `primary`, `primaryPreferred`, `secondary`, `secondaryPreferred`, `nearest`. Secondary reads may be stale.
- Causal consistency: sessions with `afterClusterTime` give read-your-writes across members.
- Retryable writes handle many transient network errors but do not make a multi-step workflow idempotent.

Match these to the application contract: what can be lost (RPO), what a read may miss, and whether the user can see their own write.

## Tenancy

There is no row-level security. Isolation is enforced by:

- a tenant field on every document, validated and indexed;
- tenant-scoped unique indexes (compound with the tenant key);
- query filters applied centrally, not remembered per handler;
- optionally collection-per-tenant or database-per-tenant for strong isolation, at the cost of operational overhead.

A missing tenant field on some documents causes cross-tenant leaks and unique-index collisions. Backfill and validate before tightening.

## Safety

- Destructive operations (`dropDatabase`, `dropCollection`, `deleteMany({})`, `shutdownServer`, replica-set reconfiguration, `fsyncLock`, restore) require explicit approval, a verified backup and a blast-radius statement.
- Do not paste a production connection string into a scratch shell. Check the target host and database name first.
- Profiler output, query logs and dumps contain data; treat them as sensitive.

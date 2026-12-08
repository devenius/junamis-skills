# Embedding and references

Load this when choosing a document shape or rescuing one that has grown too large.

## Start from access patterns

Write down, per operation:

| Field | Example |
|---|---|
| Operation | "Product page load" |
| Filter | `{ tenantId, slug }` |
| Sort | none |
| Projection | name, price, variants, first 5 reviews |
| Cardinality | 1 product, 1-20 variants, thousands of reviews |
| Frequency | 10k/s |
| Latency budget | 20 ms |

The shape that answers the hot read in one round trip wins. Then check that writes and growth still work.

## Decision table

| Relationship | Cardinality | Read together? | Lifecycle | Choice |
|---|---|---|---|---|
| Customer address | one-to-few | yes | shared | Embed. |
| Order line items | one-to-few/medium, bounded | yes | shared | Embed, with a cap. |
| Product variants | bounded | yes | shared | Embed, bounded. |
| Order status events | unbounded | recent only | independent | Bucket or reference. |
| Post comments | unbounded | page of them | independent | Reference (or bucket by thread). |
| User roles | many-to-many | yes | independent | Array of ids or join collection. |
| Audit log | unbounded | rarely | append-only | Separate collection / time-series. |
| Tenant pricing | per tenant per product | yes | independent | Embed a bounded map or reference with lookup, depending on tenant count. |

Trade-off language: embedding saves a read but costs an update that rewrites the parent and a duplication that can drift. Referencing costs a round trip or `$lookup` but gives independent growth.

## Growth bounds

- Hard limit: 16 MB per document. Aim far below (for example 1 MB) unless justified.
- Estimate worst case: average element size × expected maximum count × (1 + index overhead).
- Array length is the usual culprit. A 1 KB event at 10k events is 10 MB.
- Watch for update amplification: modifying one array element rewrites the document in WiredTiger.

### Patterns

- **Bucket:** group children into N-per-bucket or one-bucket-per-time-window documents. Keeps documents bounded and reads local.
- **Outlier:** most parents have few children; flag the rare huge ones into their own collection.
- **Subset:** embed the hot recent subset (last 20 events) and reference the full history.
- **Computed:** store a precomputed aggregate (`reviewCount`, `avgRating`) and own its update path.

Every pattern adds a query or update path. Document it.

## Duplication and consistency

Before duplicating a field:

1. Name the source of truth.
2. Name every writer and the update path (same transaction, change stream, background job).
3. Name the reconciliation job and how drift is detected.
4. Decide whether the copy is a snapshot (order-time price) or a mirror (customer name).

Snapshot semantics are often correct: an order should keep the price at purchase time even if the product price changes. Mirror semantics require active synchronization.

## Referential integrity

MongoDB has no foreign keys. Options:

- Cascade in application code inside a transaction (bounded, multi-document).
- Background cleanup of orphans by id.
- Soft delete so references remain resolvable.
- Accept and document orphans; never silently join them into results.

Detect orphans with an aggregation or periodic job comparing referenced ids to the target collection.

## Many-to-many

- Array of ids on one side: fast reads from that side, awkward reverse lookup.
- Join collection: both directions indexable, extra read.
- Duplicate a small display field for the common read, with a writer.

## Anti-patterns

- Embedding everything "because MongoDB is schemaless".
- Modeling entities first and discovering the hot path needs three `$lookup`s.
- Unbounded arrays of events, messages or audit rows in the parent.
- Deeply nested documents that are hard to index and project.
- Long repeated field names in millions of documents.

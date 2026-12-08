---
name: dynamodb-modeling
description: "Use when designing or reviewing DynamoDB table and index schemas from access patterns: choosing partition and sort keys, single-table versus multi-table layout, overloading GSIs/LSIs, projections, sparse indexes, item collections, hot-partition avoidance and item-size limits. Produces an access-pattern matrix, a key schema that answers every pattern with Query instead of Scan, and per-pattern capacity estimates."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: dynamodb
  category: data-persistence
  kind: capability
---

# DynamoDB modeling

DynamoDB has no joins and no ad-hoc query planner: the key schema is the query language. A model that starts from entities usually ends with a `Scan` for every new screen, while a model that starts from access patterns can answer them with `Query` and a small set of indexes. This skill turns the read and write patterns into keys, item shapes, indexes and a cost estimate before any table is created or changed.

## Purpose and activation

Outcome: a written access-pattern matrix, one key schema and index set that answers every pattern without a `Scan`, a concrete `Query` request per pattern, and an estimated read/write cost at expected item sizes.

Activate for:

- "List a tenant's orders by status, newest first, and fetch one order with its lines; design the keys so both are single queries."
- "Our GSI is projected `ALL` and the table is 80% of the bill; reduce projections and remove an index no query uses."
- "We are adding a new entity and need to know whether it fits the existing single-table layout or needs its own table."
- "This query is slow; decide whether the key design, the index or the query itself is wrong."
- A review of an existing key schema, item collection, sparse index or hot partition.

## When not to use

- **Capacity mode, autoscaling, streams, TTL, backups/PITR, transactions or retry handling**: use `dynamodb-operations`.
- **Broad DynamoDB assessment across modeling and operations**: start with `dynamodb`.
- **Generic NoSQL or engine-choice reasoning**: use `database`.
- **Relational schema design, normalization or joins**: use `database-modeling` or `sql`; do not force single-table design onto a relational store.
- **Application data-access code, repository shape or ORM mapping**: use `backend-data-access` plus the detected driver.
- **Migration rollout mechanics**: use `database-migrations`; this skill decides the target schema, migrations executes the change.
- **AWS account, network or IAM concerns**: use `aws`.

## Project discovery

Record evidence before proposing keys. Read the code that issues requests, not only the table description.

| Area | What to establish |
|---|---|
| Existing schema | Table partition/sort key names and types, every GSI/LSI key schema and projection, billing mode. Use `aws dynamodb describe-table`. |
| Access patterns | Every read and write: entity, filters, sort order, cardinality, expected volume, consistency need, item size. Include admin/report paths that are tempting to `Scan`. |
| Item shapes | Attributes per entity, maximum sizes, unbounded lists or maps, binary payloads, and which attributes are large. |
| Item collections | Which items share a partition key, how large a collection can grow, and whether an LSI exists (10 GB collection limit). |
| Query code | `KeyConditionExpression`, `FilterExpression`, `Limit`, pagination, `ScanIndexForward`, `ConsistentRead`, and any client-side sorting.
| Writes | Put/Update/Delete, conditional expressions, transactions, and read-modify-write races.
| Volume | Items per partition, writes per second per key, skew between tenants or statuses, growth over 12–24 months.
| Local tooling | DynamoDB Local (JRE or Docker), ExtendDB, or NoSQL Workbench; test data and contract tests available.

Read-only baseline:

```bash
aws dynamodb describe-table --table-name <name>
aws dynamodb describe-continuous-backups --table-name <name>
```

For local validation, DynamoDB Local runs with a JRE or as a Docker image; AWS now recommends ExtendDB for new local development. Use whichever the project already standardizes on and record the version.

## Workflow

1. **Collect the patterns.** Interview the code and product flow; write each pattern with entity, filters, sort order, expected volume, item size and transactional requirement. Mark patterns that are speculative as such.
2. **Draft keys and item shapes.** Choose `PK`/`SK` conventions, entity prefixes and sortable timestamps. Decide which patterns share a table or an item collection. Prefer a stable, high-cardinality partition key.
3. **Map indexes.** For each pattern not served by the base table, define a GSI or LSI with its own keys and the minimum projection. Remove any index with no owning pattern.
4. **Write the queries.** Express each pattern as a `Query` with key condition, filter, limit and pagination. Confirm no pattern needs a `Scan` or client-side sorting of an unbounded set.
5. **Estimate cost.** Compute item sizes, read/write units per operation and GSI write amplification at expected volume. Record assumptions and compare on-demand with provisioned.
6. **Validate locally.** Create the table and indexes against DynamoDB Local or ExtendDB, seed representative items and run the query set. Assert ordering, pagination, sparse-index behaviour and conditional-write failures.
7. **Report.** Present the matrix, key schema, index projections, per-pattern queries, cost assumptions, and the patterns that remain unsupported or need a different store.

### Access-pattern matrix

| # | Entity / pattern | Operation | Key condition | Filter / sort | Consistency | Item size | Volume | Index |
|---|---|---|---|---|---|---|---|---|
| 1 | Order by id | Get | `PK=ORDER#<id>`, `SK=ORDER` | none | strong | 2 KB | 50/s | base |
| 2 | Orders by customer, newest first | Query | `PK=CUSTOMER#<id>`, `SK begins_with ORDER#` | `ScanIndexForward=false` | eventual | 2 KB | 20/s | base |
| 3 | Open orders by status | Query | `PK=STATUS#open`, `SK=CREATED#...` | none | eventual | 1 KB | 5/s | GSI1 |

Every row must name the index that serves it. A row with no index is a `Scan` in disguise.

### Key conventions

- Use a generic `PK`/`SK` with typed prefixes (`CUSTOMER#<id>`, `ORDER#<id>`, `STATUS#open`) so several entities share one table without collisions.
- Put the highest-cardinality value first in the partition key. A status or date alone concentrates traffic.
- Use zero-padded numbers or ISO-8601 UTC timestamps when lexicographic order must equal numeric or chronological order.
- Keep the sort key stable for the life of an item; changing it is a delete plus a put.
- Design item collections deliberately: all items under one `PK` are fetched together and share a partition.

### GSI versus LSI

| Choice | Use when | Cost and constraint |
|---|---|---|
| GSI | You need a different partition key, a sparse index, or an index added after table creation. | Eventually consistent only; own capacity; write amplification; 20 per table by default (adjustable). |
| LSI | You need an alternate sort key within the same partition and strongly consistent reads. | Must be created with the table; shares table capacity; 10 GB per item collection; 5 per table. |

Prefer a GSI unless strong consistency on the alternate sort key is a hard requirement. An LSI cannot be added later and caps the item collection at 10 GB.

### Sparse indexes

A GSI only contains items that define its key attributes. Give an optional access pattern its own index key that most items omit; only the participating items are indexed and pay write cost. This is the standard way to serve "open orders", "unpublished drafts" or "pending jobs" without scanning.

## Correctness, security and performance

### Correctness and limits

- Item maximum is 400 KB including attribute names; partition key at most 2,048 bytes and sort key at most 1,024 bytes. Keep large blobs in object storage and store a pointer.
- A `Query` returns at most 1 MB per page before filters and projections. Page with `ExclusiveStartKey`; never assume one call returns every match.
- `FilterExpression` runs after the read and does not reduce consumed capacity. If a filter is doing the real selection, the key is wrong.
- GSI keys are not unique. A query can return several items per key; include the base-table key in the projection when the caller needs identity.
- GSI reads are eventually consistent. A read-after-write flow must use the base table with `ConsistentRead` or tolerate lag.
- Updates to indexed attributes can require two index writes (delete old, put new). Account for that in capacity.
- Transactions are limited to 100 actions and 4 MB and cannot target indexes; keep transactional item collections small.

### Security

- Do not put secrets, raw tokens or unbounded personal data in key attributes; keys are replicated into every index and stream that includes them.
- Tenant isolation belongs in the key prefix and in IAM conditions, not only in application filters. A missing prefix must not silently read another tenant's partition.
- Use least-privilege IAM scoped to the table and the indexes the service actually touches.
- Access-pattern inventories and sample data are sensitive; redact real customer values in documents and tests.

### Performance and cost

- One partition serves about 3,000 read units and 1,000 write units per second. Adaptive capacity helps, but a single hot key still hits that ceiling. Shard or salt a write-heavy aggregate.
- Project the minimum: `KEYS_ONLY` or `INCLUDE` instead of `ALL` when the query returns a few attributes. `ALL` duplicates storage and multiplies write cost.
- Estimate GSI write amplification per update, not only per insert.
- Measure with `ReturnConsumedCapacity` on representative calls; compare with the estimate before promising a cost.
- Prefer fewer, overloaded indexes with clear ownership over many single-use indexes.

## Failure modes and recovery

- **Hot partition.** A low-cardinality key concentrates traffic and throttles while the table looks underused. Detect with per-partition consumed-capacity metrics or a key-distribution review; reshard with a salted or composite key and a migration plan.
- **Scan disguised as a query.** A filter after reading a partition or table returns correct results but burns capacity. Detect in the request and `ReturnConsumedCapacity`; redesign the key or add a sparse index.
- **GSI projection sprawl.** `ALL` on several indexes multiplies storage and write cost. Compare projected attributes with those actually read; switch to `KEYS_ONLY`/`INCLUDE` and re-fetch base items only when needed.
- **Eventually consistent read used for read-after-write.** A just-written item is missing from a GSI. Detect with a write-then-query test; use a strongly consistent base-table read or make the flow tolerate lag.
- **Conditional-write race.** Two writers overwrite each other because the condition or version token is missing. Detect with concurrent writes; add `ConditionExpression` and map `ConditionalCheckFailedException` to a conflict.
- **Unbounded item collection.** A partition key with no natural bound grows past the 10 GB LSI limit or becomes a hot partition. Split the collection or move the unbounded relation to a GSI.
- **Destructive table or index change on live data.** Deleting or recreating a table or GSI drops data and can take time to backfill. Require a backup, a new-index-then-cutover plan and explicit approval; never test against production.
- **Reporting invented capacity numbers.** Use the documented formulas and measured item sizes; if no measurement exists, mark it an assumption.

Recovery: if a design is already in production, add the new GSI alongside, shadow traffic, compare results, then remove the old index only after the cutover is proven. Never delete an index in the same change that introduces its replacement.

## Verification and completion criteria

The design is complete when:

- every access pattern appears in the matrix with an owning key or index and a concrete `Query` request;
- no pattern requires `Scan` or unbounded client-side sorting, or the exception is documented with its cost;
- item sizes are under 400 KB and key lengths under the documented limits;
- each index has an owning pattern and a justified projection;
- per-pattern read/write estimates and GSI amplification are recorded with assumptions;
- local contract tests pass against seeded data for ordering, pagination, sparse indexes and conditional writes;
- unsupported patterns and the store they would need are named.

If no local DynamoDB endpoint or representative data is available, mark the validation as blocked and say exactly what is missing; do not claim the queries ran.

## Related first-party skills

Load on demand; none is mandatory.

- `dynamodb`: family-level discovery and selection when the task spans modeling and operations.
- `dynamodb-operations`: capacity mode, streams, TTL, backups, transactions and retry handling once the model is fixed.
- `database`: engine-neutral persistence method and engine selection.
- `database-modeling`: relational and general data-modeling method this skill does not replace.
- `database-performance`: query and capacity performance outside the DynamoDB-specific model.
- `database-transactions`: transaction boundaries beyond DynamoDB's 100-action limit.
- `database-migrations`: applying a key or index change to live data.
- `aws`, `aws-data`: account, region and surrounding data-service context.
- `backend-data-access`: repository and data-access boundaries in the application.

## External recommendations

None. No verified DynamoDB external recommendation exists in `catalog/external-skills.yaml` at check time; use official AWS documentation and this skill.

## Sources

Opened 2026-12-08. DynamoDB documentation is continuously updated and has no service version; limits and defaults change, so re-check before quoting.

- Amazon DynamoDB Developer Guide, best practices for partition keys: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html
- Amazon DynamoDB Developer Guide, distributing workload with partition keys: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-uniform-load.html
- Amazon DynamoDB Developer Guide, secondary-index best practices: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-indexes.html
- Amazon DynamoDB Developer Guide, Global Secondary Indexes: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/GSI.html
- Amazon DynamoDB Developer Guide, Local Secondary Indexes and item collections: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/LSI.html
- Amazon DynamoDB Developer Guide, Query: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Query.html and key conditions: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Query.KeyConditionExpressions.html
- Amazon DynamoDB Developer Guide, Scan: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Scan.html
- Amazon DynamoDB Developer Guide, read/write capacity: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/read-write-operations.html
- Amazon DynamoDB Developer Guide, service quotas: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ServiceQuotas.html
- Amazon DynamoDB Developer Guide, working with items: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/WorkingWithItems.html
- Amazon DynamoDB Developer Guide, DynamoDB local: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html
- AWS SDK for JavaScript v3, `@aws-sdk/client-dynamodb` 3.1187.0 read from https://registry.npmjs.org/@aws-sdk/client-dynamodb/latest on 2026-12-08. Confirm the project's lockfile.

## Reference map

| File | Load when |
|---|---|
| [Access patterns](references/access-patterns.md) | You are collecting, writing or reviewing the pattern matrix and per-pattern queries. |
| [Keys and indexes](references/keys-and-indexes.md) | You are choosing partition/sort keys, GSI versus LSI, overloaded keys or projections. |
| [Item collections and hot partitions](references/item-collections-and-hot-partitions.md) | One partition key holds many items, or traffic is skewing to a few keys. |
| [Failure modes](references/failure-modes.md) | A query is slow, expensive, inconsistent or silently scanning. |
| [Sources](references/sources.md) | You need the dated source register and re-check rule. |

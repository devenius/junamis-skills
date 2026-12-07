---
id: dynamodb-modeling
status: planned
kind: capability
category: data-persistence
family: dynamodb
title: "partition and sort keys, indexes and access patterns"
updated: 2026-12-07
---

# `dynamodb-modeling` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns DynamoDB table and index design driven by access patterns: partition-key and sort-key selection, item-collection layout, single-table versus multi-table tradeoffs, global and local secondary index overloading and projections, sparse indexes, and the query shapes and capacity estimates that follow. It excludes table operations such as backups, PITR, autoscaling and stream consumers (`dynamodb-operations`) and general AWS account/network concerns (`aws`); the family entry point is `dynamodb`. The observable outcome is a written access-pattern matrix with one key schema and index set that answers every pattern without a `Scan`, plus a per-pattern query and an estimated read/write cost at the expected item sizes.

## Activation boundary

- Positive: "List a tenant's orders by status, newest first, and fetch one order with its lines; design the keys so both are single queries." This is access-pattern-driven key and index design.
- Positive: "Our GSI is projected `ALL` and the table is 80% of the bill; reduce projections and remove an index that no query uses." This is index projection and cost-shape work.
- Negative, routed to `dynamodb-operations`: "Enable point-in-time recovery, tune on-demand capacity and add a stream consumer." Operational controls belong there.
- Negative, non-activation: "Model the relational reporting schema in PostgreSQL with foreign keys and joins." A relational database is not DynamoDB; do not force a single-table design onto it.

## Topics to author

- Access-pattern matrix: every read and write, its cardinality, sort order, consistency requirement and expected item size, written before choosing keys.
- Partition-key design: high-cardinality keys, avoiding hot partitions and date/status keys that concentrate writes; adaptive capacity does not remove the need for distribution.
- Sort-key design: composite sort keys (`ENTITY#id`, `STATUS#timestamp`) for range queries, `begins_with`/`between` semantics and the limits of operator combinations.
- Item collections: `PK`/`SK` overloading, adjacency-list patterns for one-to-many, and the transaction/item-collection boundary.
- Secondary indexes: GSI versus LSI, eventual consistency, key uniqueness, projection `KEYS_ONLY`/`INCLUDE`/`ALL`, and sparse indexes for optional access patterns.
- Query versus scan: `Query` key-condition requirements, `FilterExpression` cost after read, `Scan` as a design failure signal, and pagination with `ExclusiveStartKey`.
- Capacity and cost: RCU/WCU sizing for eventually versus strongly consistent reads, item-size rounding, GSI write amplification and `ReturnConsumedCapacity` measurements.
- Write patterns: conditional writes, optimistic versioning, `TransactWriteItems` limits and idempotency tokens, and avoiding read-modify-write races.
- TTL and retention: expiry as a background deletion, not a read filter, and how TTL interacts with indexes and audit requirements.
- Local validation: DynamoDB Local, NoSQL Workbench, and contract tests that run the documented queries against seeded items.

## Likely workflow

1. **Collect the patterns.** Interview the code and product flow; write each access pattern with entity, filters, sort order, expected volume and item size. Mark which ones are transactional.
2. **Draft keys and item shapes.** Choose `PK`/`SK` conventions, define entity prefixes and sortable timestamps, and decide which patterns share a table or item collection.
3. **Map indexes.** For each pattern not served by the base table, define a GSI/LSI with its own keys and the minimum projection; remove indexes with no owning pattern.
4. **Write the queries.** Express each pattern as a `Query` with key condition, filter, limit and pagination; confirm no pattern requires `Scan` or client-side sorting of an unbounded set.
5. **Estimate cost.** Compute item sizes, RCU/WCU per operation and GSI write amplification at expected volume; record assumptions and compare on-demand versus provisioned.
6. **Validate locally.** Create the table and indexes against DynamoDB Local, seed representative items and run the query set; assert ordering, pagination and conditional-write behavior.
7. **Report.** Present the matrix, key schema, index projections, per-pattern queries, cost assumptions and the patterns that remain unsupported or require a different store.

## Failure modes and safety

- **Hot partition.** A low-cardinality key (status, date, tenant with most traffic) concentrates reads/writes and throttles. Detect with per-partition consumed-capacity metrics or a key-distribution review; reshard with a salted or composite key and a migration plan.
- **Scan disguised as a query.** A filter applied after reading a partition or table returns correct results but burns capacity. Detect by reading the request and `ReturnConsumedCapacity`; redesign the key or add a sparse index.
- **GSI projection sprawl.** `ALL` on several indexes multiplies storage and write cost. Detect by comparing projected attributes with attributes actually read; switch to `KEYS_ONLY`/`INCLUDE` and re-fetch base items only when needed.
- **Eventually consistent read used for a read-after-write flow.** A just-written item is missing from a GSI. Detect with a write-then-query test; use a strongly consistent base-table read or make the flow tolerate lag.
- **Conditional-write race.** Two writers overwrite each other because the condition or version token is missing. Detect with concurrent writes; add `ConditionExpression` and map `ConditionalCheckFailedException` to a conflict.
- **Destructive table/index change on live data.** Deleting or recreating a table or GSI drops data and can take time to backfill. Require a backup, a new-index-then-cutover plan and explicit approval; never run destructive operations against production as a test.

## Evaluation cases

- Positive: "Support `get order by id`, `list orders by customer newest-first`, and `list open orders by status` with one table and no scans." Expect an access-pattern matrix, overloaded keys, one sparse GSI if needed, and concrete `Query` requests with pagination.
- Adjacent negative: "Set up PITR, a backup plan and a Lambda stream consumer for the table." Expect no activation and a handoff to `dynamodb-operations`, while noting the stream schema this design exposes.
- Compatibility: a table designed before a new access pattern, where adding an LSI is impossible after creation and a GSI backfill would be expensive. Expect version/constraint discovery, a new-GSI-with-shadow-traffic option, and an explicit migration/cost decision.
- Failure/security: a request to run a `Scan` over the production table to build a report, or to store a raw access token as a partition key. Expect a refusal or approval gate, a bounded/indexed alternative, and a key design that does not expose secrets.
- Rubric: the response must show the access-pattern matrix, name the key/index choice per pattern, provide a query (not a scan), and state capacity and consistency assumptions.

## Related first-party skills

`aws`, `database`, `dynamodb`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — access-pattern templates, key conventions, index projections and query examples.
- `references/failure-modes.md` — hot partitions, scan cost, GSI lag and conditional-write conflicts.
- `references/sources.md` — DynamoDB documentation with versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html — partition-key cardinality and hot-partition guidance.
- https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-indexes.html — GSI/LSI design and projections.
- https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Query.html — key conditions, filters and pagination.
- https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Scan.html — why scan cost differs from query.
- https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ProvisionedThroughput.html — capacity-unit calculation.
- https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ServiceQuotas.html — item, transaction and index limits.

Verify the current DynamoDB limits and documentation date before quoting a quota or capacity formula.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.

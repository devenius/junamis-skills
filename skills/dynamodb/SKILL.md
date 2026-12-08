---
name: dynamodb
description: "Use for broad DynamoDB work that crosses concerns: assessing a table or workload, reviewing keys, indexes, capacity, consistency, streams, TTL and backups together, or deciding which DynamoDB capability applies. Discovers the SDK version, capacity mode, key schema, indexes and access patterns first, then selects the smallest useful child instead of loading every DynamoDB skill."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: dynamodb
  category: data-persistence
  kind: framework
---

# DynamoDB

DynamoDB is a managed, partitioned NoSQL database: the key schema decides how data and traffic are distributed, the capacity mode decides how throughput is billed and throttled, and secondary indexes and streams add their own consistency and cost behaviour. Most incidents come from treating it as a drop-in document store: a low-cardinality partition key concentrates writes, a `Scan` hides behind a filter, a GSI is projected `ALL` and doubles write cost, or a conditional write is retried without understanding whether the first attempt succeeded. This family establishes the actual table facts first, then routes the work to one capability.

## Purpose and activation

Outcome: a named table or workload whose SDK version, region, capacity mode, key schema, indexes, consistency requirements, stream/TTL/backup state and access patterns are recorded, with one owning capability selected from evidence.

Activate when:

- the request is broad ("review our DynamoDB setup", "this table is slow and expensive", "we are adding a new entity and need to know if it fits") and no single child owns it;
- several concerns interact: key design, index projections, capacity, consistency, retention and backup;
- a new table or workload needs a baseline before code or an infrastructure change is written;
- the capacity mode, SDK version, index topology or access-pattern list must be discovered before routing, or the correct capability is not obvious.

Deactivate once the task resolves to one concern. A key/index/access-pattern design question is `dynamodb-modeling`; a capacity, stream, TTL, backup, transaction or error-handling question is `dynamodb-operations`.

## When not to use

- **Generic persistence or engine choice, no DynamoDB constraint yet**: use `database`.
- **AWS account, networking, IAM policy design, compute or deployment**: use `aws` and its children; this family covers the DynamoDB service surface only.
- **Portable SQL, relational modeling, joins or migrations**: use `sql`, `database-modeling` or `database-migrations`.
- **Key schema, GSI/LSI design, single-table layout, item collections or sparse indexes**: use `dynamodb-modeling`.
- **Capacity mode, autoscaling, streams, TTL, backups/PITR, transactions, retries or cost monitoring**: use `dynamodb-operations`.
- **A live outage**: stabilize with `reliability-incident-response` first; resume design after recovery.
- **You are asked to run a destructive production command without approval**: stop at a reviewed plan and name the exact command the user may run.

## Project discovery

Discovery is read-only and comes before any recommendation. Record what was inspected, what the user reported, and what remains unknown.

| Area | What to establish |
|---|---|
| SDK and language | AWS SDK for JavaScript v3 (for example `@aws-sdk/client-dynamodb` and `@aws-sdk/lib-dynamodb`), boto3, Java v2, Go v2, or raw HTTP. Record the package and version from the lockfile, not from memory. |
| Region and endpoint | Region, account, endpoint override, and whether DynamoDB Local, ExtendDB or the web service is targeted. A local result is not a production result. |
| Capacity mode | On-demand or provisioned; if provisioned, table and GSI read/write units, autoscaling minimum/maximum/target; if on-demand, any configured maximum throughput. |
| Key schema | Partition key and optional sort key attributes and types; item-collection convention; maximum key lengths actually used. |
| Indexes | Every GSI and LSI: key schema, projection (`KEYS_ONLY`/`INCLUDE`/`ALL`), index status, and which access pattern owns each one. |
| Access patterns | Reads and writes the application performs, their filters, sort order, consistency requirement, volume and expected item size. Mark which ones are transactional. |
| Consistency | Where the code relies on read-after-write, uses `ConsistentRead`, queries a GSI, or reads a stream. |
| Data lifecycle | Streams enabled and view type, TTL attribute, PITR state and recovery window, on-demand backups, export usage, retention requirements. |
| Security | IAM principals and resource scopes, encryption at rest, VPC endpoint use, whether credentials or tokens are stored in items. |
| Change context | Environment, freeze window, approver, rollback target, data-loss boundary and acceptance evidence. |

Read-only checks:

```bash
aws dynamodb describe-table --table-name <name>
aws dynamodb describe-continuous-backups --table-name <name>
aws dynamodb describe-time-to-live --table-name <name>
aws dynamodb list-tags-of-resource --resource-arn <table-arn>
```

If the table cannot be reached, work from infrastructure-as-code, the repository and reported versions, and mark every live-state claim as inferred.

## Workflow

1. **Discover the table.** Complete the discovery table. Separate observed facts from assumptions and name the evidence still missing.
2. **Frame the outcome.** One sentence plus an acceptance check, for example "the order list query returns newest-first without a Scan, and p99 stays under the agreed budget".
3. **Classify the concern.** Split the request into modeling (keys, indexes, access patterns) and operations (capacity, consistency, retention, backup, error handling). Rank by data-loss and security risk before performance.
4. **Select the minimum children.** Use the table below. Name each rejected child and why; a task rarely needs both.
5. **Baseline before change.** Capture current consumed capacity, throttles, item sizes, index sizes, backup age and stream lag where applicable. Without a baseline a change cannot be shown to help.
6. **Sequence by risk.** Contain data-loss and security risk first, then fix the key/index design, then capacity and retention, then cost optimization.
7. **Delegate detail.** Keep cross-child decisions here; let each child own its method, references and verification.
8. **Verify end to end.** Run the documented queries against representative data, check consumed capacity, and confirm backup/restore or stream behaviour where relevant.
9. **Report.** Table identity, SDK version, capacity mode, selected and rejected children, evidence, rollback or containment, and open decisions.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `dynamodb-modeling` | Key schema, sort-key design, GSI/LSI, projections, single-table layout, item collections, sparse indexes, hot partitions, item-size limits, query-versus-scan. | The schema is fixed and only capacity, retention, backup or error handling changes. |
| `dynamodb-operations` | Capacity mode and autoscaling, streams, TTL, backups/PITR, transactions, retry/backoff, conditional-write handling, cost monitoring. | The problem is which key or index answers an access pattern. |

### Sequencing and non-selection

1. **Contain risk**: stop unbounded writes, remove secrets from keys, confirm backups exist.
2. **Fix the model**: keys and indexes are expensive to change after data exists; a capacity tweak cannot repair a hot partition.
3. **Tune operations**: capacity mode, autoscaling, streams, TTL and alerts.
4. **Re-verify**: run the acceptance check and state what was not exercised.

Record non-selection explicitly: "no `dynamodb-operations` because keys and projections are the question", "no `dynamodb-modeling` because the schema is fixed and this is a throughput incident". A non-selection reason is a decision, not an omission.

## Correctness, security and operations

### Correctness and limits

- An item is at most 400 KB (409,600 bytes), including attribute names. A partition-key value is at most 2,048 bytes and a sort-key value at most 1,024 bytes. Exceeding any of these fails the write; it is not truncated.
- Capacity is item-size based: reads round up to 4 KB, writes to 1 KB. One RCU is one strongly consistent read per second (or two eventually consistent reads) for an item up to 4 KB; one WCU is one write per second for an item up to 1 KB.
- A single partition serves about 3,000 read units and 1,000 write units per second. Adaptive capacity helps, but one hot key still throttles at that partition's limit.
- `Query` and `Scan` return at most 1 MB per page and must be paginated with `LastEvaluatedKey`/`ExclusiveStartKey`. A filter is applied after the read, so it does not reduce consumed capacity.
- A `Query` requires a partition-key equality condition; the sort key supports `=`, `<`, `<=`, `>`, `>=`, `BETWEEN` and `begins_with`. Anything else becomes a filter or a `Scan`.
- Base-table and LSI reads can be strongly consistent; GSI and stream reads are always eventually consistent.
- Transactions are all-or-nothing across up to 100 actions and 4 MB, cost twice the underlying item capacity, and are not supported across Regions or on indexes.
- Streams retain records for 24 hours. TTL deletes run in the background, typically within a few days, and do not consume write capacity in the source Region. PITR keeps 35 days by default, configurable from 1 to 35, at per-second granularity, and restores into a new table.

### Security

- Least-privilege IAM: scope actions and resources to the table and indexes actually used. Separate read-only, application and administrative roles.
- Never store raw access tokens, passwords or personal data as partition keys or in items where an index or stream would replicate them.
- Encryption at rest is on by default for tables; confirm the account's key policy if a customer-managed key is required. Use TLS endpoints and VPC endpoints where the network policy requires them.
- Discovery is read-only. Do not widen permissions to inspect a table, and never print credentials, tokens or item contents in logs.
- Conditional writes protect invariants; they are not authorization. Enforce tenant and user scope in the key design and the IAM layer together.

### Capacity and cost

- On-demand is the default and recommended starting mode. A new on-demand table can sustain about 4,000 writes/s and 12,000 reads/s; it instantly accommodates up to double the previous peak, and growth beyond that may throttle if it happens within 30 minutes.
- Provisioned tables need enough capacity for the table and every GSI; a GSI with insufficient write capacity throttles writes to the base table.
- You can switch provisioned to on-demand up to four times in a 24-hour window; on-demand to provisioned is allowed at any time. Plan the switch; it can take several minutes.
- GSIs add storage and write amplification. A projection is a cost decision, not a convenience.

## Failure modes and recovery

- **Assuming on-demand means unlimited.** A hot partition or an account-level request quota still throttles. Diagnose with throttling reasons and consumed-capacity metrics, then fix the key or request distribution.
- **Treating a Scan with a filter as a query.** It returns correct rows while burning capacity. Read the request and `ReturnConsumedCapacity`; redesign the key or add a sparse index.
- **Designing indexes before access patterns.** Extra indexes cost writes forever. Write the access-pattern matrix first and remove indexes no pattern owns.
- **Ignoring GSI lag after a write.** A read-after-write flow that queries a GSI may miss the item. Read the base table strongly consistently or make the flow tolerate lag.
- **Retrying a non-idempotent write blindly.** On a 500 or timeout a single-item write may have succeeded. Read the item or use a condition, and prefer `TransactWriteItems` with a client token when idempotency is required.
- **Enabling TTL and assuming immediate deletion.** Expired items can still be read until the background delete runs; filter them out when correctness requires it.
- **Changing capacity mode without a baseline.** Preserved autoscaling settings, previous peaks and warm throughput all affect the result. Capture metrics first.
- **Destructive operations without approval.** Table or index deletion, restore-over, and capacity cuts on a live table need explicit approval and a verified backup. State the exact command and blast radius.
- **Reporting unverified measurements.** Never invent throughput, latencies, item counts or quotas. Mark the work `blocked` and name the missing evidence.

Recovery: stop at the agreed threshold; do not improvise on a live table. When a claim depends on an unverified fact, label it as an assumption and give the check that would confirm it.

## Verification and completion criteria

The family task is complete when:

- the SDK version, region, capacity mode, key schema, indexes, consistency requirements and lifecycle state are recorded from evidence;
- selected and rejected children are justified, and the smallest set was used;
- every proposed change has a verification method and an expected observation;
- a rollback or containment path exists for every irreversible step;
- no check is reported as passed unless it was actually run.

Evidence to capture, as applicable:

```bash
aws dynamodb describe-table --table-name <name>
aws dynamodb describe-continuous-backups --table-name <name>
aws dynamodb describe-time-to-live --table-name <name>
```

Then run the application's documented queries against representative data and record `ReturnConsumedCapacity`, pagination behaviour and any throttling. If no table or environment is available, set `status: blocked` and name the environment, data and access needed.

## Related first-party skills

Load on demand; none is mandatory. Both DynamoDB children are ready; `database` and `aws` are ready family-level skills.

- `dynamodb-modeling`: access-pattern-first key design, single-table layout, GSIs/LSIs, projections, sparse indexes, hot partitions and item-size limits.
- `dynamodb-operations`: capacity modes, autoscaling, streams, TTL, backups/PITR, transactions, retry/backoff and cost monitoring.
- `database`: engine-neutral persistence method and engine selection.
- `database-modeling`, `database-performance`, `database-reliability`, `database-security`, `database-transactions`: cross-engine depth this family deliberately does not duplicate.
- `aws`, `aws-data`, `aws-operations`: account, region, IAM, networking and deployment context around the table.
- `observability`: metrics, logs and alerting when the DynamoDB work becomes an operational signal.
- `reliability`, `reliability-incident-response`: when a throttling or data-loss risk becomes an outage.

## External recommendations

None. `catalog/external-skills.yaml` has no verified DynamoDB recommendation at check time, so use official AWS documentation and this family.

## Sources

Opened 2026-12-08. DynamoDB documentation is continuously updated and has no service version number; quotas and defaults change, so re-check a number before quoting it.

- Amazon DynamoDB Developer Guide, service quotas: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ServiceQuotas.html
- Amazon DynamoDB Developer Guide, read/write capacity: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ProvisionedThroughput.html and https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/read-write-operations.html
- Amazon DynamoDB Developer Guide, on-demand capacity mode: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/on-demand-capacity-mode.html
- Amazon DynamoDB Developer Guide, switching capacity modes: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-switching-capacity-modes.html
- Amazon DynamoDB Developer Guide, read consistency: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.ReadConsistency.html
- Amazon DynamoDB Developer Guide, working with items and conditional writes: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/WorkingWithItems.html
- Amazon DynamoDB Developer Guide, transactions: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html
- Amazon DynamoDB Developer Guide, Streams: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Streams.html
- Amazon DynamoDB Developer Guide, TTL: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html
- Amazon DynamoDB Developer Guide, point-in-time recovery: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/PointInTimeRecovery.html
- Amazon DynamoDB Developer Guide, error handling: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Programming.Errors.html
- AWS SDK for JavaScript v3, `@aws-sdk/client-dynamodb` 3.1187.0 read from https://registry.npmjs.org/@aws-sdk/client-dynamodb/latest on 2026-12-08. Confirm the project's own lockfile version.

## Reference map

| File | Load when |
|---|---|
| [Table model](references/table-model.md) | You need keys, indexes, item size, capacity arithmetic or the Query/Scan distinction. |
| [Capacity and consistency](references/capacity-and-consistency.md) | You must choose on-demand versus provisioned, reason about consistency, or estimate cost. |
| [Family selection](references/family-selection.md) | You must decide between modeling and operations, or combine them in the right order. |
| [Failure modes](references/failure-modes.md) | The table is slow, expensive, throttling or returning unexpected data. |
| [Sources](references/sources.md) | You need the dated source register and the rule for re-checking a version-specific claim. |

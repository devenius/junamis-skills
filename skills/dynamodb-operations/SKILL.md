---
name: dynamodb-operations
description: "Use for running DynamoDB in production: choosing on-demand versus provisioned capacity, autoscaling, DynamoDB Streams, TTL, on-demand backups and point-in-time recovery, transactions, retry/backoff, conditional-write conflict handling and cost monitoring. Discovers the table's current mode, metrics, stream/TTL/backup state and SDK version before changing anything."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: dynamodb
  category: data-persistence
  kind: capability
---

# DynamoDB operations

The operational surface of DynamoDB is where cost and availability are decided: an on-demand table is not unlimited, a GSI can throttle the base table, a stream consumer can fall behind, TTL does not delete on time, and a retried write is not automatically idempotent. This skill establishes the current mode, metrics and lifecycle settings, then makes the smallest change with a measurable before-and-after.

## Purpose and activation

Outcome: a documented change to capacity, consistency, retention, backup or error handling, backed by metrics, with a rollback path and an explicit statement of what was not verified.

Activate for:

- "Our DynamoDB bill doubled; decide between on-demand, provisioned with autoscaling, and reserved capacity."
- "Enable point-in-time recovery, a backup plan and a stream consumer for the table."
- "Writes are throttling on the GSI even though the table has spare capacity."
- "We get `ConditionalCheckFailedException` and duplicate charges; make the writes idempotent."
- "Expired items are still returned; tune TTL and the read path."
- A review of retry policy, consumed-capacity metrics or per-table cost.

## When not to use

- **Key schema, index choice, projections, single-table layout or hot-partition redesign**: use `dynamodb-modeling`.
- **Broad DynamoDB assessment across modeling and operations**: start with `dynamodb`.
- **Generic AWS account quotas, IAM policy design, VPC endpoints or deployment**: use `aws` and its children.
- **General database backup, replication or incident theory**: use `database-reliability` or `reliability-incident-response`.
- **Application-level transaction boundaries beyond DynamoDB's limits**: use `database-transactions`.
- **Metrics, logs and alerting platform design**: use `observability` and its children.
- **Secret storage or key management**: use `security-secrets`.

## Project discovery

Record evidence before changing anything. A capacity or retention change without a baseline cannot be evaluated.

| Area | What to establish |
|---|---|
| Table and indexes | `aws dynamodb describe-table`: billing mode, provisioned units, GSI/LSI list and status, stream settings, table size, item count. |
| Capacity mode | On-demand or provisioned; any on-demand maximum throughput; autoscaling min/max/target; recent mode switches. |
| Consumption | CloudWatch `ConsumedReadCapacityUnits`, `ConsumedWriteCapacityUnits`, `ThrottledRequests`, `ReadThrottleEvents`, `WriteThrottleEvents`, per table and index. |
| Hot keys | CloudWatch Contributor Insights or a key-distribution review; throttling reasons from the error response. |
| Streams | Enabled, view type, latest stream ARN, consumer(s), iterator age, shard count, error rate. |
| TTL | Enabled, attribute name, expired-item backlog, whether readers filter expired items. |
| Backup | PITR enabled and recovery period, on-demand backups, last restore test, AWS Backup plan, export usage. |
| Consistency | Where the application uses `ConsistentRead`, queries GSIs, or relies on read-after-write. |
| Writes | Conditional expressions, transaction usage, idempotency tokens, retry configuration, SDK version. |
| Cost context | Tagging, Cost Explorer view, storage and index sizes, request volume, data transfer. |
| Change context | Environment, freeze window, approver, rollback target, data-loss boundary, acceptance metric. |

Read-only baseline:

```bash
aws dynamodb describe-table --table-name <name>
aws dynamodb describe-continuous-backups --table-name <name>
aws dynamodb describe-time-to-live --table-name <name>
aws cloudwatch get-metric-statistics --namespace AWS/DynamoDB --metric-name ThrottledRequests \
  --dimensions Name=TableName,Value=<name> --start-time <iso> --end-time <iso> --period 300 \
  --statistics Sum
```

## Workflow

1. **Discover the current state.** Complete the table above and separate observed metrics from assumptions.
2. **Frame the outcome.** One sentence plus a metric, for example "no write throttles at peak, and the monthly cost does not increase".
3. **Classify the concern.** Capacity, lifecycle (streams/TTL/backup), correctness/transactions, error handling or cost.
4. **Establish a baseline.** Capture at least one full peak cycle of consumed capacity, throttles, stream age and storage.
5. **Choose the smallest change.** Prefer a configuration change over a data migration, and one change at a time.
6. **Plan rollback.** Capacity mode switches, TTL and stream changes are recoverable in different ways; PITR restores into a new table.
7. **Apply with approval.** Production changes are run by the user or under the agreed change process; never use production credentials or traffic in a test.
8. **Verify after.** Compare the same metrics over the same window and state what was not exercised.
9. **Report.** Change, evidence before/after, cost effect, rollback, residual risk.

### Capacity mode decision

| Situation | Default | Alternative |
|---|---|---|
| New or spiky workload, unknown traffic | On-demand | Provisioned once traffic is predictable and cost matters. |
| Steady, predictable load with cost sensitivity | Provisioned plus autoscaling, target utilisation around 70% | On-demand for bursts; reserved capacity for long-term steady load. |
| Traffic grew past the previous peak fast | On-demand, but warm or pace growth | Pre-warm, or provision for the expected peak. |
| Tight cost cap on on-demand | On-demand with a configured maximum throughput | It throttles above the cap; size it deliberately. |

Facts to respect: a new on-demand table can sustain about 4,000 writes/s and 12,000 reads/s, instantly accommodates up to double the previous peak, and may throttle growth beyond that within 30 minutes. Provisioned default quota is 40,000 read/write capacity units per table and 80,000 per account; on-demand has a 40,000 request-unit per-table default. You can switch provisioned to on-demand up to four times in 24 hours; on-demand to provisioned at any time. Autoscaling reacts to a breached target for two consecutive minutes and CloudWatch alarm delay adds more.

### Lifecycle settings

- **Streams.** Choose the view type deliberately: `KEYS_ONLY`, `NEW_IMAGE`, `OLD_IMAGE` or `NEW_AND_OLD_IMAGES`. Records are retained for 24 hours and ordered per item, not across a partition. A stream has no performance impact on the table, but a slow consumer still falls behind. Set alarms on iterator age and consumer errors. A Lambda event source mapping processes each shard in order and can raise `ParallelizationFactor` up to 10 while preserving per-item order.
- **TTL.** The attribute must be a Number holding Unix epoch seconds. Deletion is a background process, typically within a few days, and consumes no write capacity in the source Region. Expired items can still be read until deleted; filter them when correctness requires it. TTL deletes appear in streams as service deletions, and global-table replication of those deletes does consume replicated write capacity.
- **Backups.** PITR gives per-second recovery within a 35-day default window (1–35 configurable) and restores to a new table, including cross-Region restore. On-demand backups cover longer retention. A backup is unproven until a restore has been rehearsed; record the date, scope and result. Restore quotas apply (50 concurrent restores up to 50 TB through DynamoDB, 25 TB through AWS Backup by default).

### Transactions and conditional writes

- `TransactWriteItems` and `TransactGetItems` group up to 100 actions and 4 MB, all-or-nothing, within one Region and not on indexes. Each item consumes twice the underlying capacity, even when the transaction is cancelled.
- Supply a `ClientRequestToken` for idempotency; it is valid for 10 minutes and a changed parameter inside that window returns `IdempotentParameterMismatch`.
- A failed `TransactWriteItems` raises `TransactionCanceledException` with per-item `CancellationReasons`. The SDK does not retry it; inspect the reasons before retrying.
- Conditional writes evaluate against the latest item. A failed condition still consumes write capacity, and the response carries no capacity details. `ReturnValuesOnConditionCheckFailure=ALL_OLD` returns the current item so the caller can decide.
- A conditional check on the same attribute being updated is idempotent; a bare counter increment is not.

### Error handling

| Error | Meaning | Action |
|---|---|---|
| `ProvisionedThroughputExceededException` | Table or GSI capacity exceeded | Retry with exponential backoff and jitter; add capacity or fix the key if it persists. |
| `ThrottlingException` | Request rate or on-demand limit exceeded | Same; inspect `ThrottlingReason` for the resource and limit. |
| `RequestLimitExceeded` | Account-level request quota exceeded | Back off, then request a quota increase or reduce volume. |
| `ConditionalCheckFailedException` | Condition false at the latest value | Do not retry blindly; re-read and resolve the conflict. |
| `TransactionConflictException` | A concurrent operation touched the item | Retry the whole transaction with backoff. |
| `TransactionCanceledException` | A condition/conflict/validation inside a transaction failed | Inspect `CancellationReasons`; retry only the retryable ones. |
| `InternalServerError` (500) | Unknown outcome, especially for writes | Re-read the item or use an idempotent conditional/transactional write before retrying. |
| `ServiceUnavailable` (503) | Temporary service issue | Retry with backoff. |
| `ValidationException` | Request is malformed or exceeds a limit | Fix the request; do not retry. |

The SDKs retry retryable errors automatically with exponential backoff. Configure the retry budget deliberately, add jitter for concurrent clients, and cap total retry time around the point where the request is more likely too large than too fast. `BatchWriteItem` and `BatchGetItem` return `UnprocessedItems`/`UnprocessedKeys`; retry those with backoff rather than assuming the batch succeeded.

## Correctness, security and operations

- Capacity and item size are coupled: reads round to 4 KB, writes to 1 KB, so trimming an item can halve its cost. Measure before optimizing.
- GSI capacity is separate; a write to the base table still needs enough capacity on every affected GSI or it throttles.
- Strongly consistent reads cost twice an eventually consistent read and are unavailable on GSIs and streams.
- Least-privilege IAM for operational automation: describe and backup permissions are not the same as delete or restore. Production restores create a new table and need a cutover decision.
- Do not print item contents, tokens or credentials in logs or reports.
- On-demand tables are still bounded by per-partition and account limits; capacity mode is not a substitute for key distribution.

## Failure modes and recovery

- **Switching capacity mode without a baseline.** Previous peaks, warm throughput and preserved autoscaling settings decide the result. Capture metrics and switch in a window you can watch.
- **GSI throttling the base table.** The table looks fine while writes fail. Check per-index `WriteThrottleEvents` and give the GSI enough write capacity.
- **Retrying a non-idempotent write.** A 500 or timeout may have succeeded. Re-read, use a condition, or use a transactional write with a client token.
- **Retry storm.** Many clients retrying without jitter amplify the throttle. Cap attempts, add jitter and shed load.
- **TTL assumed immediate.** Expired items remain readable. Filter them in queries or accept the delay explicitly.
- **Stream consumer lag.** Shards split, a poison record blocks a shard, or concurrency is too low. Alarm on iterator age, use a dead-letter path, and raise parallelism deliberately.
- **Unproven backup.** PITR enabled is not a tested restore. Rehearse into a scratch table and record the result.
- **PITR disabled and re-enabled.** The recoverable window resets; only the latest restore point is immediately available.
- **Cost surprise from indexes and storage.** GSIs duplicate attributes and consume write capacity. Review projections with `dynamodb-modeling`.
- **Destructive or production action without approval.** Restores, table deletion, TTL backfills and capacity cuts need explicit approval, a verified backup and a named rollback.

Recovery: stop at the agreed threshold; do not improvise on a live table. If a change made things worse, revert it and compare metrics; if data is at risk, restore into a new table rather than overwriting the source.

## Verification and completion criteria

The operational change is complete when:

- the before/after window and metric are recorded, and the outcome is measured rather than assumed;
- capacity mode, autoscaling, stream, TTL and backup state match the documented intent;
- retry and idempotency behaviour is covered by a test with a simulated throttle, timeout and conflict;
- a restore has been rehearsed if backups were part of the change, or the gap is stated;
- cost impact is estimated from measured usage, not guessed prices;
- rollback is documented and the residual risk is named.

Suggested checks:

```bash
aws dynamodb describe-table --table-name <name>
aws dynamodb describe-continuous-backups --table-name <name>
aws dynamodb describe-time-to-live --table-name <name>
aws dynamodb list-backups --table-name <name>
```

Run the application's smoke test with `ReturnConsumedCapacity` and inspect CloudWatch throttling and iterator-age metrics after the change. If no environment is available, mark the work blocked and name the access needed. Never claim a metric, restore or consumer test ran unless its output was observed.

## Related first-party skills

Load on demand; none is mandatory.

- `dynamodb`: family-level discovery and selection across modeling and operations.
- `dynamodb-modeling`: key, index and access-pattern design that capacity and streams depend on.
- `database`: engine-neutral persistence method and engine selection.
- `database-reliability`: backup, restore and durability reasoning beyond DynamoDB specifics.
- `database-transactions`: transaction boundaries and isolation beyond DynamoDB's API limits.
- `database-performance`: general query and capacity performance method.
- `aws`, `aws-operations`, `aws-data`: account, region, IAM and surrounding data-service context.
- `observability`, `observability-metrics`, `observability-reliability`: metrics, alarms and dashboards for throttling, latency and stream lag.
- `devops-cost`: cost governance and tagging beyond the DynamoDB bill.
- `reliability`, `reliability-incident-response`, `reliability-rollback`: when throttling or data loss becomes an incident.
- `security-secrets`, `authentication-authorization`: credentials and access control around the table.

## External recommendations

None. No verified DynamoDB external recommendation exists in `catalog/external-skills.yaml` at check time; use official AWS documentation and this skill.

## Sources

Opened 2026-12-08. DynamoDB documentation is continuously updated and has no service version; quotas, defaults and pricing change, so re-check before quoting.

- Amazon DynamoDB Developer Guide, provisioned capacity: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ProvisionedThroughput.html
- Amazon DynamoDB Developer Guide, on-demand capacity mode: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/on-demand-capacity-mode.html
- Amazon DynamoDB Developer Guide, switching capacity modes: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-switching-capacity-modes.html
- Amazon DynamoDB Developer Guide, read/write operations: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/read-write-operations.html
- Amazon DynamoDB Developer Guide, service quotas: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ServiceQuotas.html
- Amazon DynamoDB Developer Guide, Streams: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Streams.html
- Amazon DynamoDB Developer Guide, TTL: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html
- Amazon DynamoDB Developer Guide, point-in-time recovery: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/PointInTimeRecovery.html
- Amazon DynamoDB Developer Guide, transactions: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html
- Amazon DynamoDB Developer Guide, error handling: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Programming.Errors.html
- Amazon DynamoDB Developer Guide, conditional writes: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/WorkingWithItems.html
- Amazon DynamoDB Developer Guide, read consistency: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.ReadConsistency.html
- AWS SDK for JavaScript v3, `@aws-sdk/client-dynamodb` 3.1187.0 read from https://registry.npmjs.org/@aws-sdk/client-dynamodb/latest on 2026-12-08. Confirm the project's lockfile.

## Reference map

| File | Load when |
|---|---|
| [Capacity and scaling](references/capacity-and-scaling.md) | You are choosing a capacity mode, sizing autoscaling, or diagnosing throttling. |
| [Data lifecycle](references/data-lifecycle.md) | You are configuring streams, TTL, backups, PITR or restore. |
| [Transactions and errors](references/transactions-and-errors.md) | You need idempotency, conditional writes, retry policy or transaction cancellation handling. |
| [Cost monitoring](references/cost-monitoring.md) | You must attribute, measure or reduce DynamoDB spend. |
| [Sources](references/sources.md) | You need the dated source register and re-check rule. |

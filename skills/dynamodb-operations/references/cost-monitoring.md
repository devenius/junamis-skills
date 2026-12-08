# Cost monitoring

## What drives the bill

- Read and write request units (on-demand) or provisioned unit-hours (provisioned), for tables and every GSI.
- Storage for tables, GSIs and LSIs, including 100 bytes overhead per index item.
- Streams reads, backups, PITR, exports, restores and data transfer.
- Reserved capacity discounts for steady provisioned baseline.

Do not quote prices; read them from https://aws.amazon.com/dynamodb/pricing/ at the time of the review.

## Metrics to watch

| Signal | Source | What it tells you |
|---|---|---|
| Consumed read/write units | CloudWatch `AWS/DynamoDB` | Where request volume goes, per table and index |
| Throttled requests, throttle events | CloudWatch | Whether demand exceeds capacity |
| Provisioned vs consumed | CloudWatch | Over- or under-provisioning |
| Storage size | CloudWatch / `DescribeTable` | Growth and index duplication |
| GSI consumed writes | CloudWatch per index | Write amplification |
| Stream iterator age | CloudWatch / Lambda | Consumer backlog |
| PITR and backup size | Backup console / Cost Explorer | Retention cost |
| Cost by tag | Cost Explorer | Attribution to product or tenant |

## Attribution

- Tag tables with owner, environment, product and cost center.
- Separate shared tables from per-tenant tables in the cost view.
- Attribute GSI cost to the access pattern that owns the index.
- Watch data transfer and cross-Region replication separately.

## Reducing cost

1. Remove unused indexes and shrink projections (`ALL` → `INCLUDE`/`KEYS_ONLY`).
2. Trim item size; capacity rounds up aggressively.
3. Avoid `Scan` for routine work; use `Query` or export.
4. Right-size capacity mode and autoscaling using a full peak cycle.
5. Use reserved capacity for a stable provisioned baseline.
6. Cache repeated reads when staleness is acceptable.
7. Use TTL/export/archive for cold data instead of keeping it hot.
8. Bound on-demand maximum throughput where runaway cost is a risk.

## Review checklist

- Is there a baseline of consumed capacity per table and index?
- Is every index owned by an access pattern?
- Is storage growth explained (items vs index duplication)?
- Is the capacity mode justified by traffic shape, not habit?
- Are backup and PITR retention deliberate?
- Is there an alarm for cost anomalies?
- Is the estimate from measured units, not guessed prices?

## Honesty rules

- Never present an estimated saving as measured.
- State the measurement window and the metric.
- If cost data is unavailable, say so and list the required access.

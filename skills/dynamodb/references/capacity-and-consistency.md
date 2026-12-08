# Capacity and consistency

This reference covers the arithmetic and mode choices that the family must keep consistent across its children.

## Capacity units

- One **read capacity unit (RCU)** = one strongly consistent read per second for an item up to 4 KB, or two eventually consistent reads per second for the same size.
- One **write capacity unit (WCU)** = one write per second for an item up to 1 KB.
- Read item sizes round up to the next 4 KB; write item sizes round up to the next 1 KB.
- Transactional reads and writes consume twice the underlying item capacity.
- A GSI has its own capacity. An update that changes an indexed key can require a delete plus a put on the index.
- An LSI shares the base table's capacity.
- A failed conditional write still consumes write capacity based on the existing item size (minimum 1).

Example: an 8 KB item read strongly consistently costs 2 RCU; read eventually consistently it costs 1 RCU; read transactionally it costs 4 RCU. A 2 KB write costs 2 WCU, or 4 WCU transactionally.

## Capacity modes

| Mode | Billing | Strengths | Watch |
|---|---|---|---|
| On-demand | Per read/write request unit | No planning, scales with traffic, default and recommended | Per-table default 40,000 request units; per-partition ceiling still applies; growth beyond double the previous peak within 30 minutes can throttle. |
| Provisioned | Per provisioned unit-hour, plus reserved capacity | Predictable cost at steady load, autoscaling | Idle capacity is billed; GSI needs its own capacity; 40,000 per table and 80,000 per account by default. |

- New on-demand tables can sustain about 4,000 writes/s and 12,000 reads/s, then scale to double the previous peak.
- Provisioned to on-demand: up to four switches in a 24-hour rolling window. On-demand to provisioned: any time.
- Autoscaling targets utilisation (AWS recommends 70%), reacts after two consecutive minutes above target, and CloudWatch alarm delay adds latency.
- Maximum on-demand throughput can be configured per table or GSI to bound cost; requests above it throttle.

## Consistency choices

| Read | Cost | Where available |
|---|---|---|
| Eventually consistent (default) | 0.5 RCU per 4 KB | Table, LSI, GSI, streams |
| Strongly consistent | 1 RCU per 4 KB | Table and LSI only |
| Transactional | 2 RCU per 4 KB | Transactional APIs |

Use strong reads for read-after-write on the base table. A GSI cannot serve that need: either read the base table or make the product tolerate lag. Streams are always eventually consistent and are ordered per item, not per partition.

## Estimating before changing

1. Record the item size distribution.
2. Count operations per second per access pattern.
3. Multiply by rounded capacity units, including GSI amplification and transactional doubling.
4. Compare on-demand request units with provisioned units at the observed peak.
5. Measure with `ReturnConsumedCapacity` and CloudWatch before trusting the estimate.

Do not quote prices or throughput numbers that were not read from the current AWS page or measured in the environment.

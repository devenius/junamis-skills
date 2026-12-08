# Capacity and scaling

## Units

- 1 RCU = one strongly consistent read/s of an item up to 4 KB, or two eventually consistent reads/s.
- 1 WCU = one write/s of an item up to 1 KB.
- Reads round to 4 KB, writes to 1 KB. Transactional operations double the underlying units.
- GSIs consume their own capacity; LSIs share the table's.

## Modes

### On-demand

- Pay per read/write request unit; no capacity planning.
- New tables: about 4,000 writes/s and 12,000 reads/s; instantly up to double the previous peak.
- Growth beyond double the previous peak within 30 minutes can throttle; warm or pace the ramp.
- Default per-table quota is 40,000 request units (adjustable). Per-partition limits still apply.
- Optional maximum throughput can bound cost; requests above it throttle.

### Provisioned

- Pay for provisioned units per hour, plus optional reserved capacity.
- Default 40,000 per table and 80,000 per account (adjustable).
- Autoscaling uses Application Auto Scaling with a target utilisation (AWS recommends 70%), minimum and maximum. It reacts after two consecutive minutes above target, plus CloudWatch alarm delay.
- A GSI should generally have write capacity at least equal to the base table, or base-table writes throttle.

## Switching modes

- Provisioned → on-demand: up to four times in a 24-hour rolling window.
- On-demand → provisioned: any time.
- The switch can take several minutes; during it the table keeps the previously provisioned throughput.
- Warm throughput reflects historical scale-out and is preserved across modes.
- The console deletes autoscaling settings on switch; the CLI/SDK preserves them.

## Diagnosing throttling

1. Read `ThrottlingReason` from the error: resource type, operation type, limit type.
2. Check per-table and per-index throttle metrics, not only table averages.
3. Check key skew with Contributor Insights.
4. Check item sizes; a large item multiplies units.
5. Check account-level request quotas.
6. Decide: fix key distribution (modeling), raise capacity, change mode, or reduce request volume.

## Sizing checklist

- Item size distribution per access pattern.
- Peak operations per second, read and write, per table and GSI.
- Consistency requirement (strong reads double read cost).
- Transaction share (double again).
- GSI amplification per write.
- Expected growth and seasonality.
- Reserved-capacity coverage for steady baseline.

Do not quote prices or performance numbers that were not read from the current AWS page or measured here.

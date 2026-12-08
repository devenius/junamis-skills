# Consistency and recovery

## When to load this reference

Load when you must pin a consistency model, design backup and retention, or plan and test a restore.

## Choosing a consistency level

Start from the application's correctness requirement, then choose the weakest level that satisfies it.

| Level | Guarantee | Typical use | Cost |
|---|---|---|---|
| Strong | Linearizable; reads see the latest committed write | Financial invariants, inventory, unique constraints | Highest write latency across regions; not available with multi-region writes |
| Bounded staleness | Lag bounded by K versions or T time | Near-strong reads across regions with a known bound | Throttling when the bound is exceeded |
| Session | Read-your-writes and write-follows-read within one client session | User-facing apps, shopping carts | Needs a session token; a new client loses the guarantee |
| Consistent prefix | Reads never see out-of-order writes; transactions are atomic | Social feeds, event logs | No recency guarantee
| Eventual | No ordering or recency guarantee | Counters, likes, non-critical aggregates | Application must tolerate stale reads |

Key facts from the Cosmos DB documentation:

- Multi-region write accounts cannot use strong consistency.
- Strong and bounded staleness perform reads against a minority quorum, so read throughput is roughly half that of the weaker levels for the same request units.
- Session tokens are partition-bound; a recreated client behaves like eventual until it writes again.
- Overriding the default on a request affects reads in the SDK, not the account's write replication.

For relational engines, the equivalent decisions are transaction isolation level, read replicas that may lag, and whether a read goes to the primary or a secondary.

## Backup design

1. **RPO** decides the backup frequency and whether log backups are needed. Azure SQL log backups are frequent enough for point-in-time restore; verify the actual interval.
2. **Retention** decides PITR window plus long-term retention. More retention costs more backup storage.
3. **Redundancy** decides whether a regional outage can be survived. Geo-restore requires geo-redundant backup storage; LRS or ZRS backups cannot geo-restore.
4. **Immutability** protects against ransomware and accidental deletion where available.
5. **Location** matters for data residency: backups may leave the region unless you configure otherwise.

## Restore procedure

1. Identify the target point in time and confirm it is inside the retention window.
2. Restore to a new resource with a temporary name; never overwrite the source during diagnosis.
3. Validate integrity, row counts and application-level checks against known expectations.
4. Record the elapsed time and compare it to the RTO.
5. Cut over deliberately: stop writers, rename, repoint connection strings, restart.
6. Keep the old copy until the new one passes its observation window.

A restore that has never been performed is an assumption. Schedule a test restore and keep the result.

## Sources

Opened 2026-12-08.

- Microsoft, *Consistency level choices - Azure Cosmos DB* https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels
- Microsoft, *Automatic, Geo-Redundant Backups - Azure SQL Database* https://learn.microsoft.com/en-us/azure/azure-sql/database/automated-backups-overview
- Microsoft, *What Is Azure Database for PostgreSQL flexible server?* https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/overview
- Microsoft, *Data redundancy - Azure Storage* https://learn.microsoft.com/en-us/azure/storage/common/storage-redundancy

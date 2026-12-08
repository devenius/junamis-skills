# Redundancy and durability

## When to load this reference

Load when you are choosing a redundancy option, planning geo-replication or failover, or setting an RPO/RTO.

## Storage redundancy

| Option | Replication | Survives zone outage | Survives region outage | Read from secondary |
|---|---|---|---|---|
| LRS | Three copies in one datacenter | No | No | No |
| ZRS | Synchronous across three or more zones | Yes | No | N/A |
| GRS | LRS in primary, async to secondary region | Yes | With failover | No |
| RA-GRS | GRS plus read access to secondary | Yes | With failover, reads continue | Yes |
| GZRS | ZRS in primary, async to secondary | Yes | With failover | No |
| RA-GZRS | GZRS plus read access | Yes | With failover, reads continue | Yes |

- Durability rises from 11 nines (LRS) to 12 (ZRS) to 16 (GRS/GZRS) per the storage documentation, but durability is not availability and neither is backup.
- Geo-replication is asynchronous. A regional failure can lose the writes not yet replicated; the documented RPO depends on the service and feature, so measure it rather than assume zero.
- Failover is a deliberate operation that repoints DNS and makes the secondary primary. Plan it, test it, and expect a period of inaccessibility.
- All replicas receive the same deletes and overwrites. Enable soft delete, versioning and immutable retention to survive destructive changes.

## Database HA and geo-replication

- **Azure SQL Database:** built-in local redundancy and backups; geo-redundant backup storage enables geo-restore; active geo-replication and failover groups provide a readable secondary and a faster regional failover. Backup redundancy can be LRS, ZRS, GRS or GZRS; choosing LRS or ZRS disables geo-restore.
- **PostgreSQL flexible server:** zone-redundant HA keeps a synchronous warm standby in another zone with zero data loss on failover; same-zone HA is also available. Backups default to zone-redundant storage in AZ-enabled regions (locally redundant otherwise and for same-zone or non-HA servers), 7 days retention, up to 35.
- **Cosmos DB:** the consistency level sets the RPO during a regional outage. Strong can give zero RPO; session/prefix/eventual are bounded by replication lag (documented as under 15 minutes for multi-region single-write); bounded staleness is bounded by K versions or T time.
- **Redis:** zone redundancy and geo-replication are tier-dependent. Persistence (RDB/AOF) is not a substitute for a database backup.

## Setting objectives

1. Name the failure to survive: hardware, zone, region, or data corruption/deletion.
2. For each, state the RPO (acceptable data loss) and RTO (acceptable downtime).
3. Match redundancy to the failure: zone redundancy for zones, geo for regions, backup/soft delete for corruption and deletion.
4. Check that the service, tier and region actually support the option.
5. Test a failover or restore and record the real time and data loss, not the theoretical target.

## Anti-patterns

- Claiming multi-region because a geo-replica exists but no failover was planned.
- Using ZRS and believing a regional outage is covered.
- Treating replication as backup.
- Setting an RPO of zero with asynchronous replication.
- Assuming availability-zone support in every region and tier.

## Sources

Opened 2026-12-08.

- Microsoft, *Data redundancy - Azure Storage* https://learn.microsoft.com/en-us/azure/storage/common/storage-redundancy
- Microsoft, *Automatic, Geo-Redundant Backups - Azure SQL Database* https://learn.microsoft.com/en-us/azure/azure-sql/database/automated-backups-overview
- Microsoft, *What Is Azure Database for PostgreSQL flexible server?* https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/overview
- Microsoft, *Consistency level choices - Azure Cosmos DB* https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels
- Microsoft, *What Are Azure Availability Zones?* https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview

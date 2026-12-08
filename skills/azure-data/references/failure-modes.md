# Failure modes

## When to load this reference

Load when a data service is losing data, unreachable, misconfigured, over-exposed, or costing more than expected.

## Triage order

1. Confirm subscription, region and resource (`az account show`, `az resource list`).
2. Confirm the service, tier and SKU.
3. Confirm network reachability: public access, private endpoint, DNS.
4. Confirm identity and data-plane role.
5. Confirm consistency and replication lag.
6. Confirm backup state and whether a restore is possible.
7. Then inspect engine-specific logs and metrics.

## Common failures

| Failure | Symptom | First check | Recovery |
|---|---|---|---|
| Wrong engine | Fights the data model | Access pattern and transaction needs | Re-select; plan a migration with dual write or dump/restore |
| Redundancy gap | Data lost in a regional outage | Redundancy option and failover plan | Add geo-redundancy; document the accepted RPO |
| Async lag | Secondary behind; loss on failover | Replication lag metric | Drain before failover; set an RPO; consider stronger design |
| Backup untested | Restore fails or exceeds RTO | Retention, redundancy, restore permissions | Restore into a disposable resource now; fix and retest |
| Public exposure | Storage/db reachable from internet | `publicNetworkAccess`, firewall, private endpoint | Close access; add private DNS; review logs |
| Shared-key leak | Connection string in code or logs | Where the key was stored | Rotate; switch to managed identity; disable shared keys |
| Key loss | Data unreadable | Key Vault key state, purge protection | Enable soft delete/purge protection; restore the key |
| Consistency bug | Stale reads after writes | Configured level and session token | Move to session/strong where required; fix the read path |
| Hot partition | Cosmos throttle or uneven RU use | Partition key cardinality | Re-key the container with a migration plan |
| Cache data loss | Sessions or data gone after eviction/restart | Whether the cache is authoritative | Move durable data to the database; enable persistence only as a stopgap |
| Cost spike | Storage growth, RU, IOPS or egress | Metrics by meter | Lifecycle policies, tiering, right-size, review retention |

## Reporting

State the subscription, region, resource, service tier, what was inspected, what could not be, the risk that remains and the decision that would unblock. Never claim a restore or failover succeeded unless its output was observed.

## Sources

Opened 2026-12-08.

- Microsoft, *Data redundancy - Azure Storage* https://learn.microsoft.com/en-us/azure/storage/common/storage-redundancy
- Microsoft, *Azure Storage encryption for data at rest* https://learn.microsoft.com/en-us/azure/storage/common/storage-service-encryption
- Microsoft, *Consistency level choices - Azure Cosmos DB* https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels
- Microsoft, *Automatic, Geo-Redundant Backups - Azure SQL Database* https://learn.microsoft.com/en-us/azure/azure-sql/database/automated-backups-overview

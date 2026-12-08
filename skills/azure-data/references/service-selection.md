# Service selection

## When to load this reference

Load when the data engine is not yet chosen, or when you must justify one Azure data service over another.

## Selection by data shape and access pattern

| Requirement | Strong candidate | Why | Watch out |
|---|---|---|---|
| Unstructured objects, media, backups, data lake | Storage account (Blob, ADLS) | Massive scale, tiers, redundancy options | No transactions or query engine; access tiers affect retrieval cost |
| Files shared by many clients | Azure Files | SMB/NFS semantics | Redundancy and performance tier differ from blob |
| Relational OLTP with T-SQL | Azure SQL Database | Managed HA, backups, elastic pools | Cross-region write needs extra design |
| Open-source relational with extensions | PostgreSQL flexible server | Portability, extensions, zone-redundant HA, PgBouncer | You own more tuning than with a fully managed engine |
| Globally distributed NoSQL, multi-write | Cosmos DB | Tunable consistency, global regions | Partition-key design and RU cost dominate |
| Low-latency cache, sessions, locks | Azure Managed Redis (evaluate; Redis Cache is retiring) | In-memory speed, data structures | Eviction and restart lose data; not a system of record |
| Queues and simple messaging | Storage Queue / Service Bus | Durable decoupling | Not a database; ordering and exactly-once differ |

## Questions that force the decision

1. **Does the data need relational transactions across many rows?** If yes, choose a relational engine and drop document stores unless there is a separate need.
2. **Must writes be accepted in more than one region?** Only some services and consistency levels allow it.
3. **What consistency does the application actually require?** Strong everywhere is expensive; eventual is cheap but changes the application.
4. **How large is the dataset and the working set?** The working set must fit in a cache; the dataset must fit the database tier.
5. **What is the RPO?** A zero RPO across regions implies synchronous replication and higher latency.
6. **Who must read the data, and through what identity?** Data-plane roles differ per service.
7. **Is the data governed or regulated?** Residency, retention and customer-managed keys then constrain the region and service.

## Combining services

Most systems use more than one: a relational database for the system of record, blob storage for files and backups, a cache for hot reads, and a queue for decoupling. Keep one owner per data class and define which store is authoritative. Avoid dual writes without a reconciliation strategy.

## Anti-patterns

- Using a cache as the system of record.
- Storing relational data in a document store and re-implementing joins in application code without a reason.
- Choosing Cosmos DB for a small single-region workload where a relational database is cheaper and simpler.
- Choosing a database before defining the consistency requirement.
- Treating the geo-secondary as a backup.

## Sources

Opened 2026-12-08.

- Microsoft, *Data redundancy - Azure Storage* https://learn.microsoft.com/en-us/azure/storage/common/storage-redundancy
- Microsoft, *Consistency level choices - Azure Cosmos DB* https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels
- Microsoft, *What Is Azure Database for PostgreSQL flexible server?* https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/overview
- Microsoft, *Automatic, Geo-Redundant Backups - Azure SQL Database* https://learn.microsoft.com/en-us/azure/azure-sql/database/automated-backups-overview
- Microsoft, *What is Azure Cache for Redis?* https://learn.microsoft.com/en-us/azure/azure-cache-for-redis/cache-overview

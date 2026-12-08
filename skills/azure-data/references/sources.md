# Sources

## When to load this reference

Load when you need the dated register behind a data-service claim, or when a redundancy, backup or consistency behaviour is in doubt.

## Source register

| Source | Use for | Version or date noted |
|---|---|---|
| [Data redundancy - Azure Storage](https://learn.microsoft.com/en-us/azure/storage/common/storage-redundancy) | LRS, ZRS, GRS, GZRS, durability and failover | Updated 2026-12-01; opened 2026-12-08 |
| [Azure Storage encryption for data at rest](https://learn.microsoft.com/en-us/azure/storage/common/storage-service-encryption) | Default encryption, key management, infrastructure encryption | Updated 2026-10-27; opened 2026-12-08 |
| [Consistency level choices - Azure Cosmos DB](https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels) | Five levels, throughput and RPO | Updated 2026-04-27; opened 2026-12-08 |
| [Automatic, Geo-Redundant Backups - Azure SQL Database](https://learn.microsoft.com/en-us/azure/azure-sql/database/automated-backups-overview) | PITR, LTR, geo-restore, backup redundancy | Updated 2026-11-10; opened 2026-12-08 |
| [What Is Azure Database for PostgreSQL flexible server?](https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/overview) | HA, backup retention, encryption, networking | Updated 2026-11-18; opened 2026-12-08 |
| [What is Azure Cache for Redis?](https://learn.microsoft.com/en-us/azure/azure-cache-for-redis/cache-overview) | Tiers, persistence, retirement notice | Updated 2026-08-18; opened 2026-12-08 |
| [What is the Azure CLI?](https://learn.microsoft.com/en-us/cli/azure/what-is-azure-cli) | CLI version | Documented 2.94.1; opened 2026-12-08 |

## Version anchors

No single Azure data version exists. Checked 2026-12-08: Azure CLI 2.94.1 is the documented current release. Service tiers, supported engine versions, defaults and region support change continuously; confirm against the service page and the target subscription.

## Re-check rules

- Redis: the Azure Cache for Redis retirement timeline is active. Confirm the current recommendation (Azure Managed Redis) before designing a new cache.
- PostgreSQL: supported engine major versions change; check the supported-versions page.
- SQL Database: backup retention bounds and service-tier features change; confirm in the portal or docs.
- Cosmos DB: consistency defaults and per-request overrides are account- and SDK-specific.
- Storage: redundancy conversion rules and feature support differ by account type and region.
- Do not cite a page as reviewed unless it was opened and its date recorded.

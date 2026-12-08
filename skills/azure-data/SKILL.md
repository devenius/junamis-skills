---
name: azure-data
description: "Select and secure Azure data services - storage accounts and Blob, Azure SQL Database, Azure Database for PostgreSQL, Cosmos DB and Redis (or Azure Managed Redis) - with the right redundancy, encryption, backup and consistency model for the workload. Use for engine selection, durability and RPO questions, encryption and key custody, backup and restore design, and consistency trade-offs. Discovery is read-only; the user provisions, configures and restores."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: azure
  category: infrastructure-devops
  kind: capability
---

# Azure data

## Purpose and activation

Outcome: a data service chosen for the workload's access pattern, with its redundancy, encryption, backup and consistency guarantees stated, its recovery objective measurable, and its identity model least-privilege.

Activate for:

- "Blob, Azure SQL, PostgreSQL, Cosmos DB or Redis for this data?"
- "What redundancy or consistency level do we need?"
- "Where are the keys, who can read the data, and can we restore?"
- A backup, RPO/RTO, geo-replication or failover question.
- A review of a storage account or database's security posture.

## When not to use

- **The task is the compute that consumes the data.** Use `azure-compute`.
- **The task is RBAC design across resources, monitoring pipelines, cost budgets or zones.** Use `azure-operations`.
- **The task is engine internals, query tuning, schema design or migrations.** Use `database*` and `database-migrations`; this skill selects and secures the Azure service.
- **The task is application caching logic or a cache-key design.** Use the owning application skill; this skill chooses and secures the cache service.
- **The task is event streaming or analytics at scale beyond the services listed.** Use the owning data or integration skill.
- **You are asked to create, delete, fail over or restore a data resource without approval.** Stop at a reviewed plan; the user executes it.

## Project discovery

Azure data SKUs, regions and defaults change continuously. Record the subscription, region, resource group and CLI (`az version`; 2.94.1 was current on 2026-12-08).

| Area | What to establish |
|---|---|
| Data shape | Blobs and files, relational OLTP, document/key-value, cache, or analytical. Size, growth rate and retention. |
| Access pattern | Read/write ratio, latency budget, connection count, transaction scope, hot keys and batch loads. |
| Consistency | What a read may return: latest committed, read-your-writes, bounded staleness, eventual. |
| Durability | Acceptable RPO and RTO, regional-outage tolerance and whether failover is acceptable. |
| Redundancy | Single region, zone-redundant, geo-redundant, read access to the secondary. |
| Encryption | Platform-managed keys, customer-managed keys in Key Vault/HSM, customer-provided keys, double encryption. |
| Identity | Managed identity versus keys; data-plane role assignments; who can read and who can administer. |
| Network | Public access, private endpoints, firewall, DNS and data residency. |
| Backup | Automatic versus long-term retention, retention period, geo-restore, and where backups live. |
| Cost | Tier, capacity, IOPS, egress, backup storage and geo-replication. |
| Acceptance | The restore test, the consistency test and the load test that prove the design. |

## Workflow

1. **Classify the data.** Shape, size, access pattern and consistency requirement first; the engine follows.
2. **Eliminate by hard requirement.** Multi-region writes, relational transactions, Redis protocol, blob scale or vector search may each rule out options.
3. **Choose the service.** Prefer the managed service that fits; justify self-managed only with a named constraint.
4. **Choose redundancy for the failure you must survive.** Zone for a zone outage, geo for a regional outage, read-access secondary if reads must continue.
5. **Decide encryption and key custody.** Platform-managed keys are the default; customer-managed keys add control and rotation responsibility.
6. **Design identity.** Prefer managed identity and data-plane roles over connection strings and keys.
7. **Design backup and restore.** State the RPO, the retention, where the backup lives, and how a restore would be performed and tested.
8. **Pin the consistency model.** Choose the weakest level that satisfies correctness, and record what an application must tolerate.
9. **Design the network.** Private endpoint plus private DNS, or a justified public endpoint with firewall rules.
10. **Plan verification.** A restore into a disposable resource, a consistency check, and a load test with connection limits.
11. **Hand off execution.** The user creates, configures, fails over and restores.
12. **Report.** Return the selection, redundancy, encryption, backup, consistency, identity, network design, checks and remaining risk.

### Service selection

| Service | Best for | Not for |
|---|---|---|
| Storage account / Blob | Objects, files, queues, tables, data lake, backups, static content | Relational transactions, low-latency random key access |
| Azure SQL Database | Managed relational OLTP, T-SQL, elastic pools, built-in HA and backups | Global multi-write without extra design; non-relational documents |
| Azure Database for PostgreSQL flexible server | Open-source relational, extensions, portable SQL, zone-redundant HA | Very high single-node write throughput without tuning; non-relational |
| Cosmos DB | Globally distributed NoSQL, tunable consistency, multi-region writes | Complex relational joins and transactions across partitions |
| Azure Cache for Redis / Azure Managed Redis | Cache-aside, sessions, queues, distributed locks, low-latency reads | Durable system of record; long-term retention |

Note: Azure Cache for Redis has an announced retirement timeline; new designs should evaluate Azure Managed Redis. Confirm the current status before committing.

### Redundancy at a glance

| Option | Protects against | Trade-off |
|---|---|---|
| LRS | Disk, server and rack failure in one datacenter | No zone or region protection; lowest cost |
| ZRS | A single availability-zone outage | Regional outage still loses data unless geo-replicated |
| GRS / RA-GRS | Regional outage, with read access for RA | Async secondary copy means a non-zero RPO; failover required |
| GZRS / RA-GZRS | Zone plus regional outage | Highest cost; same async secondary caveat |

Redundancy protects against hardware failure, not against deletion or a bad write: all replicas receive the same destructive change. That is what backup and soft delete are for.

## Encryption, backup and consistency

**Encryption.** Azure Storage encrypts all data at rest with AES-256 by default and cannot be disabled. Microsoft-managed keys are the default; customer-managed keys (Key Vault/HSM), customer-provided keys and infrastructure encryption (double encryption) are opt-in. Key custody is a real responsibility: losing the key loses the data.

**Backups.** Azure SQL Database takes weekly full, periodic differential and frequent log backups, with point-in-time restore (7 days by default, 1-35 configurable), optional long-term retention up to 10 years, and geo-redundant storage by default for geo-restore. PostgreSQL flexible server keeps backups with 7 days default and up to 35; backup storage is zone-redundant in availability-zone regions and locally redundant otherwise (and for same-zone or non-HA servers). Storage accounts need soft delete, versioning and immutable retention where the data warrants it. A backup you have never restored is a hypothesis.

**Consistency.** Cosmos DB offers strong, bounded staleness, session, consistent prefix and eventual. Strong gives linearizability at higher write latency; session gives read-your-writes within a client session and is the common default for user-facing apps; eventual is weakest. Bounded staleness is configured by K versions or T time. Multi-region write accounts cannot use strong consistency. The RPO during a regional outage depends on the level: strong can be zero, session/prefix/eventual are bounded by replication lag, bounded staleness by K and T.

## Correctness, security, performance and operations

**Correctness**

- Choose consistency from the application's correctness requirement, not from a default. State what stale reads are acceptable.
- A geo-secondary is not a backup: replication carries deletions and corruption.
- Restore creates a new database; renaming and cutover are separate, risky steps.
- Verify that the chosen redundancy is supported for the service, tier and region.

**Security**

- Disable or restrict public network access; use private endpoints with private DNS.
- Prefer managed identity and data-plane roles. Disable shared-key access where the workload allows.
- Separate control-plane administration from data-plane read/write.
- Rotate keys and customer-managed keys deliberately; audit who can purge or delete.
- Never print connection strings, keys or row data.

**Performance**

- Model connections, IOPS, throughput and hot partitions. Serverless databases can pause; caches can evict.
- Cosmos DB partition key choice drives throughput and cross-partition cost; a poor key creates hot partitions.
- Redis is in-memory; the working set must fit or eviction changes behaviour.
- Do not quote latency or price numbers that were not measured.

**Operations and cost**

- Redundancy, retention, geo-replication and read replicas all cost money; pick per data class, not globally.
- Test a restore and a failover on a schedule, not only at incident time.
- Monitor storage used, DTU/vCore, RU consumption, cache hit ratio, replication lag and backup storage.
- Deleting a server or account deletes its databases; confirm retention and LTR before any deletion.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong engine | The workload fights the model (joins in a document store, hot keys in a cache) | Re-select from the access pattern; migrate with a dual-write or dump/restore plan |
| Redundancy mismatch | A "highly available" design loses data in a regional outage | Add geo-redundancy and a failover plan, or document the accepted RPO |
| Backup unproven | Restore fails or takes far longer than the RTO | Restore into a disposable resource now; record the real time; fix retention or redundancy |
| Async replica lag | Secondary is behind and data is lost on failover | Measure replication lag; set an RPO; drain before failover where possible |
| Consistency surprise | Users read stale data right after writing | Move to session or strong where required, or redesign the flow to tolerate staleness |
| Key loss | Data unreadable after a key is disabled or deleted | Enable soft delete and purge protection on Key Vault; test rotation |
| Public exposure | Storage or database reachable from the internet | Close public access; add private endpoint and DNS; review access logs |
| Shared key leak | Connection string in code or logs | Rotate keys; move to managed identity; disable shared-key auth |
| Cache as source of truth | Data lost on eviction or restart | Move durable data to the database; treat the cache as expendable |

## Verification and completion criteria

Read-only or disposable checks, with permission:

- `az storage account show` - redundancy, public access, encryption and key source.
- `az sql db show` / `az postgres flexible-server show` - tier, backup retention, HA mode, network.
- `az cosmosdb show` and the account's consistency setting - regions and default consistency.
- `az redis show` or the Azure Managed Redis equivalent - SKU, zone redundancy, persistence.
- A test restore of a small database or blob into a disposable resource - the only proof of the restore path.
- Metrics - replication lag, RU or DTU consumption, cache hit ratio, backup storage.

Complete when:

1. The data shape and access pattern are recorded and the engine choice is justified.
2. Redundancy is matched to the failure to survive, with the RPO and RTO stated.
3. Encryption and key custody are decided, including rotation and purge protection.
4. Identity uses managed identity and data-plane roles, or the exception is documented.
5. Backup retention, geo-restore and the restore procedure are defined and, where possible, tested.
6. The consistency level is pinned and the application's tolerance is stated.
7. Network access is private or explicitly justified.
8. Checks run are separated from inferred claims; no production data was used in tests.

## Related first-party skills

- `azure` - parent family for subscription, region and selection.
- `azure-compute` - the application tier that consumes the data.
- `azure-operations` - RBAC, monitoring, cost controls, zones.
- `database`, `database-modeling`, `database-performance`, `database-reliability`, `database-security`, `database-transactions` - engine-level design and operation.
- `database-migrations` - schema changes and cutover.
- `security-secrets`, `security-auditing` - secret handling and control evidence.
- `observability` - telemetry for the data tier.
- `cloud-architecture`, `cloud-reliability`, `cloud-cost` - provider-neutral design, resilience and cost method.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to Azure data work. The first-party fallback is this skill and its references.

## Sources

Opened 2026-12-08 unless stated otherwise.

- Microsoft, *Data redundancy - Azure Storage* - LRS, ZRS, GRS, GZRS and durability. https://learn.microsoft.com/en-us/azure/storage/common/storage-redundancy
- Microsoft, *Azure Storage encryption for data at rest* - default encryption and key options. https://learn.microsoft.com/en-us/azure/storage/common/storage-service-encryption
- Microsoft, *Consistency level choices - Azure Cosmos DB* - the five levels and RPO. https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels
- Microsoft, *Automatic, Geo-Redundant Backups - Azure SQL Database* - PITR, LTR and geo-restore. https://learn.microsoft.com/en-us/azure/azure-sql/database/automated-backups-overview
- Microsoft, *What Is Azure Database for PostgreSQL flexible server?* - HA, backups, encryption, networking. https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/overview
- Microsoft, *What is Azure Cache for Redis?* - tiers, persistence, retirement notice. https://learn.microsoft.com/en-us/azure/azure-cache-for-redis/cache-overview

## Reference map

| File | Load when |
|---|---|
| [Service selection](references/service-selection.md) | You must choose among Blob, Azure SQL, PostgreSQL, Cosmos DB and Redis/Managed Redis. |
| [Redundancy and durability](references/redundancy-and-durability.md) | You are deciding LRS/ZRS/GRS/GZRS, geo-replication, failover or RPO. |
| [Consistency and recovery](references/consistency-and-recovery.md) | You must pin a consistency level, design backups or test a restore. |
| [Failure modes](references/failure-modes.md) | A data service is losing data, unreachable, misconfigured, over-exposed or unexpectedly costly. |
| [Sources](references/sources.md) | You need the dated register and the rule for re-checking a data-service claim. |

# Databases

Load when choosing among OCI managed databases or planning their backup, replication and encryption.

## Comparison at selection level

| Concern | Autonomous AI Database | MySQL HeatWave | NoSQL Database |
|---|---|---|---|
| Engine | Oracle Database | MySQL | Oracle NoSQL |
| Model | Relational, JSON, analytics, APEX | Relational OLTP + in-memory analytics | Key-value, JSON, table |
| Automation | High; patching, backup, scaling | High; patching and backup | Fully managed |
| Best for | Oracle workloads, mixed workloads | MySQL apps needing analytics | Large-scale variable-throughput simple access |
| Scaling | Serverless/dedicated shapes | DB system shape, HeatWave nodes, replicas | On-demand throughput and storage |
| Transactions | Full relational | Full relational (InnoDB) | Flexible transaction guarantees |
| Consistency | Database isolation model | MySQL isolation model | Confirm the service's read/write consistency |
| Backup | Automatic plus retention choices | Backup retention and restore | Confirm current backup model |

The names and capabilities change. Confirm the current product, shape and region availability in the console before committing.

## Autonomous AI Database (formerly Autonomous Database)

- Decide serverless versus dedicated infrastructure.
- Workload type changes tuning defaults: transaction processing, data warehouse, JSON, APEX.
- Prefer a private endpoint in your VCN for production; public endpoints are a deliberate choice.
- Use built-in backup and, for critical data, cross-region backup or Data Guard-style protection if the service offers it.
- You still own schema, SQL, users, network access and data classification.

## MySQL HeatWave

- The DB system runs MySQL; the HeatWave cluster accelerates analytics in memory.
- Size the DB system for OLTP and the HeatWave cluster for analytic working set.
- Decide backup retention and whether read replicas are needed for read scaling or failover.
- Confirm the shape supports HeatWave and that the region offers it.

## NoSQL Database

- On-demand throughput and storage, with JSON, Table and Key-Value data types.
- Design the primary key and shard key around the queries; there are no arbitrary joins.
- Confirm the transaction and consistency guarantees against the docs for your SDK.
- Watch consumed read/write units and storage as the cost drivers.

## Cross-cutting: encryption, replication, restore

- All managed databases encrypt at rest; customer-managed keys via Vault are optional and add operational duty.
- Replicas and cross-region backups are usually asynchronous; state the RPO.
- Test restore, not only backup creation.
- Keep database credentials in Secret Management, never in code or object storage.

## Boundary

Engine internals, indexes, query plans and migrations belong to `database*`, `postgresql` or the engine's own documentation. This reference covers only OCI selection and data protection.

# Relational and NoSQL on AWS

## RDS and Aurora

- **RDS** runs Db2, MariaDB, SQL Server, MySQL, Oracle and PostgreSQL. It manages backups, patching, failure detection and recovery; you still own query tuning, parameter groups, security groups, encryption keys and retention.
- **Aurora** is MySQL- and PostgreSQL-compatible with a distributed storage subsystem; the cluster volume grows automatically (documented maximum 256 TiB). It is still managed by RDS tooling.
- **Multi-AZ** provides a synchronous standby for failover and data redundancy; in the Multi-AZ DB cluster form the readers can serve read traffic. It is high availability, not a read-scaling strategy for the instance form.
- **Read replicas** scale reads but lag; do not read your own writes from a replica without a strategy.
- **Backups**: automated backups with a retention period, manual snapshots, and point-in-time recovery within the retention window. Copy snapshots cross-region for DR.
- **Connections**: use a pool; instance size and engine dictate limits. A connection storm is a common outage.

## DynamoDB

- **Capacity**: on-demand (pay per request, scales automatically) or provisioned (set RCU/WCU, autoscale). Choose on-demand for spiky/unknown, provisioned for predictable with cost control.
- **Keys**: partition key determines distribution; a hot partition caps throughput no matter the table capacity. Design for access patterns, add GSIs/LSIs deliberately.
- **Consistency**: eventually consistent reads by default; strongly consistent reads available; transactions for multi-item atomicity.
- **Global tables**: multi-region, multi-active replication; cross-region reads can lag; last-writer-wins on conflicts.
- **Backup**: point-in-time recovery (up to 35 days) and on-demand backups; AWS Backup can schedule and copy them.
- **Encryption**: at rest by default with AWS owned keys; choose AWS managed or customer managed if you need control.

## ElastiCache

- **Serverless** or **node-based** clusters; engines Valkey, Memcached and Redis OSS.
- A cache is not a database: set TTLs and invalidation, handle misses, and protect against stampede.
- Durability is available for node-based Valkey clusters, but confirm the guarantees before treating it as a system of record.
- Public endpoints, if enabled, require strong auth and TLS; prefer VPC-private.

## Choosing

Use DynamoDB when the access pattern is key-based and scale is the driver. Use RDS/Aurora when joins, transactions and ad hoc queries matter. Add ElastiCache when a measured read path needs it, not by default.

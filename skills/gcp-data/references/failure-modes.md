# Failure modes for Google Cloud data

## Selection and correctness

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Slow transactions | OLAP workload on OLTP store | Query plans, lock wait | Split analytics to BigQuery. |
| Hotspot / one shard saturated | Monotonic key or poor partition | Per-key metrics, shard distribution | Redesign key or partitioning. |
| Stale read | Replica lag | Replica metrics | Route to primary or accept/document. |
| Transaction anomaly | Assumed atomicity across services | Service transaction docs | Redesign boundary or use a saga/idempotency. |
| Query cost spike | Full scan, no partition filter | BigQuery dry run, bytes scanned | Partition, cluster, limit columns. |

## Data loss and durability

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Objects missing | Lifecycle `Delete` rule or overwrite | Bucket lifecycle, versioning, soft delete | Pause rule; restore versions or backup. |
| Unrestorable backup | Retention too short, permissions, capacity | Restore drill | Fix and re-run; update RTO/RPO. |
| Replica propagated a bad write | Replica used as backup | Backup config | Restore from a real backup; add safeguards. |
| Key unavailable | CMEK disabled/destroyed | KMS key state | Restore key access; test before relying on CMEK. |
| Duplicate processing | Pub/Sub redelivery | Consumer logs, dedupe keys | Make consumer idempotent; add dead-letter. |

## Security

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Bucket public | Wildcard IAM or ACL, no uniform access | Bucket IAM, public access prevention | Remove binding; enforce uniform access. |
| DB reachable from internet | Public IP without authorized networks | Instance network config | Private IP + proxy; remove public path. |
| Over-broad data access | Project-level primitive role | Project IAM | Narrow to dataset/table/instance roles. |
| Credentials in logs | Connection string printed | Log samples | Remove, rotate, and restrict log access. |

## Cost

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Storage bill rising | Versioning, soft delete, wrong class | Object age/class report | Lifecycle transitions, cleanup, retention review. |
| BigQuery bill spike | Repeated full scans | Job history by bytes | Partition/cluster; materialize; set quotas. |
| Idle capacity | Over-provisioned Spanner/Cloud SQL | Utilization | Right-size; use smaller units or autoscaling where available. |
| Egress | Cross-region reads/replication | Location of client vs data | Co-locate; cache. |

## Migration

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Cutover data mismatch | Partial backfill or writes during copy | Row/object count and checksum | Re-run backfill; pause writes; verify before cutover. |
| Cannot roll back | Old store decommissioned too early | Decommission log | Keep the old copy until the window passes. |
| App errors after cutover | Connection, driver or schema difference | Error logs, driver version | Keep a rollback target; fix forward only with evidence. |

## Reporting

Never claim a migration, restore or failover succeeded without its output. When blocked, state service, location, missing access and the remaining risk.

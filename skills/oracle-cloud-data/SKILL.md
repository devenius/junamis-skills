---
name: oracle-cloud-data
description: "Select and operate OCI data services: Object Storage, Block Volume, Autonomous AI Database (formerly Autonomous Database), MySQL HeatWave and NoSQL, plus backups, vaults and key management, replication, encryption and consistency. Use for storage-class and database selection, data protection, and durability questions on Oracle Cloud Infrastructure. Read-only advice; the user applies changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: oracle-cloud
  category: infrastructure-devops
  kind: capability
---

# OCI data

## Purpose and activation

Outcome: a data decision whose service (object, block, relational, MySQL, NoSQL), durability and consistency expectations, encryption and key custody, backup and replication path, and cost shape are chosen and justified. This capability owns block storage, object storage, backups, vaults and database selection for OCI.

Activate when:

- You must choose between Object Storage, Block Volume, a database, or a cache.
- You must design backup, retention, versioning or cross-region replication.
- You must decide encryption and key ownership (Oracle-managed versus customer-managed vault key).
- You must choose among Autonomous AI Database, MySQL HeatWave and NoSQL.
- A data-loss, consistency or restore question involves OCI storage.

## When not to use

- **The task is shapes, VCNs or compute placement.** Use `oracle-cloud-compute`.
- **The task is IAM policy for buckets or keys, budget, quota or monitoring.** Use `oracle-cloud-operations`.
- **The broad tenancy or service question is unresolved.** Start with `oracle-cloud`.
- **The task is database engine internals, SQL tuning or schema design.** Use `database*` or the engine skill; this skill covers selection and OCI data protection.
- **The task is Terraform for the resources.** Use `terraform*`.
- **The task is application-level caching or queue design.** Use `caching` or `message-queues-design`.

## Project discovery

OCI storage and database offerings change. OCI CLI 3.98.x is the reference CLI (CHANGELOG 3.98.0, 2026-12-08); confirm `oci --version`. Establish:

| Area | What to find |
|---|---|
| Data type | Unstructured objects, block devices, relational, MySQL, key-value/JSON, or cache. |
| Access pattern | Read/write ratio, random versus sequential, object size, request rate, latency requirement. |
| Durability | Acceptable data loss (RPO) and downtime (RTO); whether a single region is enough. |
| Consistency | Strong consistency required, or eventual acceptable; read-after-write needs. |
| Volume | Current and 12-month size, growth, and cost sensitivity. |
| Encryption | Regulatory need for customer-managed keys; who owns the vault and key lifecycle. |
| Backup | Backup policy, retention, immutability, restore testing, and cross-region copies. |
| Network | Whether the client is in a VCN and can use a service gateway. |
| Limits | Storage and database service limits, compartment quotas, and current usage. |
| Acceptance | The measurable outcome: restore point, latency, throughput, or successful failover. |

Do not assume a tier's durability, throughput or consistency. Read the service page for the current behavior.

## Workflow

1. **Discover.** Record data type, access pattern, RPO/RTO, consistency, volume, encryption and client network.
2. **Classify the data** as object, block, relational, MySQL, NoSQL or cache using the table below.
3. **Choose the service** and the matching OCI product; record what was rejected and why.
4. **Design protection** before creating anything: backup policy, retention, versioning, replication, and restore test.
5. **Choose encryption and key custody.** Default provider-managed encryption is the baseline; customer-managed vault keys add control and operational responsibility.
6. **Place and connect.** Network path (service gateway for private Object Storage), subnet, NSG, and IAM policy.
7. **Check limits and cost.** Capacity, request rate, backup storage and cross-region transfer.
8. **Verify.** List the resource, confirm its lifecycle state, and restore to a scratch location where possible; record what was not tested.

## Storage and database selection

| Need | OCI service | Notes |
|---|---|---|
| Files, media, backups, data lake, static content | Object Storage | Regional, strongly consistent per docs; buckets and objects; versioning, lifecycle, replication, retention rules |
| Disk attached to one instance (AD-specific) | Block Volume | Block or boot volume; iSCSI or paravirtualized; performance levels; backup and replication |
| Shared filesystem | File Storage | Mount target in a subnet; NFS |
| Oracle relational, self-driving | Autonomous AI Database | Serverless or dedicated; multiple workloads |
| MySQL with analytics accelerator | MySQL HeatWave | Fully managed MySQL; HeatWave cluster for in-memory analytics |
| Key-value, JSON, wide-table | NoSQL Database | On-demand throughput and storage; JSON, Table, Key-Value |
| Managed cache | OCI Cache (Redis-compatible) | Verify current product name and availability |
| Secrets | Secret Management (moved out of Vault) | Do not put secrets in Object Storage |

The exact product names and capabilities are current-doc sensitive. Confirm in the console.

## Object Storage

- A tenancy has one Object Storage **namespace**; it spans compartments within a region and the namespace name is the same across regions.
- A **bucket** is regional and belongs to one compartment. **Objects** live in buckets.
- The service documents **strong consistency**: a read returns the most recent write.
- Data is encrypted with AES-256; bucket and object encryption can use customer-managed keys.
- Use a **service gateway** for private access from a VCN without an internet gateway.
- Protect data with **versioning**, **lifecycle rules**, **replication** (cross-region), and **retention rules** (immutability for compliance).
- Access can be restricted by IAM policy conditions such as network source.
- Large objects use multipart uploads; abandoned parts are billable until cleaned up.

## Block Volume

- Block and boot volumes are **availability-domain specific**; an instance can only attach a volume in its own AD.
- Volume backups are regional and can be restored to any AD in the region; they can be copied to another region.
- Volumes are encrypted at rest with AES-256 by default; customer-managed keys are optional.
- Attachment is iSCSI (best IOPS, more setup) or paravirtualized (simpler, lower max IOPS on large volumes).
- Performance levels include Balanced, Higher Performance, Ultra High Performance and Lower Cost; you can change the level.
- Replication can copy volumes to another region or AD asynchronously.

## Databases

### Autonomous AI Database (formerly Autonomous Database)

Fully automated Oracle Database service. Choose it for Oracle-relational workloads when you want automation of patching, backup, tuning and scaling more than low-level control. Decide serverless versus dedicated, workload type (transaction processing, analytics, JSON, APEX), and whether the network is public or private. Use a private endpoint in a VCN for production where possible.

### MySQL HeatWave

Fully managed MySQL plus the HeatWave in-memory analytics accelerator. Choose it when you want MySQL compatibility and mixed OLTP/analytics without operating the engine. Decide DB system shape, HeatWave cluster size (analytics), backup retention, and read replicas if needed. Confirm feature availability for your shape and region.

### NoSQL Database

On-demand throughput and storage with JSON, Table and Key-Value data types and flexible transaction guarantees. Choose it for large-scale key-value or document access with variable load. Design primary keys for access pattern; confirm the consistency and transaction model you need against the current docs.

## Consistency, replication and backup

- **Consistency**: Object Storage documents strong consistency; databases have their own isolation and read-consistency models. Do not generalize one service's guarantee to another.
- **Replication**: Object Storage cross-region replication, Block Volume replication and database replicas are asynchronous unless documented otherwise. Asynchronous means an RPO greater than zero; measure or accept it.
- **Backup**: a backup is only useful if restorable. Restore to a scratch compartment/AD and verify, then record the evidence.
- **Immutability**: retention rules and object lock protect against deletion and ransomware; they also make cleanup harder. Set the duration deliberately.
- **Key custody**: deleting or disabling a vault key can render data unreadable even though the object or volume still exists. Protect the key.

## Correctness, security and operations

**Correctness**

- Match the service to the access pattern, not to familiarity.
- Check whether the resource is regional or AD-specific before designing failover.
- Confirm the consistency guarantee per service.
- Size for growth and request rate, not only stored bytes.

**Security**

- Buckets private by default; public buckets are a finding.
- Use customer-managed keys only when you can operate the vault and rotation.
- Least-privilege IAM for data, and network-source conditions where appropriate.
- Never place credentials or secrets in buckets, object metadata or database tables unencrypted.
- Do not print key material, database passwords or pre-authenticated request URLs.

**Operations**

- Enable backup policies and test restore.
- Set lifecycle rules so old versions and multipart uploads do not grow forever.
- Tag for owner, environment and data classification.
- Monitor capacity, request errors and replication lag.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Deleted data without versioning | Object gone | Restore from backup or replication; enable versioning next time |
| Key deleted or disabled | Data unreadable | Recover key version if possible; otherwise data is lost |
| AD mismatch | Volume will not attach | Restore backup to the instance's AD |
| Backup never tested | Restore fails when needed | Restore to scratch now and fix the gap |
| Lifecycle misfire | Needed objects archived or deleted | Fix rule; recover from version or backup |
| Replication lag | Failover loses recent writes | Measure RPO; use synchronous option if the service offers it |
| Public bucket | Data exposed | Make private, rotate any leaked credentials, audit access |
| Multipart leak | Bill grows with no objects | Abort incomplete uploads; add lifecycle rule |

## Verification and completion criteria

```bash
oci os ns get
oci os bucket list --compartment-id <c>
oci os object list --bucket-name <b> --namespace <ns>
oci bv volume list --compartment-id <c>
oci bv backup list --compartment-id <c>
oci kms key list --compartment-id <c> --management-endpoint <vault-endpoint>
```

Complete when:

1. The service and product are chosen with the rejected alternatives named.
2. Durability, consistency and RPO/RTO expectations are stated against the service's documented behavior.
3. Encryption and key custody are decided, and the key's operational owner is named.
4. Backup, retention, versioning and replication are configured and a restore was verified or marked unverified.
5. Regional versus AD-specific scope is reflected in the failover design.
6. Limit and cost drivers are named, and what was not tested is recorded.

## Related first-party skills

- `oracle-cloud`: family entry for tenancy, region and selection.
- `oracle-cloud-compute`: the instances, clusters and functions that consume data.
- `oracle-cloud-operations`: IAM, quotas, monitoring and termination verification.
- `database`, `postgresql`, `database-migrations`: engine depth and schema change.
- `security-secrets`: secret handling and rotation.
- `terraform`, `terraform-state`: managing data resources as code.
- `reliability`, `reliability-rollback`: RTO/RPO and recovery decisions.

## External recommendations

None. Storage and database choices depend on data classification, access pattern, tenancy, region and contract, so no generic external skill applies. The first-party fallback is this skill and its references. No third-party modules or scripts are bundled.

## Sources

- Oracle, Object Storage overview: https://docs.oracle.com/en-us/iaas/Content/Object/Concepts/objectstorageoverview.htm — opened 2026-12-08.
- Oracle, Block Volume overview: https://docs.oracle.com/en-us/iaas/Content/Block/Concepts/overview.htm — opened 2026-12-08.
- Oracle, Vaults and Key Management: https://docs.oracle.com/en-us/iaas/Content/KeyManagement/Concepts/keyoverview.htm — opened 2026-12-08.
- Oracle, Autonomous AI Database Serverless: https://docs.oracle.com/en/cloud/paas/autonomous-database/serverless/index.html — opened 2026-12-08.
- Oracle, MySQL HeatWave Service overview: https://docs.oracle.com/en-us/iaas/mysql-database/doc/overview-mysql-heatwave-service.html — opened 2026-12-08.
- Oracle, NoSQL Database: https://docs.oracle.com/en-us/iaas/nosql-database — opened 2026-12-08.

Service capabilities, limits and defaults change continuously. These pages were opened for this revision; no bucket, volume or database was created or deleted.

## Reference map

| File | Load when |
|---|---|
| [Data selection](references/data-selection.md) | You are choosing among object, block, file, relational, MySQL, NoSQL or cache. |
| [Object and block storage](references/object-and-block-storage.md) | You are designing buckets, versions, lifecycle, replication, volumes or backups. |
| [Databases](references/databases.md) | You are choosing among Autonomous AI Database, MySQL HeatWave and NoSQL, or planning their protection. |
| [Failure modes](references/failure-modes.md) | A data-loss, restore, key or consistency failure is in front of you. |
| [Sources](references/sources.md) | You need the dated source register or version boundaries. |

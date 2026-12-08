---
name: aws-data
description: "Select and operate AWS data services: S3 object storage, RDS and Aurora relational databases, DynamoDB key-value/document, and ElastiCache in-memory caching, plus backups, encryption, lifecycle and consistency boundaries. Use when choosing a data store, designing durability and retention, planning a restore, or reasoning about read-after-write, Multi-AZ and cache coherence. Read-only; the user applies changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: aws
  category: infrastructure-devops
  kind: capability
---

# AWS data

## Purpose and activation

Outcome: a data-tier decision with a named store per access pattern, a stated consistency and durability boundary, an encryption and key-ownership model, a backup and retention plan with a tested restore path, and a cost driver.

This capability owns selection-level reasoning across S3, RDS, Aurora, DynamoDB, ElastiCache and AWS Backup. It owns storage lifecycle, backup and restore, encryption boundaries and consistency limits. It does not own application schema or query code (`database*`), VPC design beyond the subnet the store sits in (`aws-networking`), or IAM policy design beyond the data-access role (`aws-operations`).

Activate when:

- "Should this be RDS, Aurora, DynamoDB, ElastiCache or just S3?"
- "Design backup, retention and a restore test for this data."
- "Where does encryption happen and who owns the key?"
- "S3 costs are climbing; design lifecycle."
- "Reads are stale after a write" or "the cache serves old data".
- "We need Multi-AZ / a read replica / point-in-time recovery."

## When not to use

- **The task is account, region or organization structure.** Use `aws`.
- **The task is compute sizing or scaling.** Use `aws-compute`.
- **The task is VPC, subnet, security-group or endpoint design for the store.** Use `aws-networking`.
- **The task is IAM least privilege, alarms, cost governance or incident command.** Use `aws-operations`.
- **The task is schema design, query tuning or migrations.** Use `database`, `postgresql` or the engine-specific skill.
- **The task is a Kubernetes persistent-volume or operator concern.** Use `kubernetes` and its children.
- **You are asked to delete, truncate, fail over or restore without approval.** Stop at a reviewed plan and require explicit confirmation.

## Project discovery

AWS data services are versioned by API and engine; the AWS CLI version 2 is the current major CLI. Establish what exists before advising.

| Area | What to establish |
|---|---|
| Store inventory | S3 buckets, RDS/Aurora clusters and instances, DynamoDB tables, ElastiCache caches, and their regions. |
| Engine and version | RDS engine and version, Aurora edition, DynamoDB capacity mode, ElastiCache engine (Valkey, Memcached, Redis OSS). |
| Access pattern | Read/write ratio, key access, range queries, joins, object size, hot keys, TTL. |
| Consistency need | Strong read-after-write, eventual, transactional, session consistency, cache staleness tolerance. |
| Durability and RPO/RTO | Backup retention, cross-region copies, restore time objective, acceptable data loss. |
| Encryption | At rest and in transit, key type (AWS owned, AWS managed, customer managed), who can use the key. |
| Network | Subnet placement, public accessibility, security groups, endpoints. |
| Cost | Storage class, requests, provisioned capacity, instance hours, I/O, snapshots, data transfer. |
| Change context | Environment, owner, approval, rollback and data-loss boundary. |

If credentials are unavailable, record the gap and mark live-state claims as inferred.

## Workflow

1. **Freeze the target.** Account, region, store, environment and exact identifiers.
2. **Read the current state.** Describe buckets, clusters, tables and caches; read backup and encryption settings. Do not infer from a repository.
3. **Classify the access pattern.** Use the selection table below; write the requirement before the service.
4. **Design the data boundary.** Schema or key model, partitioning, retention, lifecycle and TTL.
5. **Design durability.** Backup plan, retention, cross-region or cross-account copies, and a restore test.
6. **Design the encryption boundary.** Key type, key policy, and who can decrypt. Record the choice.
7. **Design consistency handling.** Read-after-write, replica lag, cache invalidation, idempotency.
8. **Plan the change and rollback.** Name the snapshot or restore point, the maintenance window and the data-loss boundary.
9. **Hand off execution.** The user applies changes. Do not claim a restore, failover or migration ran.
10. **Verify by evidence.** Restore a copy, read the replica, compare checksums, follow the cache path. A successful `describe` is not proof of a working restore.
11. **Report.** Store chosen, evidence, trade-offs, unverified items and risk.

### Choosing a data store

| Access pattern | Lean toward | Note |
|---|---|---|
| Objects, assets, logs, data lake, backups | S3 | Object storage with lifecycle and versioning; not a database. |
| Relational OLTP, joins, transactions, familiar engine | RDS or Aurora | Aurora is MySQL/PostgreSQL-compatible with a distributed storage subsystem. |
| Key-value or document, predictable single-digit ms at scale | DynamoDB | Serverless NoSQL; design keys carefully; on-demand or provisioned. |
| Low-latency cache in front of a database or session store | ElastiCache | In-memory; not the system of record unless durability is enabled and understood. |
| Analytics over S3 | S3 plus a query engine | This skill covers the storage; query engines are separate. |

`references/data-selection.md` expands the comparison.

### Consistency boundaries

- **S3** provides strong read-after-write consistency for PUT and DELETE of objects in all regions, and for reads of some metadata; **bucket configuration** changes are eventually consistent. Plan for that difference.
- **DynamoDB** offers eventually consistent reads by default and strongly consistent reads on request; global tables replicate across regions, so cross-region reads can lag. Use transactions where all-or-nothing matters.
- **RDS/Aurora** read replicas lag; do not read your own write from a replica without a strategy. Multi-AZ failover is not the same as read scaling.
- **ElastiCache** is a cache: define invalidation and TTL, and never assume it is authoritative unless durability is enabled and you accept its guarantees.

`references/backup-encryption-consistency.md` has the deeper model.

## Correctness, security and operations

**Correctness**

- Choose the store from the access pattern, not from familiarity.
- Design the key or schema before the data volume grows; re-keying is expensive.
- Test the restore, not just the backup job.

**Security**

- Encrypt at rest and in transit; know whether the key is AWS owned, AWS managed or customer managed, and who can use it.
- Block public access on object stores; a public bucket or publicly accessible database is a finding.
- Least-privilege data-access roles; no embedded credentials.
- Snapshot and backup copies inherit access risk; protect them with vault policies and, where required, vault lock.
- Never print data or secrets.

**Operations and cost**

- Lifecycle cold data to cheaper classes and expire what you do not need.
- Right-size capacity mode or instance before committing.
- Snapshot and backup storage, requests and cross-region copies are common cost drivers; trace them.
- Alarm on storage growth, replication lag, backup failures and connection saturation.
- Do not quote prices; confirm in the console.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| No restorable backup | Backup exists but restore fails or is untested | Restore to a scratch target now; fix retention and permissions. |
| Accidental delete | Objects or table rows gone | Versioning, PITR, on-demand backup, vault lock; restore, do not recreate blindly. |
| Replica lag | Stale reads | Route reads to primary when needed, or accept and document staleness. |
| Cache incoherence | Old values served | Fix invalidation/TTL; bypass cache for critical reads. |
| Public exposure | Bucket or database reachable publicly | Block public access, restrict security groups, audit access. |
| Key loss | Data unreadable after key deletion | Protect KMS key policies; enable deletion protection; schedule deletion with a waiting period. |
| Throttling | DynamoDB or RDS connection errors | Fix hot keys, raise capacity, add backoff. |
| Runaway cost | Storage or requests grow | Lifecycle, TTL, right-size, trace the meter. |

`references/backup-encryption-consistency.md` and the skill's failure table together cover recovery.

## Verification and completion criteria

Verification is read-only evidence: `describe` output, backup job history, a restore to a scratch target, replica lag metrics, and checksums. Record what was checked, when and by whom. Never present an unrun restore as passed.

Complete when:

1. Each access pattern has a chosen store with a stated reason and an alternative.
2. The consistency boundary is stated per store.
3. Encryption key type and owner are recorded.
4. A backup, retention and restore plan exists, and the restore has been tested or is marked unverified.
5. Lifecycle or TTL is defined for object and time-series data.
6. Public access and credential exposure are checked.
7. The cost driver is named without invented numbers.
8. No change was applied, and the next action has an owner.

## Related first-party skills

- `aws`: family entry for account, region and cross-service reasoning.
- `aws-compute`: the workload that reads and writes the data.
- `aws-networking`: subnet, security-group and endpoint design for the store.
- `aws-operations`: IAM for data access, CloudWatch, quotas, cost and incident response.
- `database`, `postgresql`, `database-migrations`, `database-transactions`: schema, query, migration and transaction design.
- `cloud-architecture`, `cloud-reliability`, `cloud-cost`: provider-neutral design, resilience and cost.
- `security-secrets`, `security-auditing`: secret handling and control evidence.
- `terraform`, `terraform-changes`: expressing the data change as reviewed IaC.
- `reliability-disaster-recovery` (planned), `reliability-rollback`: DR and rollback design.

## External recommendations

None. Data-store choices depend on the workload, consistency needs, compliance and account, so a generic external skill cannot carry the context. The first-party fallback is this skill and its references. No third-party skills or scripts are bundled; any AWS sample is an unpinned dependency to review.

## Sources

- AWS, What is Amazon S3: https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html — accessed 2026-12-08.
- AWS, What is Amazon RDS: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Welcome.html — accessed 2026-12-08.
- AWS, What is Amazon Aurora: https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/CHAP_AuroraOverview.html — accessed 2026-12-08.
- AWS, What is Amazon DynamoDB: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html — accessed 2026-12-08.
- AWS, What is Amazon ElastiCache: https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/WhatIs.html — accessed 2026-12-08.
- AWS, What is AWS Backup: https://docs.aws.amazon.com/aws-backup/latest/devguide/whatisbackup.html — accessed 2026-12-08.
- AWS, What is the AWS CLI (version 2): https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-welcome.html — accessed 2026-12-08.

Engines, limits and prices change continuously. These pages were opened for this revision; no restore, failover or migration was executed.

## Reference map

| File | Load when |
|---|---|
| [Data selection](references/data-selection.md) | You are choosing among S3, RDS, Aurora, DynamoDB and ElastiCache. |
| [Storage and S3](references/storage-s3.md) | You are designing buckets, lifecycle, versioning or object security. |
| [Relational and NoSQL](references/relational-and-nosql.md) | You are comparing RDS/Aurora with DynamoDB or adding a cache. |
| [Backup, encryption and consistency](references/backup-encryption-consistency.md) | You are planning backups, a restore, key ownership or a consistency strategy. |
| [Sources](references/sources.md) | You need the source register, CLI anchor or version caveats. |

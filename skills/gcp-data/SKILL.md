---
name: gcp-data
description: "Select and design Google Cloud data services at the decision level: Cloud Storage, Cloud SQL, Spanner, BigQuery, Firestore and Pub/Sub. Covers access pattern and consistency fit, replication and location, encryption and key custody, lifecycle and retention, and the failure boundaries between them. Use when choosing a datastore, planning a migration or replication, or reviewing durability, cost and consistency. Read-only; the user applies changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: gcp
  category: infrastructure-devops
  kind: capability
---

# Google Cloud data

## Purpose and activation

Outcome: a named data service per data shape, justified by access pattern, consistency, scale and durability, with its location, replication, encryption, lifecycle and cost boundaries recorded.

Activate when:

- A datastore is not yet chosen: "should this be Cloud SQL or Spanner", "where do we put these files".
- A service is chosen but its location, replication, consistency or encryption model is in question.
- A migration, export or replication path must be designed.
- Retention, lifecycle, backup or point-in-time recovery is the task.
- Data cost or durability is under review.

## When not to use

- **The runtime that reads the data is the task.** Use `gcp-compute`.
- **IAM, monitoring, budgets or an incident is the task.** Use `gcp-operations`.
- **The broad project or service question is unanswered.** Start with `gcp`.
- **The query, schema or transaction internals of an engine are the task.** Use the matching `database*` or `postgresql*` skill; this skill owns selection and platform configuration, not engine internals.
- **Authentication or authorization protocol design is the task.** Use `authentication*`.
- **You are asked to create, resize, delete or reconfigure a datastore now.** Stop at a reviewed plan and name the change for the user.

## Project discovery

Record what was inspected and what remains unknown. Service features and limits differ by edition, engine version and location, so verify them for the instance in scope.

| Area | What to establish |
|---|---|
| Data shape | Structured relational, semi-structured document, object/blob, analytical columnar, or event stream. |
| Access pattern | Read/write ratio, point lookup vs scan vs join, query shape, concurrency, and whether analytics runs on the same data as transactions. |
| Consistency | Whether reads must be strongly consistent, externally consistent, or can tolerate eventual consistency. |
| Scale | Current size and growth, write throughput, expected QPS, and the sharding or partitioning key. |
| Durability and RPO/RTO | Backup frequency, point-in-time recovery need, cross-region requirement, and acceptable restore time. |
| Location | Where data must reside for latency and regulation, and whether the service is regional, dual-region or multi-region. |
| Encryption | Default Google-managed keys, CMEK need, key ring location, or customer-supplied keys. |
| Retention | Hot/warm/cold access split, legal hold, object lock, TTL, and lifecycle rules. |
| Identity | Which workloads and humans read or write, and with which roles. |
| Cost drivers | Storage class and retrieval, egress, replicas, capacity units, and query bytes scanned. |
| Acceptance | The measurable outcome, migration cutover criteria and the rollback point. |

The Google Cloud CLI was at 594.0.1 on 2026-11-21; confirm with `gcloud version`.

## Workflow

1. **Describe the data before the product.** Write the shape, query pattern, consistency requirement, scale and retention. Most selection mistakes come from skipping this.
2. **Shortlist by fit.** Use the table below. Name one or two candidates and the constraint that decides between them.
3. **Check location and support.** Confirm the service, edition and engine version are available in the required region or multi-region location and support the needed replication mode.
4. **Design consistency and transactions.** State which reads must be strong, where stale reads are acceptable, and which operations need a transaction or idempotency key.
5. **Design durability.** Choose backup schedule, point-in-time recovery window, cross-region copy, and restore test. A backup that has never been restored is unproven.
6. **Design encryption and access.** Default to Google-managed encryption; add CMEK only with a stated compliance requirement and a plan for key availability, since a lost or disabled key can make data unreadable. Prefer IAM over long-lived credentials.
7. **Design lifecycle and retention.** Set storage classes, transition and delete rules, versioning and soft delete, and legal-hold needs. Estimate the effect on both cost and recoverability.
8. **Plan migration and cutover.** For an existing store: snapshot, dual-write or backfill, verification query, cutover window, rollback target and decommission.
9. **Hand off.** The user creates and changes resources. Provide the reviewed configuration and the verification queries.

### Service selection

| Service | Fits | Watch |
|---|---|---|
| Cloud Storage | Unstructured objects, blobs, backups, data-lake files, static assets, artifacts. | Storage class and retrieval cost; lifecycle can delete data; hierarchical namespace is set only at bucket creation; versioning and soft delete affect cost. |
| Cloud SQL | Managed MySQL, PostgreSQL or SQL Server for conventional relational apps. | Instance capacity ceilings; connection limits; HA is a standby in another zone, not horizontal scale; engine version support windows. |
| Spanner | Horizontally scalable relational workloads needing strong global consistency and high availability. | Minimum capacity; cost model (processing units and replicas); schema and hotspot design matter; not every MySQL/Postgres feature exists. |
| BigQuery | Analytical warehouse, large scans, aggregation, BI and ML over columnar data. | On-demand cost is per bytes scanned; reservations change the model; it is not an OLTP database. |
| Firestore | Mobile, web and server document data with real-time sync and offline support. | Read/write cost model; query/index limits; choose Standard vs Enterprise edition deliberately. |
| Pub/Sub | Asynchronous decoupling, event distribution, streaming ingestion, fan-out. | Delivery is not exactly-once; design idempotent consumers, dead-letter handling and retention. |

These are orientations. Confirm edition, region and limit on the official page for the service in scope; quotas and prices change.

### Consistency and replication

- **Cloud SQL:** HA keeps a standby in another zone and fails over; read replicas scale reads but can lag. Know whether a read must go to the primary.
- **Spanner:** synchronous replication with strong external consistency; single-region, dual-region and multi-region trade cost and latency for failure tolerance.
- **BigQuery:** storage is replicated automatically across multiple locations; the location is chosen per dataset and cannot be casually changed.
- **Cloud Storage:** a regional bucket survives a zone failure; dual and multi-region survive a region failure at higher cost. Object versioning protects against overwrite, not against a bucket-level lifecycle mistake.
- **Firestore:** multi-region replication is automatic with strong consistency; region choice is still a latency and residency decision.
- **Pub/Sub:** at-least-once delivery is the safe assumption; consumers must be idempotent and handle duplicates and redelivery.

## Correctness, security and operations

**Correctness**

- Match the service to the query, not to the data volume alone. BigQuery is wrong for a per-row transactional workload; Spanner is overkill for a small, single-region app.
- Know the transaction boundary. Multi-document or multi-row atomicity differs by service; do not assume it.
- Test restore, not only backup. Record the last successful restore drill.
- Location is a property of the data: record it per dataset, bucket, instance or database.
- Schema and index changes on a live store need a migration plan and a rollback.

**Security**

- Prefer IAM roles over service account keys, and grant at the narrowest resource.
- Default to Google-managed encryption; when using CMEK, restrict key access and plan for key disablement.
- A public bucket or publicly reachable database endpoint is a finding. Check before declaring a design private.
- Do not print data contents, keys or connection strings in a report; record resource names and metadata only.

**Cost**

- Cloud Storage: class, retrieval, operation count, versioning and soft delete all contribute; lifecycle rules move cost as well as data.
- BigQuery: bytes scanned dominates on-demand cost; partitioning, clustering and `--dry_run` estimates reduce waste.
- Spanner and Cloud SQL: provisioned capacity or instance size is a fixed cost; replicas multiply it.
- Firestore and Pub/Sub: per-operation and per-message cost rewards batching and careful indexes.
- Never quote a price. Name the driver and point to the pricing page.

**Operations**

- Keep the data location, encryption mode, backup policy and owner in one record.
- Change one thing at a time during a migration and verify with a row/object count and a checksum or sample query.
- Retain the previous copy until the new store passes its window.
- Route an outage or data-loss event to `gcp-operations` and `reliability-incident-response`.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong engine fit | Transactions are slow, or analytics locks the app database | Re-classify the workload and split OLTP from OLAP rather than tuning indefinitely. |
| Lifecycle mistake | Objects vanish or cost jumps after a rule change | Pause the rule, restore from versioning or backup, and preview the rule on a copy first. |
| Unrestorable backup | Restore fails or takes far longer than the RTO | Run a restore drill now; fix retention, permissions and capacity; update the RPO/RTO claim. |
| Replica lag | A read returns stale data | Send that read to the primary or accept and document staleness. |
| Key unavailability | CMEK-protected data becomes unreadable | Protect the key, alert on disablement, and test key recovery before relying on CMEK. |
| Hotspot | One shard or key range saturates | Redesign the key or partitioning scheme; monitor per-key distribution. |
| Duplicate events | A Pub/Sub consumer processes the same message twice | Make consumers idempotent; use a dedupe key; add a dead-letter subscription. |
| Public exposure | A bucket or database endpoint is internet-reachable | Stop, narrow access, and involve `gcp-operations` or `security`. |
| Unverified migration | "Data is migrated" with no count or checksum | Withdraw the claim; run a verification query and compare before cutover. |

When blocked, report the service, location, what could not be inspected, the risk that remains and which access or decision would unblock it.

## Verification and completion criteria

Read-only checks, run only with permission:

- `gcloud storage buckets describe gs://BUCKET` and `gcloud storage ls gs://BUCKET` — location, class, versioning, retention and contents.
- `gcloud sql instances describe INSTANCE` and `gcloud sql backups list --instance INSTANCE` — edition, availability, network and backups.
- `gcloud spanner instances describe INSTANCE` and `gcloud spanner databases describe DATABASE --instance INSTANCE` — capacity, edition, location and schema.
- `bq show --format=prettyjson DATASET` and `bq query --dry_run` — dataset location, access and bytes scanned.
- `gcloud firestore databases describe` and `gcloud pubsub topics list` / `gcloud pubsub subscriptions describe` — database mode and messaging retention.

Complete when:

1. Each data shape has a chosen service and the deciding constraint, with rejected alternatives named.
2. Location, consistency model and replication mode are stated per service.
3. Encryption mode and key custody are decided, with CMEK only for a stated reason.
4. Backup, point-in-time recovery, retention and lifecycle are designed, and a restore has been tested or is listed as unverified.
5. Cost drivers are named without fabricated prices.
6. Migration cutover, verification query and rollback point are stated when moving data.
7. No resource was changed, and the change is left to the user.

## Related first-party skills

- `gcp` — project, region and service context.
- `gcp-compute` — the runtime that reads or writes the data.
- `gcp-operations` — IAM, monitoring, budgets and incident response.
- `cloud-architecture`, `cloud-reliability`, `cloud-cost` — provider-neutral design, resilience and billing.
- `database`, `database-migrations`, `database-transactions`, `postgresql*` — engine internals, migration and transaction design.
- `security-secrets`, `security-secure-design`; `observability`, `reliability-disaster-recovery` (planned) — secret handling, secure design, telemetry and DR.
- `terraform`, `terraform-changes`, `terraform-state` — repeatable data infrastructure and plan review.

Load only the skill that owns the next layer. If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. No verified external skill in the catalog applies to Google Cloud data services. The first-party fallback is this skill and its references. No third-party schemas, policies or scripts are bundled.

## Sources

Opened 2026-12-08. Service editions, limits and prices change; re-check the official page for the service in scope.

- Google Cloud, Cloud Storage introduction (classes, locations, versioning, soft delete, encryption): https://cloud.google.com/storage/docs/introduction
- Google Cloud, Cloud SQL introduction (engines, HA, backups, networking): https://cloud.google.com/sql/docs/introduction
- Google Cloud, Spanner product overview (consistency, replication, editions): https://cloud.google.com/spanner/docs/overview
- Google Cloud, BigQuery overview (serverless, compute/storage separation, ACID): https://cloud.google.com/bigquery/docs/introduction
- Google Cloud, Firestore overview (editions, multi-region, SLA): https://cloud.google.com/firestore/docs/overview
- Google Cloud, Pub/Sub overview (topics, subscriptions, decoupling): https://cloud.google.com/pubsub/docs/overview
- Google Cloud, Google Cloud CLI release notes — latest 594.0.1 (2026-11-21): https://cloud.google.com/sdk/docs/release-notes

## Reference map

| File | Load when |
|---|---|
| [Service selection](references/service-selection.md) | You must choose among Cloud Storage, Cloud SQL, Spanner, BigQuery, Firestore and Pub/Sub. |
| [Consistency and replication](references/consistency-and-replication.md) | You are deciding read consistency, HA, replicas or multi-region placement. |
| [Encryption and lifecycle](references/encryption-and-lifecycle.md) | You are choosing key custody, retention, versioning or storage-class transitions. |
| [Failure modes](references/failure-modes.md) | Data is missing, stale, costly or unrestorable and you must separate cause from symptom. |
| [Sources](references/sources.md) | You need the dated source register and version caveats. |

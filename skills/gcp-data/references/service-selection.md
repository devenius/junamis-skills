# Data service selection

Choose by data shape, query pattern and consistency, then check scale and durability.

## Selection matrix

| Requirement | Cloud Storage | Cloud SQL | Spanner | BigQuery | Firestore | Pub/Sub |
|---|---|---|---|---|---|---|
| Unstructured objects | **best** | no | no | no | no | no |
| Conventional OLTP, joins, stored procedures | no | **best** | good | no | partial | no |
| Global strong consistency at scale | no | limited | **best** | no | good | no |
| Large analytical scans / BI | good (external) | no | good (columnar) | **best** | no | no |
| Mobile/web real-time document sync | no | no | no | no | **best** | no |
| Asynchronous fan-out / streaming | no | no | no | ingest | no | **best** |
| Serverless with no capacity planning | **yes** | no | no | **yes** | **yes** | **yes** |

## Pairing rules

- Transactions in Cloud SQL or Spanner, analytics in BigQuery, files in Cloud Storage, events in Pub/Sub, document sync in Firestore.
- Do not run analytics on the OLTP primary. Export or federate.
- Do not use BigQuery as a transactional row store; its cost and latency model is analytical.
- Do not put blobs in a relational database when Cloud Storage is the right home; store the object key instead.
- Spanner is the choice when you need relational semantics *and* horizontal scale *and* high availability; otherwise Cloud SQL is simpler.

## Per-service decision notes

**Cloud Storage**
- Storage class by access frequency: Standard, Nearline, Coldline, Archive (and Rapid for high-performance colocated workloads).
- Location: region, dual-region or multi-region. Hierarchical namespace is set only at bucket creation.
- Uniform bucket-level access simplifies IAM; object ACLs are the alternative.
- Versioning and soft delete protect against deletion; lifecycle rules can also delete data. Preview a lifecycle rule before applying it.

**Cloud SQL**
- Engine and version support windows matter; check end-of-life.
- HA is a standby in another zone with failover, not read scale. Read replicas lag.
- Prefer private IP plus the Auth Proxy over public IP.
- Editions differ in availability and maintenance behavior; verify.

**Spanner**
- Capacity is provisioned in processing units (1 node = 1000 processing units) per replica; regional, dual-region and multi-region change cost and failure tolerance.
- Two SQL dialects: GoogleSQL and PostgreSQL. The choice affects portability and features.
- Schema and key design drive hotspots; a monotonically increasing key is a common mistake.

**BigQuery**
- Location is per dataset (regional or multi-region) and storage is automatically replicated.
- On-demand pricing is per bytes scanned; partitioning, clustering and `--dry_run` reduce waste. Reservations switch to capacity pricing.
- Federated queries and external tables avoid copying but still move data.

**Firestore**
- Standard vs Enterprise edition have different capabilities (Enterprise adds MongoDB compatibility) and pricing. Choose deliberately.
- Multi-region replication is automatic with strong consistency.
- Indexes and read patterns drive cost; denormalize for document reads.

**Pub/Sub**
- Assume at-least-once delivery: consumers must be idempotent and tolerate duplicates and redelivery.
- Set retention, dead-letter topics and retry policy.
- Push subscriptions need auth and backpressure; pull subscriptions need flow control.

## Verification

Before committing to a service, write the top three queries or operations, the expected QPS and size, the consistency requirement, and the restore target. If the service cannot satisfy all four on its official documentation, reconsider.

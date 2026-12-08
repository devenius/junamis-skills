# S3: storage, lifecycle and object security

## Model

S3 stores objects (data plus metadata) in buckets, identified by key and optional version. General-purpose buckets are the default; directory buckets serve low-latency and data-residency cases; table and vector buckets serve analytics and vector data. Bucket names in the global namespace are unique across accounts in a partition.

## Consistency

- PUT and DELETE of objects: strong read-after-write in all regions, including overwrites and deletes.
- Bucket configuration changes: eventually consistent. After enabling versioning, allow propagation time before relying on it.
- Concurrent writers to the same key: last writer wins; there is no cross-key atomicity. Build idempotency or locking in the application.

## Storage classes and lifecycle

- Match the class to access: Standard, Intelligent-Tiering, Standard-IA, One Zone-IA, Glacier tiers, Express One Zone.
- Lifecycle rules transition cold objects and expire what must not be kept forever.
- Versioning protects against overwrite and delete; pair it with lifecycle rules that expire old versions or cost grows silently.
- Object Lock gives WORM retention for compliance.

## Security

- Block Public Access is on by default at the bucket level; keep it on unless a public use case is explicitly approved.
- Prefer bucket policies and access points over ACLs; ACLs are disabled by default with bucket-owner-enforced ownership.
- Use IAM roles for workloads; use access points with scoped policies for shared datasets.
- Enforce TLS and encryption at rest; decide key ownership (SSE-S3, SSE-KMS with AWS managed or customer managed key, DSSE-KMS).
- Enable access logging and CloudTrail data events where audit needs them.
- Restrict access points to a VPC where private access is required.

## Backup and recovery

- Versioning is not a backup by itself; use replication or AWS Backup for a copy in another bucket, account or region.
- Replication copies objects and metadata to a destination bucket; it is not a point-in-time snapshot.
- Test restoring an object and listing versions before you need it.

## Cost drivers

Requests, storage by class, retrieval from archive, replication, and early deletion. Trace with Storage Lens and inventory before optimizing.

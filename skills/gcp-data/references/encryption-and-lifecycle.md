# Encryption, lifecycle and retention

## Encryption layers

| Mode | Who holds the key | Use when |
|---|---|---|
| Google-managed (default) | Google | Most workloads; no extra requirement |
| CMEK (Cloud KMS) | You, in a key ring | A compliance rule requires customer-controlled keys |
| CSEK (customer-supplied) | You, per request | A rule requires Google never store the key |

CMEK adds a dependency: if the key is disabled, destroyed or its principal loses access, the data becomes unreadable. Before enabling CMEK:

1. Confirm the key ring location matches the data location where required.
2. Restrict key access narrowly and separate key admin from key user.
3. Alert on key disablement or pending destruction.
4. Document the recovery procedure.
5. Test that a workload can still read data after a key rotation.

Encryption in transit is separate from encryption at rest; do not let one stand in for the other.

## Retention and lifecycle

### Cloud Storage

- **Storage classes:** Standard, Nearline, Coldline, Archive (plus Rapid for high-performance workloads). Moving cold data down saves storage cost but adds retrieval cost and minimum-duration constraints.
- **Autoclass** moves objects automatically by access pattern.
- **Object Lifecycle Management** can transition or delete by age, version count or class. A mistaken `Delete` rule removes data permanently unless versioning or retention protects it.
- **Object Versioning** keeps noncurrent versions; each costs storage.
- **Soft delete** is enabled by default for buckets with a seven-day retention period on the page opened; verify the current default.
- **Bucket Lock / Object Retention** enforce immutability for compliance. They can prevent deletion of data you later want gone.
- **Hierarchical namespace** is set only at bucket creation; it cannot be enabled later.

Preview a lifecycle rule against a copy or with the rule's dry-run capability where available before applying it to production.

### Databases

- Cloud SQL: automated backups plus point-in-time recovery (binary logging) where supported; retention settings.
- Spanner: backups and point-in-time recovery; retention has a retention period.
- BigQuery: table snapshots, time travel, and dataset-level default table expiration.
- Firestore: backups and export; TTL policies for expiring documents.
- Pub/Sub: message retention and subscription retention; dead-letter topics keep failed messages.

## Cost levers

- Storage class and retrieval pattern.
- Versioning and soft delete keeping noncurrent copies.
- Replica count and multi-region.
- BigQuery bytes scanned and long-term storage pricing.
- Firestore and Pub/Sub operation volume.

Name the lever; do not quote a price. Confirm on the service pricing page.

## Retention checklist

1. What must be kept, for how long, and why (legal, audit, product)?
2. What must be deleted, and how is deletion proven?
3. What protects against accidental deletion (versioning, soft delete, lock)?
4. What protects against ransomware or a bad actor with delete rights (immutability, separate key)?
5. Who can change the retention policy, and is that change audited?

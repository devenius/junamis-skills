# Object model, consistency and durability

Load this when you must model files, decide what is authoritative, or reason about
what a successful write actually guarantees.

## The model

An object is a key, a value, metadata and (in a versioned bucket) a version ID. A
bucket is a policy and administrative container, not a directory. `/` in a key is
just a character; there are no empty directories and no atomic rename.

| Element | Authoritative for | Not authoritative for |
|---|---|---|
| Object bytes | The stored file | Searchable attributes |
| User metadata | Small descriptive tags | Mutable business state |
| Version ID | One revision | A global ordering across keys |
| ETag | An opaque validator | A content hash for multipart objects |
| Database row | Queryable metadata, ownership, status | The bytes themselves |

Keep two sources of truth deliberately: object storage for bytes, a relational store
for anything you query, join or update transactionally. Reconcile them with an
idempotent job that lists objects and rows and reports drift in both directions.

## Consistency

- Amazon S3 has delivered strong read-after-write consistency for PUT and DELETE,
  plus strong list consistency, since December 2020. After a successful write, a
  subsequent read or list sees it. Updates to one key are atomic.
- Other providers document their own behavior. Read the current page for the
  detected service; do not assume S3's guarantee transfers to a compatible API.
- A CDN adds its own caching layer in front of the origin. Origin consistency does
  not imply edge freshness; that is a `object-storage-delivery` concern.
- Distributed clients still race. Strong consistency means the last committed write
  wins and is visible; it does not serialize two writers who both read then write.
  Use conditional writes (`If-None-Match`, `If-Match`) or unique keys.

## Durability, availability and backup

Durability is the probability bytes survive; availability is the probability you can
reach them now. They are different, and neither is backup.

| Threat | Replication helps? | Needs versioning/lock/backup? |
|---|---|---|
| Disk or node failure | Yes | No |
| Region outage | Only with cross-region replication | Depends on RTO |
| Accidental delete | No | Yes |
| Lifecycle misconfiguration | No | Yes |
| Ransomware overwrite | No | Yes |
| Application bug writing bad data | No | Yes |

Versioning turns an overwrite or delete into a new version or delete marker; the old
bytes remain and bill. Object lock adds WORM retention. A separate account or
provider copy protects against credential compromise. Decide which threats are in
scope before claiming a bucket is "backed up".

## Cost classes

Estimate the full bill, not the storage line:

- GB-month by storage class, including noncurrent versions, incomplete multipart
  parts and minimum billable object sizes.
- Request counts: PUT/GET/LIST and multipart calls differ in price by class.
- Egress to the internet; some providers (for example Cloudflare R2) charge none,
  others do.
- Retrieval fees and minimum storage durations for infrequent and archive classes.
- Transition requests and early-deletion charges.
- Replication and cross-region transfer.

Do not quote a price without reading the provider's current pricing page for the
region and class.

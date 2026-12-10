---
name: object-storage
description: "Build durable object storage and file delivery: model buckets, keys, metadata and versions; reason about consistency, durability and cost classes; choose among S3, GCS, Azure Blob and S3-compatible services; and route upload, lifecycle, delivery, provider or self-hosted work to the right capability. Use for broad storage design, a new file feature, or deciding which object-storage skill applies. Does not replace provider IAM, CDN or database skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: object-storage
  category: data-persistence
  kind: integration
---

# Object storage

Object storage is a flat namespace of immutable blobs addressed by key, with metadata and optional versions, served over HTTP. It looks like a filesystem and is not one: there are no real directories, no partial in-place edits, and no cheap rename. Most production incidents come from treating it as a database (listing to answer a query), as a trusted input (storing whatever a browser sends), or as free (forgetting versions, incomplete multipart uploads and egress).

This family establishes the storage facts first, then routes to one capability.

## Purpose and activation

Outcome: a named bucket and object model, with the provider, consistency expectations, durability and cost posture, access boundary and owning capability recorded before any file feature is built.

Activate when:

- A product needs its first file upload, download or media feature.
- The request is broad: "add file storage", "our uploads are broken", "design our asset pipeline".
- You must choose between S3, GCS, Azure Blob, Cloudflare R2 or another S3-compatible service.
- A bucket, key scheme, metadata contract or versioning decision is being introduced or changed.
- Several storage concerns overlap (upload path, retention, CDN, provider limits) and the owner of each is unclear.
- "Which object-storage skill applies?" when the concern is not yet narrowed.

This family owns the object model and the choice of capability. It does not own provider IAM design, CDN edge configuration or database modeling.

## When not to use

- **The upload path (signed URLs, multipart, validation, quarantine) is the task.** Use `object-storage-uploads`.
- **Versioning, lifecycle rules, retention, legal hold, archival tiers or deletion are the task.** Use `object-storage-lifecycle`.
- **Public/private access, signed downloads, CDN, cache headers, range requests or content-disposition are the task.** Use `object-storage-delivery`.
- **Provider selection, S3-compatible quirks, IAM shape or migration is the task.** Use `object-storage-providers`; when you run the service yourself, use `self-hosted-object-storage`.
- **Relational modeling, queries or transactions over file metadata.** Use `database` and its children; the object store is not the system of record for queryable state.
- **Cloud account IAM, networking or cost governance beyond storage.** Use `cloud` / `cloud-security` / `cloud-cost`, or provider-specific `aws`, `gcp`, `azure`.
- **CDN edge logic, Workers or cache rules beyond storage origin.** Use `cloudflare` and its children.
- **Secret storage for access keys.** Use `security-secrets`.
- **A live data-loss or exposure incident.** Stabilize with `reliability-incident-response` first.

## Project discovery

Read-only, before recommending anything.

| Area | Evidence to collect |
|---|---|
| Provider and endpoint | S3, GCS, Azure Blob, R2, MinIO or other; region; path-style vs virtual-hosted; custom domain |
| SDK and tools | Installed SDK package and version, CLI version, language runtime; presigned URL signer in use |
| Buckets | Names and purpose, public vs private, versioning state, object lock, default encryption, lifecycle rules |
| Object model | Key scheme, tenant/user prefixes, metadata fields, content types, expected object sizes and counts |
| Access | Bucket policy, ACLs, IAM roles, signed-URL issuer, who can list/get/put/delete |
| Upload path | Direct-to-storage or proxied, single or multipart, body limits, validation, scanning, quarantine |
| Delivery | Direct origin, CDN, cache headers, signed downloads, range support, image variants |
| Consistency needs | Read-after-write, list-after-write, overwrite races, multi-writer keys |
| Data classes | Hot, warm, archive; retention minimums; legal holds; deletion obligations |
| Cost drivers | Storage GB-month, request counts, egress, retrieval, early deletion, incomplete uploads |
| Constraints | Data residency, encryption/key management, compliance, budget, change freeze |
| Acceptance | The measurable condition that closes the task and who accepts residual risk |

Do not assume limits, defaults or prices from memory. Read the provider's current page for the detected service and record the version or check date.

## Workflow

1. **Freeze the facts.** Record provider, region, SDK version, bucket names and the exact API surface in use. A local emulator result is not a provider result.
2. **Model the object.** For each file class define key, content type, size range, metadata, version policy, owner and retention. Decide what is authoritative: the object store for bytes, a database for queryable metadata.
3. **Pick the consistency contract.** State whether the code needs read-after-write, list-after-write or compare-and-swap. Choose conditional writes or versioning where overwrite is dangerous.
4. **Set the durability and availability posture.** Decide whether one zone is acceptable, whether cross-region replication is required, and what recovery time the metadata can tolerate.
5. **Class the data by cost.** Separate hot serving data, infrequent data and archive. Estimate request, egress and retrieval costs, not only storage.
6. **Bound access.** Decide public vs private per prefix, name the signing authority, and keep list/write off the public surface.
7. **Select one capability.** Use the table below. Add a second only when evidence crosses the boundary, and state the order.
8. **Design the upload and validation boundary.** Delegate the mechanics to `object-storage-uploads`; require size, type and tenant limits before bytes land.
9. **Design lifecycle and deletion.** Delegate to `object-storage-lifecycle`; require a version/backup check and explicit approval for destructive changes.
10. **Design delivery.** Delegate to `object-storage-delivery`; decide cacheability, signed access and variant strategy.
11. **Plan verification before change.** Use a provider-native check: a head/get after a put, an oversize upload rejection, an expired URL, a cross-tenant key rejection, a lifecycle transition on a test object.
12. **Plan rollback.** State the restore point, version availability, lifecycle reversibility and data-loss boundary.
13. **Hand off execution.** The user runs bucket-policy, lifecycle and production commands. Do not claim one ran unless its output was observed.
14. **Report.** Provider identity, object model, selected capability, evidence, checks run, rollback and residual risk.

### The object model

| Element | Meaning | Design consequence |
|---|---|---|
| Bucket | Administrative and policy container | One bucket can host many prefixes; separate buckets when policy, region, retention or cost must differ |
| Key | Full name of the object; `/` is a character, not a directory | Generate opaque keys server-side; never trust a client path |
| Value | Arbitrary bytes | Validate bytes, not the extension or declared type |
| Version ID | Identity of one revision in a versioned bucket | Needed for rollback and for permanent deletion |
| Metadata | System and user key/value pairs | Keep it small and non-authoritative; copy it deliberately on rewrite |
| ETag | Opaque validator, not always an MD5 | Do not use it as a content hash for multipart objects |

### Consistency and durability

- S3 has provided strong read-after-write consistency for PUT/DELETE and strong list consistency since December 2020; a successful write is immediately readable. Do not carry old eventual-consistency workarounds into new code.
- GCS, Azure Blob and R2 document their own consistency models. Read the current page rather than assuming S3's model transfers.
- Durability is not backup. Replication protects against device failure, not against an application deleting the object, a lifecycle rule expiring it, or ransomware overwriting it. Use versioning, object lock or a separate copy for those.
- A delete in a versioned bucket normally creates a delete marker; the bytes remain and bill. "Deleted" in the console may not mean erased.

### Cost classes

Storage is only one meter. Model the whole bill: GB-month by class, PUT/GET/LIST requests, egress to the internet, retrieval from cold classes, transition requests, early-deletion charges, and orphaned multipart parts. Cloudflare R2 charges no egress; other providers do. Do not quote prices without checking the current pricing page for the region.

### Choosing a capability

| Capability | Load when | Keep out when |
|---|---|---|
| `object-storage-uploads` | Granting write access, multipart/resumable transfer, size/type limits, scanning, quarantine | The question is only who may read the object |
| `object-storage-lifecycle` | Versioning, expiration, retention, legal hold, archive tiers, deletion | The object is live and only delivery is discussed |
| `object-storage-delivery` | Public/private access, signed downloads, CDN, caching, ranges, variants | The file is not yet stored or validated |
| `object-storage-providers` | Choosing or migrating a provider, S3-compatible gaps, API portability | The provider is fixed and the question is one feature |
| `self-hosted-object-storage` | Running your own S3-compatible service (SeaweedFS, Garage, MinIO), durability/backup or on-prem operations | You consume a managed provider and only need its API behavior |

If evidence spans two, state the order: provider (managed or self-hosted) → model → upload → lifecycle → delivery.

## Correctness, security and operations

**Correctness**

- The object store is authoritative for bytes; the database is authoritative for searchable metadata. Reconcile them with an idempotent job and record drift.
- Keys are global within a bucket. A collision or a client-chosen key is an overwrite bug, not a naming preference.
- Multipart ETags are not content MD5s. Store the checksum you computed, not the ETag, when you need integrity.
- Overwrites are atomic per key but last-writer-wins by default. Use conditional writes or unique keys when two writers can target one key.

**Security**

- Default to private. A public bucket is enumerable unless listing is blocked, and every object is world-readable.
- Treat presigned URLs as bearer tokens: anyone with the URL has the permission until it expires.
- Enforce tenant prefixes in server code and, where supported, in the policy condition. Never accept the key from the client.
- Keep credentials out of client bundles, logs and repositories. Prefer short-lived role credentials over long-lived keys.
- Scan untrusted uploads before serving them; serve user content from a separate origin with a safe content type.

**Operations**

- Every bucket needs an owner, a purpose, an access review and a deletion policy.
- Record the bucket, prefix, provider, region and configuration revision with each incident.
- Alert on egress, request spikes, 4xx/5xx rates and incomplete multipart uploads.
- Keep a tested path to restore a version and to disable a lifecycle rule.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Client-chosen key | One user overwrites another's object | Server-generate keys; enforce prefix; test a cross-tenant key |
| Unbounded presigned PUT | A "5 MB avatar" endpoint stores gigabytes | Use a POST policy with a size range or a server cap |
| Trusted content type | Stored HTML/SVG executes on your origin | Byte-sniff, allowlist, serve as attachment from a separate domain |
| Orphaned multipart parts | Storage bill grows with no visible objects | Abort API plus a lifecycle abort rule |
| Lifecycle on versioned bucket | "Deleted" data still bills and is still recoverable | Expire noncurrent versions deliberately after a retention decision |
| Delete marker confusion | GET returns 404 but bytes remain | Inspect versions; remove markers deliberately |
| Lifecycle + object lock | Rule never deletes protected versions | Read lock status; do not shorten compliance retention |
| Version explosion | Every overwrite bills forever | Noncurrent expiration with a retained-version count |
| Egress surprise | Bill driven by downloads, not storage | Use a CDN, check egress terms, consider an egress-free provider |
| Early-deletion charge | Objects deleted before the class minimum | Check minimum storage duration before moving or deleting |
| Wrong region or bucket | Latency, residency or cost violation | Verify endpoint and bucket location before writes |
| Assumed S3 parity | A feature silently differs on R2/GCS/Azure | Check the provider's compatibility page per operation |

Never claim a limit, price, default or provider behavior that was not read from the current documentation or observed.

## Verification and completion criteria

Read-only checks, run only with permission:

- `aws s3api head-bucket` / `head-object`, `gcloud storage buckets describe`, `az storage container show`, or the SDK equivalent for existence and metadata.
- A put-then-get round trip in a non-production bucket.
- An oversize and a wrong-type upload rejection.
- An expired and a cross-tenant signed URL rejection.
- `list-multipart-uploads` older than the abort window.
- A lifecycle rule evaluated on a disposable object.

Complete when:

1. Provider, region, SDK version and buckets are recorded or explicitly unknown.
2. The object model (key, type, size, metadata, version, owner) is written for each file class.
3. The consistency and durability contract is stated.
4. One capability is selected with evidence, or the cross-capability order is justified.
5. Access is private by default with a named signing authority.
6. Upload limits, lifecycle/deletion policy and delivery strategy are delegated by name.
7. Cost drivers are listed with the meters that will be watched.
8. Verification actually run is distinguished from inferred.
9. Production commands are named and left to the user.
10. Residual risk and the accepting owner are stated.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `object-storage-uploads` | Write access, multipart, validation, scanning | Upload path |
| `object-storage-lifecycle` | Retention, versioning, archive, deletion | Data lifetime |
| `object-storage-delivery` | Access, CDN, caching, ranges, variants | Read path |
| `object-storage-providers` | Provider choice, compatibility, migration | Platform |
| `self-hosted-object-storage` | You operate the storage service yourself | Self-hosted platform |
| `cloudflare-storage` | R2 or Cloudflare storage specifics dominate | Provider implementation |
| `aws` / `aws-data`, `gcp` / `gcp-data`, `azure` / `azure-data` | The storage is one service in a broader cloud account | Cloud platform |
| `cloud`, `cloud-cost`, `cloud-security` | Cost or security spans the account | Cloud governance |
| `database`, `database-modeling` | File metadata must be queried relationally | Metadata store |
| `backend`, `backend-http-api` | Storage is one dependency of a service | Application structure |
| `security`, `security-secrets`, `authentication-authorization` | Threat model, secrets or object authorization | Security domain |
| `frontend-security` | Browser upload/download and content sniffing | Client risk |
| `devops-deployment` | Bucket configuration moves through environments | Deployment |
| `observability` | Metrics, logs and alerts for storage | Signal strategy |
| `reliability`, `reliability-incident-response` | SLOs or an active incident | Reliability method |

Load only the skill that owns the next layer. If a related skill is unavailable, apply this method, state the gap and do not invent its procedure.

## External recommendations

`cloudflare-official` (applies to `cloudflare`, `hono`, `object-storage`; upstream status verified) is an optional external recommendation for Cloudflare platform guidance. It is disabled by default and never bundled or copied. This skill and its references are the first-party fallback; consult it only with explicit opt-in and the repository's external-skill policy. No external recommendation applies to the five capability skills.

## Sources

Opened 2026-12-08 unless stated. Provider documentation is living; re-check against the project's own service version.

- Amazon Web Services, *What is Amazon S3?*, *Amazon S3 data consistency model* and *Amazon S3 Strong Consistency* — strong read-after-write for PUT/DELETE and list, with consistency scope and history. https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html, https://aws.amazon.com/s3/consistency
- Amazon Web Services, *Amazon S3 objects overview* — key, version ID, value, metadata. https://docs.aws.amazon.com/AmazonS3/latest/userguide/UsingObjects.html
- Amazon Web Services, *Amazon S3 multipart upload limits* — 10,000 parts, 5 MiB–5 GiB parts, 48.8 TiB object. https://docs.aws.amazon.com/AmazonS3/latest/userguide/qfacts.html
- Amazon Web Services, *Understanding and managing Amazon S3 storage classes* — class families and minimum durations. https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html
- Cloudflare, *S3 API compatibility* (R2) and *Storage classes* and *Pricing* — S3-compatible surface, Standard/Infrequent Access, zero egress. https://developers.cloudflare.com/r2/api/s3/api/ , https://developers.cloudflare.com/r2/buckets/storage-classes/ , https://developers.cloudflare.com/r2/pricing/
- Google Cloud, *Storage classes* and *Options for controlling data lifecycles* — Standard/Nearline/Coldline/Archive, minimum durations, retention. https://cloud.google.com/storage/docs/storage-classes , https://docs.cloud.google.com/storage/docs/control-data-lifecycles
- Microsoft, *Access tiers for blob data* and *Blob Storage scalability targets* — hot/cool/cold/archive, block limits. https://learn.microsoft.com/azure/storage/blobs/access-tiers-overview , https://learn.microsoft.com/azure/storage/blobs/scalability-targets

## Reference map

| File | Load when |
|---|---|
| [Object model and consistency](references/object-model.md) | Modeling buckets, keys, metadata and versions, or reasoning about consistency and durability. |
| [Family selection](references/family-selection.md) | Deciding which object-storage capability owns a task and in what order. |
| [Failure modes](references/failure-modes.md) | A storage feature behaves unexpectedly or you must distinguish access, versioning, lifecycle and provider causes. |
| [Sources](references/sources.md) | Checking a provider claim, a version, or the check date. |

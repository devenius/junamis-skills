---
name: object-storage-providers
description: "Choose, compare and migrate object-storage providers: Amazon S3, Google Cloud Storage, Azure Blob Storage and S3-compatible services such as Cloudflare R2, MinIO and Backblaze B2. Covers API surface and compatibility traps, authentication and signing differences, consistency, durability, storage classes, egress and pricing shape, and a portable migration plan. Use when standardizing on a provider, moving buckets, or debugging code that works on S3 but fails elsewhere. Excludes upload mechanics, lifecycle policy and CDN delivery."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: object-storage
  category: data-persistence
  kind: capability
---

# Object storage providers

"S3-compatible" is a claim about the wire protocol, not a promise of identical behavior. Code that works against S3 can fail against R2, GCS's XML API or an on-premises gateway because a feature is unimplemented, a default differs, or an error is shaped differently. Treat the provider as a versioned dependency and verify each operation you rely on.

## Purpose and activation

Outcome: a provider decision (or migration plan) grounded in the operations, data, access and cost the project actually needs, with the compatibility gaps named and tested.

Activate when:

- Choosing a provider for a new product or a new bucket.
- Migrating between providers or from on-premises storage.
- Code is shared across providers and one environment fails.
- Egress, retrieval or minimum-duration cost changes the architecture.
- An S3-compatible service is proposed as a drop-in replacement.
- IAM/credential models must be compared.

## When not to use

- **The upload path (signing, multipart, validation).** Use `object-storage-uploads`.
- **Retention, versioning, lifecycle or deletion.** Use `object-storage-lifecycle`.
- **CDN, cache headers, signed downloads or ranges.** Use `object-storage-delivery`.
- **The broad object model or family selection.** Use `object-storage`.
- **Cloud account IAM, networking or billing structure.** Use `cloud` / `cloud-security` / `cloud-cost`, or `aws` / `gcp` / `azure`.
- **Database modeling of file metadata.** Use `database`.
- **Secrets for access keys.** Use `security-secrets`.
- **A specific provider's compute, database or deployment.** Use that provider's skill.

## Project discovery

Read-only, before recommending or migrating.

| Area | Evidence to collect |
|---|---|
| Current providers | Which services, regions, accounts, buckets and prefixes |
| SDKs | Language, package, version, whether one abstraction wraps several providers |
| Operations used | Put/Get/Head/List, multipart, presign, copy, delete, lifecycle, versioning, tagging, ACL, policy, event notifications |
| Data | Object count, total size, size distribution, average object size, hot prefixes |
| Access patterns | Read/write ratio, egress volume, latency needs, retrieval frequency |
| Durability | Replication, backup, residency, RPO/RTO |
| Security | IAM model, encryption, key ownership, audit, compliance |
| Cost | Storage GB-month, requests, egress, retrieval, minimum durations, replication |
| Compatibility commitments | Any SDK, CLI, backup tool or vendor that assumes S3 behavior |
| Migration window | Downtime tolerance, freeze, cutover, rollback |
| Acceptance | Measurable: every used operation passes on the target, checksums match, cost model agreed |

Do not infer an operation's support from another provider's documentation. Check the target's compatibility page.

## Workflow

1. **Inventory the operations, not just the bytes.** A provider migration is an API migration. List every storage call in the codebase and every tool that touches the buckets.
2. **Classify the workload.** Hot serving, uploads, backups, analytics lake, archive. Each has a different latency, request and retrieval profile.
3. **Score the candidates.** Use the comparison below on the requirements that actually matter, with the current documentation and pricing for the region.
4. **Verify compatibility per operation.** For an S3-compatible target, check each operation on its compatibility page and test the edge cases: presigned POST, multipart ETags, checksums, conditional writes, ACLs, versioning, lifecycle actions, event notifications.
5. **Plan the data migration.** Choose a copy tool (provider-native transfer, `rclone`, SDK script), compute checksums, and decide whether metadata, versions and tags migrate or only the current object.
6. **Plan the cutover.** Dual-write or freeze, DNS/endpoint switch, client rollout, cache invalidation, and a rollback window.
7. **Validate.** Sample objects by checksum, run the application's read/write paths, verify signed URLs, lifecycle and permissions on the target.
8. **Reconcile and decommission.** Compare counts and bytes, then revoke old credentials and delete source only after the rollback window.
9. **Report.** Decision, rejected alternatives, gaps, migration steps, evidence and residual risk.

### Provider comparison

| Dimension | Amazon S3 | Google Cloud Storage | Azure Blob Storage | S3-compatible (R2, MinIO, B2) |
|---|---|---|---|---|
| Native API | S3 REST | JSON + XML API | Blob REST (block/append/page) | S3 subset |
| S3 compatibility | Reference | XML API is S3-compatible for some operations | Some S3 interop, not native | Varies by vendor |
| Large upload model | Multipart (10,000 parts) | Resumable session or XML multipart | Staged blocks then commit | Usually multipart |
| Signed access | SigV4 presigned URL/POST | V4 signed URL (XML API) | SAS (user delegation/service/account) | SigV4 presigned (support varies) |
| Access control | IAM + bucket policy + ACL | IAM + bucket policy | Entra ID/RBAC + SAS + stored policy | API tokens/IAM varies |
| Strong consistency | Read-after-write since 2020 | Documented per operation | Documented per operation | Vendor-specific |
| Egress | Charged | Charged | Charged | R2: zero egress; others vary |
| Cold tiers | Glacier family | Nearline/Coldline/Archive + Autoclass | Hot/Cool/Cold/Archive | R2 Standard/IA; vendor-specific |

Read each provider's current page for exact limits, prices and class names. The table is a map, not a contract.

### API compatibility traps

- **Presigned POST.** S3 supports policy-based form uploads with size ranges. R2's presigned URLs support GET/HEAD/PUT/DELETE; POST is not supported. A migration can break browser uploads silently.
- **Presigned PUT size.** No provider enforces a size range on a plain PUT; do not assume the target adds one.
- **Signing algorithm.** SigV4, SigV2 (deprecated), GCS V4, Azure SAS are different schemes. A URL from one provider does not work on another.
- **Expiry.** Maximums differ (S3 seven days; R2 seven days; GCS seven days). Temporary credentials shorten it.
- **ETag.** Multipart ETags are not MD5s everywhere, and some gateways compute them differently. Do not depend on the ETag format.
- **Checksums.** S3 now defaults to CRC-64/NVME when no algorithm is given; other providers may use MD5 or not verify the same headers.
- **Conditional writes.** `If-None-Match`/`If-Match` support is recent and uneven. Test before relying on it for idempotency.
- **ACLs.** R2 and some compatible services do not implement object ACLs or bucket policies the way S3 does. Do not port an ACL-based design unchanged.
- **Versioning and lifecycle.** Feature sets differ. R2's compatibility page is authoritative on what it implements.
- **Event notifications.** S3 events, GCS Pub/Sub, Azure Event Grid and R2 Queues are different integrations.
- **Error shapes.** Status codes may match while error codes or XML bodies differ; clients that parse them break.
- **Region and endpoint.** R2 uses `auto`; path-style vs virtual-hosted addressing differs; a wrong region yields 301/400.

### Choosing a provider

| Requirement | What to ask | Why it changes the choice |
|---|---|---|
| Egress volume | How many GB leave per month? | Zero-egress providers change the economics |
| Retrieval frequency | How often is cold data read? | Retrieval fees can erase storage savings |
| Latency | Is millisecond access required? | Archive tiers add restore time |
| Durability/residency | RPO/RTO and legal location | Replication and region options |
| API surface | Which operations does the app use? | A missing operation is a blocker |
| Lock-in tolerance | How portable must it be? | Native features pull you in |
| Identity | IAM, SSO, audit requirements | Provider auth models differ |
| Consistency | Does the app need read-after-write? | Verify per provider |
| Scale | Object count, request rate, object size | Limits and pricing tiers |
| Support | SLA, escalation, region | Operational risk |

## Correctness, security and operations

**Correctness**

- Confirm the operation exists on the target before designing around it.
- Checksum every migrated object; compare before deleting the source.
- Decide what "same object" means: bytes only, or metadata, content type, tags, versions, retention.
- Test multipart, conditional writes, and presigned flows specifically; they are where compatibility breaks.
- A single SDK abstraction may silently emulate a missing feature with extra requests or weaker guarantees. Read its compatibility notes.

**Security**

- Use short-lived, narrowly scoped credentials; prefer workload identity or delegated tokens over long-lived keys.
- Azure recommends a user delegation SAS over account-key SAS; S3 prefers IAM roles; GCS prefers service-account impersonation.
- Keep buckets private; verify public-access-block settings across providers.
- Encrypt at rest and decide key ownership (provider-managed vs customer-managed KMS).
- Audit who can read and delete; migrating a bucket migrates an access model.

**Operations and cost**

- Egress is often the deciding cost. Compare with the real traffic, not the storage size.
- Cold classes have minimum durations and retrieval fees. A migration into archive can trigger early-deletion charges on the source if you delete too soon.
- Request counts differ by operation and provider; a read-heavy workload may be dominated by GETs.
- Migration itself costs egress from the source and requests on both sides.
- Keep a rollback path for the length of the validation window.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Assumed S3 parity | Presign, ACL, lifecycle or versioning fails on the target | Check the compatibility page; implement an adapter or change the design |
| Silent checksum drift | Corrupt objects after copy | Re-copy with verification; never delete source until matched |
| Partial migration | Counts differ | Reconcile a manifest; copy missing; re-verify |
| Metadata lost | Wrong content type or missing tags | Migrate metadata explicitly; re-derive where possible |
| Egress surprise | Migration or serving bill spikes | Estimate before; use transfer tools; consider zero-egress targets |
| Early-deletion fee | Source cold data deleted too soon | Wait out the minimum duration |
| Credential mismatch | 403 or signature errors | Verify algorithm, region, endpoint and key |
| Region/endpoint wrong | 301/400 or latency | Correct endpoint and region |
| Client still pointed at old bucket | Writes split across providers | Roll out config; monitor; dual-read during cutover |
| Rollback impossible | Source deleted too early | Keep source until validation and rollback window pass |
| ACL/policy not ported | Data more or less exposed | Re-audit access on the target before cutover |
| Event notifications lost | Downstream jobs stop | Re-create and test notifications on the target |

Never delete the source or revoke the old credentials until the target has passed checksum, application and access verification, and the rollback window has closed.

## Verification and completion criteria

- Every operation used by the app is listed as supported, tested or explicitly emulated on the target.
- A sample of objects (including the largest and a multipart one) matches by checksum and metadata.
- Presigned upload and download work; an expired and a cross-tenant URL fail.
- Conditional write and versioning behavior is verified or documented as unavailable.
- Lifecycle and retention rules exist on the target and have been tested on a disposable prefix.
- Access review: the target is private by default, and the intended principals can read/write.
- Cost estimate covers storage, requests, egress, retrieval and migration.
- Source credentials are revoked and source data deleted only after the rollback window.
- Unrun checks are marked unverified.

Complete when the decision or migration has evidence per operation, a checksum-verified data set, an access review, a cost model and a rollback/closeout record.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `object-storage` | The provider choice is part of a broader file feature | Object model |
| `object-storage-uploads` | Upload behavior must be adapted per provider | Write path |
| `object-storage-lifecycle` | Retention features differ | Lifetime |
| `object-storage-delivery` | Signed download or CDN behavior differs | Read path |
| `self-hosted-object-storage` | You are choosing or running an on-premises S3-compatible store | Self-hosting decision, topology and upgrades |
| `cloudflare-storage` | R2 is the target | Provider implementation |
| `aws`, `gcp`, `azure` | The provider is one service in a cloud account | Cloud platform |
| `cloud`, `cloud-cost`, `cloud-security` | Cost or security spans the account | Cloud governance |
| `devops`, `devops-infrastructure`, `terraform` | Buckets are provisioned as code | Infrastructure |
| `security-secrets` | Access keys and rotation | Secrets |
| `database`, `database-migrations` | Metadata must move with the data | Metadata |
| `performance` | Throughput or latency of the migration | Performance |
| `reliability`, `reliability-rollback` | Cutover and rollback | Reliability |

## External recommendations

None for this capability. `cloudflare-official` applies to the family entry point and Cloudflare-specific work, but a provider decision must be justified by requirements, not by an external skill. Consult `catalog/external-skills.yaml` and the repository policy before using any external guidance; it is disabled by default and never bundled.

## Sources

Opened 2026-12-08. Provider APIs and prices are living; verify against the project's accounts and regions.

- Cloudflare, *R2 S3 API compatibility* — implemented and unimplemented S3 operations; region `auto`; checksum types. https://developers.cloudflare.com/r2/api/s3/api/
- Cloudflare, *R2 presigned URLs* — supported methods (GET/HEAD/PUT/DELETE), no POST, 1s–7d expiry. https://developers.cloudflare.com/r2/api/s3/presigned-urls/
- Cloudflare, *R2 pricing* and *Storage classes* — zero egress; Standard and Infrequent Access. https://developers.cloudflare.com/r2/pricing/ , https://developers.cloudflare.com/r2/buckets/storage-classes/
- AWS, *Multipart upload limits* and *Amazon S3 storage classes* — S3 limits and classes. https://docs.aws.amazon.com/AmazonS3/latest/userguide/qfacts.html , https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html
- AWS, *Presigned URLs* and *Conditional writes* — signing scope, expiry, `If-None-Match`/`If-Match`. https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html , https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html
- Google Cloud, *Signed URLs* and *XML API multipart uploads* — V4, XML API only, S3-compatible multipart. https://docs.cloud.google.com/storage/docs/access-control/signed-urls , https://docs.cloud.google.com/storage/docs/multipart-uploads
- Google Cloud, *Storage classes* and *Object Lifecycle Management* — class durations and actions. https://cloud.google.com/storage/docs/storage-classes , https://docs.cloud.google.com/storage/docs/lifecycle
- Microsoft, *Shared access signatures* and *Put Block* — SAS types; staged blocks. https://learn.microsoft.com/azure/storage/common/storage-sas-overview , https://learn.microsoft.com/rest/api/storageservices/put-block
- Microsoft, *Access tiers* and *Immutable storage* — tier model and retention. https://learn.microsoft.com/azure/storage/blobs/access-tiers-overview , https://learn.microsoft.com/azure/storage/blobs/immutable-storage-overview

## Reference map

| File | Load when |
|---|---|
| [Provider landscape](references/providers.md) | Comparing S3, GCS, Azure and S3-compatible services on one requirement. |
| [Compatibility and migration](references/compatibility.md) | Porting code or moving data between providers. |
| [Failure modes](references/failure-modes.md) | A provider-dependent feature works in one environment but not another. |
| [Sources](references/sources.md) | Checking a compatibility claim or the check date. |

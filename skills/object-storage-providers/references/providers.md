# Provider landscape

Load this when comparing providers on one requirement.

## Models

| Provider | Native model | Best-known for |
|---|---|---|
| Amazon S3 | Buckets, objects, versions, multipart, rich policy | The reference API and mature ecosystem |
| Google Cloud Storage | Buckets, objects, generations, JSON/XML APIs | Analytics integration, Autoclass, strong per-op docs |
| Azure Blob Storage | Accounts, containers, block/append/page blobs | Enterprise identity (Entra ID), tiered storage |
| Cloudflare R2 | Buckets, objects, S3 API subset, Workers binding | Zero egress, edge integration |
| MinIO (community) / gateways | S3-compatible on your hardware | Frozen; the community repo was archived 2026-04-25 (AGPL-3.0) |
| Backblaze B2 and others | Object store with an S3-compatible layer | Cost, backup use |

**MinIO status.** The MinIO community server is AGPL-3.0 and its repository was archived on 2026-04-25; the last binary release was 2025-09-07. Community MinIO is therefore frozen and unmaintained, not a current self-hosting default. The commercial successor is AIStor (proprietary, with a free single-node edition). For a new self-hosted deployment, compare active alternatives such as SeaweedFS (Apache-2.0) and Garage (AGPL-3.0) rather than assuming MinIO; the self-hosting decision, topology and upgrade path belong to `self-hosted-object-storage`.

## Requirement-by-requirement questions

**Egress.** How many GB leave per month, and to where? Zero-egress R2 is decisive for media-heavy or public-read workloads; S3/GCS/Azure charge. A CDN does not remove origin egress unless the origin is the zero-egress provider.

**Requests.** Read-heavy workloads are dominated by GET/HEAD counts. Compare per-million request prices and the free tier.

**Retrieval.** Cold classes charge per GB retrieved. Archives that are read often are expensive.

**Minimum durations.** IA/Nearline 30 days, Coldline/Glacier 90, Archive/Deep Archive 180–365. Deleting early still bills.

**Latency.** All hot classes are millisecond; archive tiers add restore time (Azure archive up to 15 hours).

**Consistency.** S3 is strongly consistent for reads after writes. Verify others per operation.

**Durability and replication.** Class and region determine redundancy. Cross-region costs extra.

**Identity.** S3 IAM, GCS IAM, Azure Entra ID + SAS. Match the organization's identity model.

**Encryption.** Provider-managed, customer-managed KMS, or client-side. Decide key ownership.

**API surface.** The operation list is the real compatibility test.

**Residency.** Region and replication must satisfy legal requirements.

## Cost shape

```
storage:   bytes_month * class_rate
requests:  (puts + gets + lists) / 1e6 * rate
egress:    gb_out * egress_rate
retrieval: gb_read * retrieval_rate
minimums:  early-delete remainder
migration: source egress + target writes
```

Do not compare providers on storage rate alone. Fill the rates from each provider's current pricing page for the region.

## Selection guidance

- Media delivery at scale: egress usually decides.
- Analytics lake: compute integration and consistency usually decide.
- Enterprise documents: identity, retention and compliance usually decide.
- Portable software: the smallest common API subset usually decides.
- Backup/archive: minimum durations and restore time usually decide.

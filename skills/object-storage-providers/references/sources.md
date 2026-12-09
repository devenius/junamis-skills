# Sources

Opened 2026-12-08; MinIO lifecycle checked 2026-12-09. Provider APIs, limits and prices are living documentation; verify
against the project's accounts and regions.

| Source | What it supports | URL |
|---|---|---|
| Cloudflare, *R2 S3 API compatibility* | Implemented/unimplemented S3 operations; region `auto`; checksum types; conditional writes | https://developers.cloudflare.com/r2/api/s3/api/ |
| Cloudflare, *R2 presigned URLs* | Supported methods; no POST; 1s–7d expiry | https://developers.cloudflare.com/r2/api/s3/presigned-urls/ |
| Cloudflare, *R2 pricing* | Zero egress; storage and operation meters | https://developers.cloudflare.com/r2/pricing/ |
| Cloudflare, *R2 storage classes* | Standard and Infrequent Access; 30-day minimum | https://developers.cloudflare.com/r2/buckets/storage-classes/ |
| AWS, *Multipart upload limits* | 10,000 parts; 5 MiB–5 GiB; 48.8 TiB | https://docs.aws.amazon.com/AmazonS3/latest/userguide/qfacts.html |
| AWS, *S3 storage classes* | Class families and minimum durations | https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html |
| AWS, *Presigned URLs* | Signing scope, expiry, checksum headers | https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html |
| AWS, *Conditional writes* | `If-None-Match`/`If-Match`, 412/409 | https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html |
| Google Cloud, *Signed URLs* | V4 signing; XML API only | https://docs.cloud.google.com/storage/docs/access-control/signed-urls |
| Google Cloud, *XML API multipart uploads* | S3-compatible multipart; limitations | https://docs.cloud.google.com/storage/docs/multipart-uploads |
| Google Cloud, *Storage classes* | Class names and minimum durations | https://cloud.google.com/storage/docs/storage-classes |
| Google Cloud, *Object Lifecycle Management* | Lifecycle actions | https://docs.cloud.google.com/storage/docs/lifecycle |
| Microsoft, *Shared access signatures* | SAS types; user delegation recommendation | https://learn.microsoft.com/azure/storage/common/storage-sas-overview |
| Microsoft, *Put Block* | Staged blocks; block blob limits | https://learn.microsoft.com/rest/api/storageservices/put-block |
| Microsoft, *Access tiers* | Hot/cool/cold/archive; rehydration | https://learn.microsoft.com/azure/storage/blobs/access-tiers-overview |
| Microsoft, *Immutable storage* | Legal hold and time-based retention | https://learn.microsoft.com/azure/storage/blobs/immutable-storage-overview |
| MinIO, *Software lifecycle* and repository | Community repo archived 2026-04-25; last binary 2025-09-07; AIStor is the commercial successor; AGPL-3.0 | https://github.com/minio/minio ; https://docs.min.io/aistor/operations/software-lifecycle/ |

## Version caveats

- R2's compatibility page is updated frequently; a feature marked implemented or
  experimental can change. Re-check before a migration.
- S3 object maximum is documented as 48.8 TiB on the current multipart page; older
  material says 5 TB.
- Azure Blob limits depend on the `x-ms-version`; older service versions have much
  smaller single-write and block caps.
- Prices and free tiers change; never quote one as current without the pricing page.
- No single SDK version is pinned here; the installed package decides which
  operations and parameters exist.
- MinIO's community edition is frozen: the repository was archived on 2026-04-25
  and the commercial line is now AIStor. Do not present community MinIO as a
  maintained self-hosting default; confirm the current status before deploying.

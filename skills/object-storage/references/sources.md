# Sources

Opened 2026-12-08 unless a page states otherwise. Object-storage APIs and prices are
living documentation; re-check against the project's service version and region.

| Source | What it supports | URL |
|---|---|---|
| AWS, *What is Amazon S3?* (consistency section) | Strong read-after-write for PUT/DELETE; strong list; atomic single-key updates | https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html |
| AWS, *Amazon S3 Strong Consistency* | Consistency scope and history | https://aws.amazon.com/s3/consistency |
| AWS, *Amazon S3 objects overview* | Key, version ID, value, metadata, subresources | https://docs.aws.amazon.com/AmazonS3/latest/userguide/UsingObjects.html |
| AWS, *Multipart upload limits* | 10,000 parts; 5 MiB–5 GiB parts; 48.8 TiB object | https://docs.aws.amazon.com/AmazonS3/latest/userguide/qfacts.html |
| AWS, *Storage classes* | Standard, Intelligent-Tiering, IA, Glacier families; minimum durations | https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html |
| Cloudflare, *R2 S3 API compatibility* | Which S3 operations R2 implements; region `auto` | https://developers.cloudflare.com/r2/api/s3/api/ |
| Cloudflare, *R2 storage classes* | Standard and Infrequent Access; 30-day minimum on IA | https://developers.cloudflare.com/r2/buckets/storage-classes/ |
| Cloudflare, *R2 pricing* | Zero egress; storage and operation meters | https://developers.cloudflare.com/r2/pricing/ |
| Google Cloud, *Storage classes* | Standard/Nearline/Coldline/Archive; 30/90/365-day minimums | https://cloud.google.com/storage/docs/storage-classes |
| Google Cloud, *Options for controlling data lifecycles* | Lifecycle, Autoclass, soft delete, bucket lock, object hold | https://docs.cloud.google.com/storage/docs/control-data-lifecycles |
| Microsoft, *Access tiers for blob data* | Hot/cool/cold/archive; rehydration latency; early deletion | https://learn.microsoft.com/azure/storage/blobs/access-tiers-overview |
| Microsoft, *Blob Storage scalability targets* | Block and blob size limits | https://learn.microsoft.com/azure/storage/blobs/scalability-targets |

## Version caveats

- No SDK version was pinned for these skills. The provider HTTP APIs are
  versionless or versioned per request (for example Azure `x-ms-version`); the
  installed SDK and service version decide behavior.
- S3's maximum object size is documented as 48.8 TiB (about 53.7 TB) on the current
  multipart limits page; older guides still say 5 TB. Read the current page.
- R2 implements a subset of S3. Check the compatibility page per operation rather
  than assuming parity.
- Prices and storage-class names change. This skill never quotes a price as current;
  read the provider pricing page for the region.

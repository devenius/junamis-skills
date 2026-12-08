# Sources

Opened 2026-12-08. Retention and lifecycle semantics are living documentation;
verify against the project's service and region.

| Source | What it supports | URL |
|---|---|---|
| AWS, *Managing the lifecycle of objects* | Lifecycle actions and scope | https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lifecycle-mgmt.html |
| AWS, *Lifecycle configuration elements* | Transition, expiration, noncurrent, abort, size filter | https://docs.aws.amazon.com/AmazonS3/latest/userguide/intro-lifecycle-rules.html |
| AWS, *Transitioning objects* | Supported transition paths; 128 KB default; minimum durations | https://docs.aws.amazon.com/AmazonS3/latest/userguide/lifecycle-transition-general-considerations.html |
| AWS, *Expiring objects* | Delete markers; current vs noncurrent | https://docs.aws.amazon.com/AmazonS3/latest/userguide/lifecycle-expire-general-considerations.html |
| AWS, *Deleting object versions* | Permanent deletion by version id | https://docs.aws.amazon.com/AmazonS3/latest/userguide/DeletingObjectVersions.html |
| AWS, *How S3 Versioning works* | Enabled/suspended; markers; per-version billing | https://docs.aws.amazon.com/AmazonS3/latest/userguide/versioning-workflows.html |
| AWS, *PutBucketVersioning* | MFA delete; propagation note | https://docs.aws.amazon.com/AmazonS3/latest/API/API_PutBucketVersioning.html |
| AWS, *Object Lock* | Governance/compliance; legal hold; WORM | https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html |
| AWS, *Object Lock considerations* | Lifecycle interaction; bypass permission | https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock-managing.html |
| AWS, *Abort incomplete multipart uploads* | Lifecycle abort action | https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpu-abort-incomplete-mpu-lifecycle-config.html |
| AWS, *Storage classes* | Minimum storage durations | https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html |
| Google Cloud, *Object Lifecycle Management* | Delete, SetStorageClass, AbortIncompleteMultipartUpload | https://docs.cloud.google.com/storage/docs/lifecycle |
| Google Cloud, *Lifecycle configuration examples* | Early deletion and version interactions | https://docs.cloud.google.com/storage/docs/lifecycle-configurations |
| Google Cloud, *Bucket Lock* | Retention policy; irreversible lock; soft delete | https://docs.cloud.google.com/storage/docs/bucket-lock |
| Google Cloud, *Storage classes* | Nearline 30, Coldline 90, Archive 365 | https://cloud.google.com/storage/docs/storage-classes |
| Microsoft, *Immutable storage for blob data* | Legal hold; time-based retention | https://learn.microsoft.com/azure/storage/blobs/immutable-storage-overview |
| Microsoft, *Access tiers for blob data* | Archive rehydration; early deletion | https://learn.microsoft.com/azure/storage/blobs/access-tiers-overview |
| Microsoft, *Lifecycle management* | Tier and delete actions; previous versions | https://learn.microsoft.com/azure/storage/blobs/lifecycle-management-overview |
| Microsoft, *Lifecycle policy structure* | Action precedence; archive restrictions | https://learn.microsoft.com/azure/storage/blobs/lifecycle-management-policy-structure |

## Version caveats

- Minimum storage durations and transition support change by class and provider.
  The S3 table above was read on 2026-12-08; older guides may differ.
- GCS and Azure retention locks are irreversible once locked. Confirm exact periods.
- Object lock requires versioning on S3.
- Azure archive tier is not available on every redundancy configuration.

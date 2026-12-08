# Compatibility and migration

Load this when porting code or moving data between providers.

## Step 1: Operation inventory

Grep the codebase and tooling for storage calls and map every one to an operation:

```
PutObject GetObject HeadObject DeleteObject ListObjects ListObjectsV2
CreateMultipartUpload UploadPart CompleteMultipartUpload AbortMultipartUpload
ListParts ListMultipartUploads CopyObject
PresignPut PresignGet PresignPost
PutBucketPolicy GetBucketPolicy PutBucketCors
PutBucketVersioning PutBucketLifecycleConfiguration PutObjectLockConfiguration
PutObjectTagging PutBucketNotificationConfiguration
```

For each, record: used in which service, by which SDK, with which parameters.

## Step 2: Per-operation support check

For an S3-compatible target, open its compatibility page and mark each operation
implemented, experimental or missing. Do not assume that a shared SDK method works
because the endpoint accepts the request.

Pay special attention to:

- Presigned POST vs PUT.
- Multipart (and whether ETags match).
- Checksums and which algorithm.
- Conditional writes.
- ACLs, bucket policies and public-access settings.
- Versioning, object lock, lifecycle actions.
- Event notifications.
- List pagination and delimiter behavior.

## Step 3: Data migration

1. Snapshot the manifest: key, size, content type, checksum, metadata, tags, version.
2. Copy with a tool that verifies: provider transfer service, `rclone check`,
   SDK script with SHA-256.
3. Decide whether versions, delete markers and retention migrate or only current
   objects.
4. Reconcile counts and bytes; list missing and mismatched.
5. Re-copy failures; do not delete the source.

## Step 4: Cutover

```
source (live)
   |-- dual-write / freeze
   v
target (verified)
   |-- app config switch
   v
monitor + rollback window
   |-- revoke source credentials, delete source
```

- Freeze writes or dual-write during the switch.
- Roll out endpoint/credential configuration to every client, including background
  jobs, mobile apps and third-party tools.
- Invalidate caches and CDN entries pointing at old objects.
- Keep the source readable and the old credentials valid until validation passes.

## Step 5: Validation

- Checksum a random sample plus the largest object and a multipart object.
- Exercise upload, download, list, delete, signed URL, lifecycle and permissions.
- Confirm the target is private by default.
- Compare the cost model with the first bill.

## Step 6: Decommission

Only after the rollback window: revoke keys, delete source data, remove old DNS,
and update documentation.

## Portability design

If you must stay portable:

- Use the smallest common subset (PUT/GET/HEAD/LIST/multipart).
- Put a thin adapter over provider differences; do not leak SDK types into the domain.
- Avoid provider-specific features in the critical path, or isolate them.
- Store checksums yourself rather than relying on ETags.
- Keep keys provider-neutral and opaque.
- Test against at least two backends, including one S3-compatible emulator.

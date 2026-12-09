# S3 compatibility

"S3-compatible" means the wire protocol works for the implemented subset. It does not mean identical headers, error bodies, defaults or feature set.

## What differs in practice

- **Access control.** Garage implements no S3 ACL or bucket policy; it has its own per-key, per-bucket permissions. SeaweedFS implements bucket policies and IAM/STS. MinIO used policy-based access rather than per-object ACLs. Porting an ACL-based design unchanged will fail or silently over-expose.
- **Versioning and object lock.** Garage has no bucket versioning and no object lock; its lifecycle support is partial (expiration and aborted multipart uploads). SeaweedFS documents versioning and object lock. Verify for your version.
- **Server-side encryption.** Garage does not implement SSE beyond SSE-C-style customer keys; it argues for disk or client-side encryption. SeaweedFS supports SSE-S3, SSE-KMS and SSE-C with several key providers. Check the exact scheme.
- **Tagging, notifications, replication endpoints.** Often missing or partial. Confirm each one.
- **Presigned URLs and POST.** Usually present, but presigned POST, expiry limits and query-parameter handling can differ.
- **Multipart ETags and checksums.** Do not assume an ETag is an MD5. Compare checksums after migration.
- **Conditional writes.** `If-None-Match` / `If-Match` support is recent and uneven.
- **Error shapes.** Status codes may match while the XML error code differs; clients that parse the body break.
- **Addressing and region.** Path-style versus virtual-hosted, and region names, differ.

## Verification checklist

For each operation the application or its tools use:

1. Find it on the project's compatibility page.
2. Exercise it against a disposable bucket on the target version.
3. Record pass, fail or emulated-with-different-behavior.
4. If it fails, decide: change the client, change the design, or change the project.

Prioritize: presigned upload/download, multipart, list with prefixes/delimiters, copy, delete, versioning, lifecycle, object lock, tagging, SSE, and the error path for a missing object and a denied request.

## Client notes

- A high-level SDK may emulate a missing feature with extra requests or weaker guarantees. Read its compatibility notes.
- Backup tools (restic, rclone) and analytics engines exercise specific operations; test the actual tool, not only the SDK.
- Pin the client version and record it with the test results.

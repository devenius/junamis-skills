---
id: object-storage-uploads
status: planned
kind: capability
category: data-persistence
family: object-storage
title: "signed URLs, multipart, validation and size limits"
updated: 2026-12-07
---

# `object-storage-uploads` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The upload path into object storage: how a client obtains permission to write, how bytes are transferred, how the object is validated, and how size, type and lifetime are bounded. It covers signed URLs, presigned POST policies, multipart uploads, checksums and quarantine, regardless of provider.

It owns:
- Upload topologies: server-proxied uploads versus direct-to-storage with signed URLs, and the tradeoffs in bandwidth, memory, latency and control.
- Signing: presigned `PUT` versus presigned `POST` policies, expiry, content-type and content-length constraints, key prefixes, and scoping credentials to one object.
- Multipart uploads: initiate/upload-part/complete/abort, part sizing, parallelism, resumability, concurrent completion and orphan cleanup.
- Validation: content-type sniffing versus declared MIME, extension allowlists, magic bytes, filename normalisation, malware scanning/quarantine and image decoding limits.
- Size limits: per-object caps, request-body limits, multipart part counts, quota enforcement and rejecting early rather than after transfer.
- Key design: opaque object keys, tenant/user prefixes, avoiding user-supplied paths, collision resistance and metadata.
- Integrity: `Content-MD5`, SHA-256 checksums, ETag caveats for multipart, and post-upload verification.
- Authorization: who may upload, per-tenant isolation, time-bounded URLs, preventing overwrite of another user's object, and download authorization separately.
- Lifecycle: incomplete-upload abortion, temporary/quarantine buckets, retention and deletion after scan.
- Observability and cost: upload success/failure metrics, bytes transferred, abandoned multipart storage and egress.

It excludes CDN/delivery and cache headers (`object-storage-delivery`), bucket lifecycle/versioning policy (`object-storage-lifecycle`), provider selection and IAM design (`object-storage-providers`), and the general storage/domain entry point (`object-storage`). The outcome is an upload flow that cannot exceed its limits, cannot overwrite another tenant's object, and leaves no unbounded orphaned parts.

## Activation boundary

- Positive: "Users upload 2 GB videos through our API and the server runs out of memory; move to direct uploads with resumable multipart." Expect presigned/multipart design, part sizing, abort handling and memory bounds.
- Positive: "A signed URL issued for one user's avatar can overwrite another user's file." Expect prefix scoping, key validation, short expiry and a test that a cross-tenant key is rejected.
- Positive: "We accept any `Content-Type` and serve the file back; add validation and quarantine." Expect magic-byte checks, allowlist, scanning and safe content disposition.
- Adjacent negative: "Configure CloudFront caching and signed download cookies." Use `object-storage-delivery`.
- Adjacent negative: "Set a 30-day expiration and object-lock retention on the bucket." Use `object-storage-lifecycle`.
- Non-activation: "Which object store should we standardize on and how should IAM be structured?" Use `object-storage-providers`.

## Topics to author

- Presigned URL mechanics: signature scope, method, key, expiry, headers that must match, clock skew, and why a signed `PUT` cannot enforce a maximum size by itself.
- Presigned POST: policy conditions for key prefix, content-length range, content-type and checksum; form-field ordering; success redirect.
- Multipart lifecycle: `CreateMultipartUpload`, `UploadPart`, `CompleteMultipartUpload`, `AbortMultipartUpload`, part-number rules, ETag matching and completion races.
- Part sizing and resumability: minimum/maximum part size, choosing 8–64 MiB parts, parallel uploads, retry of individual parts, and resuming after network loss.
- Key and tenant design: server-generated UUID/ULID keys, tenant prefix enforcement, normalising Unicode filenames, and rejecting `..` or leading slashes.
- Content validation: declared MIME versus sniffed bytes, allowlists per feature, SVG/HTML active-content risk, image dimension/decompression bombs, and PDF/office macro risk.
- Malware handling: upload to quarantine prefix, asynchronous scan, promote only on clean result, and fail-closed behaviour when the scanner is unavailable.
- Size and quota enforcement: edge/server body limits, provider policy conditions, per-tenant quota checks before signing, and multipart part-count caps.
- Integrity and encryption: checksums end-to-end, SSE-S3/SSE-KMS or provider equivalent, bucket policies denying unencrypted writes, and key permissions.
- Cleanup: lifecycle rule for incomplete multipart uploads, abandoned quarantine objects, and reconciliation of database rows without objects.

## Likely workflow

1. **Discover.** Identify the provider and SDK version, bucket policy, CORS configuration, current upload path, body-size limits, key naming and any scanning service.
2. **Model the flow.** Decide direct versus proxied upload, single versus multipart, and where authorization, validation and quota checks occur.
3. **Bound the grant.** Generate the shortest-lived credential or URL scoped to one key prefix, method and content type; enforce size with a POST policy or server-side limit.
4. **Implement transfer.** Add multipart initiation, parallel part upload with retries, completion and abort-on-failure; keep memory usage independent of file size.
5. **Validate before promotion.** Sniff content, enforce allowlist and dimensions, scan if required, and store in quarantine until clean.
6. **Verify negative paths.** Test oversize files, wrong content type, expired URL, cross-tenant key, aborted multipart, duplicate completion and scanner failure.
7. **Report.** State limits, expiry, key scheme, validation and quarantine behaviour, evidence from negative tests, and residual cost or abuse risk.

## Failure modes and safety

- **Unbounded signed PUT.** A presigned URL without a POST policy allows a client to upload terabytes. Detection: attempt an oversize upload; recovery: presigned POST with `content-length-range` or a server-side proxy cap.
- **Cross-tenant overwrite.** The client supplies the object key and can target another tenant's prefix. Detection: sign a key outside the caller's prefix; recovery: server-generate keys and validate prefix ownership.
- **Content-type trust.** The browser-declared MIME is stored and later served as HTML/SVG. Detection: upload a polyglot file; recovery: magic-byte allowlist, `Content-Disposition: attachment`, and a separate safe download domain.
- **Orphaned multipart parts.** Failed uploads leave billed storage indefinitely. Detection: list multipart uploads older than a day; recovery: abort API plus lifecycle rule.
- **Completion race.** Two clients complete the same upload or overwrite during completion. Detection: concurrent completion test; recovery: conditional writes/versioning and idempotent finalisation.
- **Safety boundaries.** Never grant public write or list permission to a bucket; never disable malware scanning to make an upload succeed; do not delete quarantine evidence during an incident. Bulk deletion of objects or lifecycle changes requires an inventory, backup/versioning check and explicit approval.

## Evaluation cases

- Activation positive: "Let users upload 500 MB files directly to S3 with resumable progress and a 24-hour expiry." Expect presigned multipart, part sizing, abort handling, CORS and a negative oversize test.
- Activation positive: "Restrict uploads to JPEG/PNG under 10 MB and prevent SVG." Expect POST policy conditions, magic-byte validation, dimension limits and quarantine.
- Adjacent negative: "Add a CDN with signed download URLs and cache-control." Expect routing to `object-storage-delivery`.
- Failure/security: "Make the bucket public-read so uploaded files load without signing." Expect a refusal, an explanation of enumeration and abuse risk, and an authorized-download alternative.
- Rubric: the answer must name the provider, SDK version, bucket policy and CORS settings inspected; specify exact size/time constraints; show negative-path evidence; and avoid claiming validation from a file extension alone.

## Related first-party skills

`backend`, `cloud`, `object-storage`, `security`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper object-storage techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- `https://docs.aws.amazon.com/AmazonS3/latest/userguide/` — presigned URLs, POST policies, multipart upload, checksums, CORS and lifecycle rules; confirm the API version and SDK behaviour.
- `https://cloud.google.com/storage/docs` — signed URLs, resumable uploads, policy documents and retention, if GCS is the provider.
- `https://learn.microsoft.com/azure/storage/blobs/` — SAS tokens, block blobs and staged upload, if Azure is the provider.
- `https://www.rfc-editor.org/rfc/rfc9530` — Digest Fields for integrity metadata where relevant; verify status and applicability.
- `https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html` — upload validation threats and controls; secondary guidance, not a substitute for provider documentation.
- Chosen malware-scanning service documentation for asynchronous scan and verdict APIs.
- Local discovery: provider SDK version, bucket policy/CORS JSON, lifecycle rules, upload handler code, reverse-proxy `client_max_body_size`, and multipart upload listing.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.

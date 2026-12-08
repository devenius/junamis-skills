# Sources

Opened 2026-12-08. Upload APIs and limits are living documentation; verify against
the installed SDK and the provider's service version.

| Source | What it supports | URL |
|---|---|---|
| AWS, *Download and upload objects with presigned URLs* | PUT vs POST, expiry, checksum algorithms | https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html |
| AWS, *SigV4 query-string authentication* | `X-Amz-Expires`, signed headers, seven-day maximum | https://docs.aws.amazon.com/AmazonS3/latest/developerguide/sigv4-query-string-auth.html |
| AWS, *Multipart upload limits* | 10,000 parts; 5 MiB–5 GiB; 48.8 TiB | https://docs.aws.amazon.com/AmazonS3/latest/userguide/qfacts.html |
| AWS, *Multipart upload overview* | Initiate/upload/complete/abort workflow | https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html |
| AWS, *Uploading objects* | Single PUT 5 GB ceiling; multipart recommendation | https://docs.aws.amazon.com/AmazonS3/latest/userguide/upload-objects.html |
| AWS, *Checking object integrity for uploads* | Checksum algorithms; CRC-64/NVME default | https://docs.aws.amazon.com/AmazonS3/latest/userguide/checking-object-integrity-upload.html |
| AWS, *Conditional writes* | `If-None-Match` / `If-Match`; 412 and 409 | https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html |
| AWS, *CompleteMultipartUpload* | Part list, conditional headers, 409 conflict handling | https://docs.aws.amazon.com/AmazonS3/latest/API/API_CompleteMultipartUpload.html |
| Cloudflare, *R2 presigned URLs* | Supported methods; no POST; 1s–7d expiry | https://developers.cloudflare.com/r2/api/s3/presigned-urls/ |
| Cloudflare, *R2 upload objects* | Multipart part limits; incomplete-upload lifecycle | https://developers.cloudflare.com/r2/objects/upload-objects |
| Google Cloud, *Resumable uploads* | Session URI as token; one-week expiry | https://docs.cloud.google.com/storage/docs/resumable-uploads |
| Google Cloud, *XML API multipart uploads* | S3-compatible multipart; no preconditions; no MD5 | https://docs.cloud.google.com/storage/docs/multipart-uploads |
| Google Cloud, *Signed URLs* | V4 signing; XML API only; seven-day maximum | https://docs.cloud.google.com/storage/docs/access-control/signed-urls |
| Microsoft, *Put Block* / *Put Block List* | Staged blocks; 50,000 committed; 4,000 MiB block | https://learn.microsoft.com/rest/api/storageservices/put-block |
| Microsoft, *Shared access signatures overview* | SAS types; user delegation recommended | https://learn.microsoft.com/azure/storage/common/storage-sas-overview |
| OWASP, *File Upload Cheat Sheet* | Validation, filename, storage, size controls | https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html |

## Version caveats

- The SDK major and service version decide whether a feature exists. Check the
  manifest before recommending a command or parameter.
- S3's single-PUT maximum (5 GB) and multipart object maximum (48.8 TiB) are S3
  limits; S3-compatible services may be smaller or may not implement POST policies.
- Presigned URL lifetime is capped by both the provider and the signing credentials.
- Azure block/blob limits depend on the `x-ms-version`; older versions have far
  smaller caps.

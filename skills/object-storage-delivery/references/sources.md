# Sources

Opened 2026-12-08. CDN and provider behavior is living documentation; verify against
the project's distribution and service version.

| Source | What it supports | URL |
|---|---|---|
| AWS, *Serve private content with signed URLs and cookies* (CloudFront) | Private-content access model | https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/PrivateContent.html |
| AWS, *Decide to use signed URLs or signed cookies* | When each applies; precedence; reserved parameters | https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-choosing-signed-urls-cookies.html |
| AWS, *Use signed URLs* | Canned vs custom policy; expiry; IP restriction | https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-signed-urls.html |
| AWS, *Use signed cookies* | Policy model; cache interaction with cookies | https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-signed-cookies.html |
| AWS, *Range GETs* | Range caching; 50 GB cacheable object limit | https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/RangeGETs.html |
| AWS, *Presigned URLs* (S3) | Expiry, scope, checksum headers | https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html |
| IETF, RFC 9110 | Range, Content-Range, 206, 416, conditionals | https://www.rfc-editor.org/rfc/rfc9110.html |
| IETF, RFC 6266 | Content-Disposition, `filename`, `filename*` | https://www.rfc-editor.org/rfc/rfc6266 |
| MDN, *Range requests* / *Range* / *Content-Range* / *Content-Disposition* | Practical semantics and examples | https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Range_requests |
| Cloudflare, *R2 presigned URLs* | Supported methods; 1s–7d expiry | https://developers.cloudflare.com/r2/api/s3/presigned-urls/ |
| Cloudflare, *R2 pricing* | Zero egress | https://developers.cloudflare.com/r2/pricing/ |
| Google Cloud, *Signed URLs* | V4 signing; XML API; expiry | https://docs.cloud.google.com/storage/docs/access-control/signed-urls |
| Microsoft, *Shared access signatures* | SAS types; revocation | https://learn.microsoft.com/azure/storage/common/storage-sas-overview |

## Version caveats

- CloudFront's cacheable object size (50 GB with caching) and range behavior were
  read from the current page; check the distribution configuration.
- CloudFront signed URL/cookie reserved query parameters mean an existing URL with
  `Expires`, `Policy`, `Signature`, `Key-Pair-Id` or `Hash-Algorithm` cannot use
  signed cookies.
- Presigned URL maximum lifetime varies by provider and by the credentials used.
- Zero egress applies to Cloudflare R2, not to every provider.

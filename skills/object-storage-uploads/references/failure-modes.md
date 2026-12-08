# Failure modes

Load this when an upload is oversized, duplicated, orphaned, rejected or promoted
wrongly.

## Triage order

1. Which layer rejected or accepted it: client, CORS, API, signer, storage policy,
   validation, scanner?
2. What is the exact HTTP status and provider error code?
3. Does the object exist in quarantine, in served, in a noncurrent version, or only
   as multipart parts?
4. Does the database row agree with storage?
5. Only then read application logs; never log the signed URL or credentials.

## Catalogue

| Failure | Symptom | Cause | Recovery |
|---|---|---|---|
| CORS block | Browser upload fails but object exists | Missing origin/method/header rule | Add a minimal CORS rule; note the upload may have landed |
| Signature mismatch | 403 after changing a field | Header not signed or altered | Sign the exact headers; send them unchanged |
| Policy condition failed | 400 AccessDenied with policy text | Content-Type or key does not match | Align client and policy; do not widen blindly |
| EntityTooLarge | 400 at POST | Body over `content-length-range` | Expected; show a clear client error |
| Oversize via PUT | Object stored at gigabytes | No size range on a PUT grant | Switch to POST policy or post-check and delete |
| Missing part | Complete fails with InvalidPart | Part list incomplete or ETag wrong | Re-list parts; upload missing; complete with exact ETags |
| EntityTooSmall | Complete fails | A non-last part under 5 MiB | Raise part size |
| NoSuchUpload | Resume fails | Upload aborted, completed or expired | Restart the upload |
| Duplicate completion | Two rows or two objects | Non-idempotent handler | Unique key; conditional write; reconcile |
| Lost object, live row | Download 404 | Aborted or deleted after row insert | Reconcile; mark row failed; re-upload |
| Live object, no row | Orphan bytes | Crash between storage and DB | Inventory job; adopt or delete |
| Scanner down | Files stuck | Fail-closed queue | Retry; do not auto-promote |
| Scanner false negative | Bad file served | Signature/heuristics only | Defense in depth: type, decode, origin, attachment |
| Polyglot served inline | XSS from an "image" | Trusted content type | Re-encode; attachment; separate origin; nosniff |
| Expired URL | 403 mid-transfer | Long upload, short expiry | Re-sign per part or extend within provider limits |
| Checksum mismatch | Corruption | Network or client bug | Retry the part; never promote |

## Destructive actions

Bulk-deleting quarantine or uploaded objects, or changing a lifecycle rule that
expires them, requires an inventory, a version/backup check and explicit approval.
Report the count and prefixes first; execute only after confirmation.

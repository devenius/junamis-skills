# Failure modes

Load this when a storage feature behaves unexpectedly or you must separate access,
versioning, lifecycle, provider and application causes.

## Triage order

1. Confirm the identity and bucket actually used. Wrong account, region or bucket
   explains a large share of "the object disappeared".
2. Distinguish 403 (permission), 404 (missing or delete marker), 412 (precondition),
   409 (conflict), 429/503 (throttle) and 5xx (provider).
3. Check whether the object exists in a noncurrent version or behind a delete marker.
4. Check lifecycle rules and object lock before assuming data loss.
5. Only then read application logs.

## Common failures

| Failure | Symptom | Likely cause | Recovery |
|---|---|---|---|
| Wrong bucket or region | 301/400 or unexpected 404 | Endpoint or bucket misconfigured | Fix endpoint; verify with head-bucket |
| Access denied | 403 on get or put | Policy, ACL, KMS key, expiry | Read the policy and key policy; test with the real principal |
| Presigned expiry | URL worked then 403 | Expired, or credentials expired earlier | Shorten lifetime; regenerate; never log the URL |
| Cross-tenant overwrite | One user's file replaced | Client-supplied key | Server-generate keys; enforce prefix; add a test |
| Oversize upload | Storage or bill grows unexpectedly | Presigned PUT without a size policy | POST policy with range or server cap |
| Incomplete multipart | Bill with no visible objects | Failed uploads never aborted | Abort API plus lifecycle abort rule |
| Version buildup | Storage grows despite deletes | Delete markers and noncurrent versions | Noncurrent expiration with retained count |
| Lifecycle never fires | Rule appears enabled but nothing changes | Version, size, lock or minimum-duration filter | Inspect rule scope; test on a disposable object |
| Object lock surprise | Cannot delete or shorten retention | Compliance mode | Wait for expiry; governance needs bypass permission |
| Early-deletion charge | Bill after deleting cold objects | Minimum storage duration | Account for it before transitions |
| Egress spike | Bill dominated by downloads | Hot linking, scrapers, no CDN | Restrict access, add CDN, review egress terms |
| Cache stale | Old object served after overwrite | CDN TTL or key design | Invalidate; use versioned keys |

## Reporting a blocked task

State the bucket and prefix (not credentials), the command or API, the exact error
code, what you inspected, what you could not inspect and why. Never present an unrun
command as passed and never delete evidence during an incident.

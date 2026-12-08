# Upload design

Load this when choosing a topology, scoping a signed grant, sizing multipart parts
or designing keys.

## Topology decision

| Question | If yes | If no |
|---|---|---|
| Must bytes be inspected before they are stored? | Proxy or quarantine-after-land | Direct upload |
| Is the file larger than the API's body limit? | Direct upload | Either |
| Is the API memory-constrained or serverless? | Direct upload | Either |
| Is the client a browser you do not control? | Direct upload with a POST policy | Either |
| Do you need synchronous transformation? | Proxy or a post-upload worker | Direct |

A proxy that buffers the whole file is a denial-of-service vector. If you proxy,
stream and cap the body at the reverse proxy and framework layers.

## Grant scoping checklist

- Key generated on the server, never from the request body.
- Tenant prefix enforced by code and, where supported, by a policy condition.
- One method, one key or a tightly bounded prefix.
- Short expiry, and remember the URL also dies with the signing credentials.
- Content type pinned where the provider supports it.
- Size range pinned with a POST policy where the provider supports it; otherwise
  check after upload and delete on violation.
- No permission to list, delete or write outside the prefix.
- Signed URLs treated as secrets: no logs, no analytics, no referrer leakage.

## Multipart sizing

Given a maximum object size `S` and a part ceiling `N` (10,000 on S3):

```
min_part = max(5 MiB, ceil(S / N))
```

Round up to a whole MiB, then verify `ceil(S / part) <= N`. Example: a 500 GiB
ceiling needs at least 64 MiB parts (500 GiB / 10,000 ≈ 51.2 MiB, rounded to 64).
A fixed 8 MiB part caps the object at about 78 GiB.

Trade-off: smaller parts mean less retransmission per failure but more requests and
more bookkeeping; larger parts mean fewer requests but slower retries. Tune with
representative sizes, not a 20 MiB test.

## Transfer state machine

```
initiated -> uploading(parts) -> completing -> completed
                    |                 |
                    v                 v
                 aborted <---------- failed
```

Persist the upload id, key, owner, expected size/type, part ETags and status. Resume
by listing parts and sending only the missing numbers. Abort on terminal failure and
let a lifecycle rule catch the rest.

## Idempotency

- One server-generated upload id per logical file; the client retries with it.
- Completion is a conditional or idempotent operation: if the object and row already
  exist in a terminal state, return the same result.
- A unique constraint on the upload id prevents two completion requests from
  creating two rows.
- Conditional writes (`If-None-Match: *`) can prevent a second writer from
  overwriting a completed key.

## Key scheme

```
tenants/<tenant-id>/<class>/<yyyy>/<uuid>.<ext>
quarantine/<tenant-id>/<upload-id>
public/<class>/<content-hash>
```

- Opaque random segment for uniqueness.
- Extension is cosmetic; the served content type comes from validated bytes.
- Content-addressed keys deduplicate but complicate deletion and tenant isolation;
  use them only when that trade-off is understood.

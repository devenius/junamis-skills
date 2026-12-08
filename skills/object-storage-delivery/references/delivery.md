# Delivery design

Load this when choosing an access model, a signing scheme or a CDN topology.

## Access model decision

| Requirement | Public | Signed URL | Signed cookie | App proxy |
|---|---|---|---|---|
| Assets anyone may see | Best | Overkill | Overkill | No |
| One private file per request | Possible but risky | Best | Works | Works |
| Many private files, unchanged URLs | Risky | Many URLs | Best | Works |
| Revocation before expiry | No | No | No | Yes |
| Per-request authorization | No | No | No | Yes |
| Low API bandwidth | Yes | Yes | Yes | No |
| Cacheable at the edge | Yes | Yes, by URL | Yes, by cookie policy | Only with care |

A presigned URL is a bearer token signed by a credential. It is not a session and
it cannot be revoked individually before it expires. If the requirement includes
revocation, per-user audit or dynamic policy, use a proxy or a very short lifetime.

## Keep the origin private

If the bucket is reachable directly, a client can bypass the CDN and any signed-URL
policy you attach to the distribution. Use origin access control (or the provider's
equivalent) so only the CDN may read the origin. Verify by requesting the origin URL
directly and expecting 403.

## CDN topology

```
client -> CDN (signed URL/cookie, cache) -> private origin (OAC/identity)
                     |
             edge transforms (optional)
```

- Signed at the CDN, validated at the CDN, fetched from a private origin.
- Or signed at the origin (presigned) and cached by the CDN; the CDN key must
  include the signature or the object path, depending on whether you want shared
  caching across users. A signed URL in the cache key fragments the cache.
- Prefer path-based immutable keys so a shared cache entry is safe.
- Define which headers are forwarded and which are cached. Forwarding `Authorization`
  or cookies to a shared cache is how leaks happen.

## Signing checklist

- [ ] Shortest lifetime that still completes the flow.
- [ ] Key constrained to the exact resource or prefix.
- [ ] Method constrained (GET/HEAD, not PUT).
- [ ] Clock skew considered; servers and clients in UTC.
- [ ] Query string signed exactly as sent.
- [ ] Key rotation planned and tested.
- [ ] URLs never logged, never put in referrers, never stored in analytics.
- [ ] Expiry produces a clear 403, not an infinite retry.

## Download response contract

```http
HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: attachment; filename="invoice.pdf"; filename*=UTF-8''invoice.pdf
Content-Length: 48213
Cache-Control: private, no-store
X-Content-Type-Options: nosniff
Accept-Ranges: bytes
ETag: "..."
```

For media or resumable downloads, keep `Accept-Ranges: bytes` and handle `Range`.

## Common topology mistakes

- Public bucket "temporarily" for a launch.
- CDN in front of a public origin: the CDN is bypassable.
- Signed URL generated with a long-lived key on the client.
- Cache behavior that forwards `Cookie` but caches the response.
- One distribution for public assets and private documents with a path-pattern
  ordering mistake: the first matching behavior wins.

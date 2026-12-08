# Failure modes

Load this when content is stale, leaked, unseekable or served with the wrong type.

## Triage

1. Is the response from the CDN, the origin, or the app?
2. What are the response headers: `Content-Type`, `Content-Disposition`,
   `Cache-Control`, `ETag`, `Vary`, `Content-Range`, `Age`, cache status?
3. Is the URL public, signed, or proxied?
4. Does the same request without the CDN return the right bytes?
5. Only then read application code.

## Catalogue

| Failure | Symptom | Cause | Recovery |
|---|---|---|---|
| Public bucket | Anyone can list or read | Convenience setting | Block public access; audit; move to signed access |
| Bypassable CDN | Origin reachable directly | No origin access control | Enforce OAC/identity; make bucket private |
| Cross-tenant cache | User sees another's file | Identity not in cache key | Cache `private`; include identity; purge |
| Stale object | Old content after overwrite | Long TTL on a mutable key | Versioned keys or invalidate; shorter TTL |
| Wrong content type | Browser renders or executes | Echoing client type | Explicit safe type; attachment; nosniff |
| Missing Vary | Wrong encoding/origin | Content negotiation not keyed | Add `Vary`; purge |
| Broken range | No seek, corrupt resume | Missing 206/Content-Range | Implement ranges; test 416 |
| Compressed range | Garbled resume | Range over encoded bytes | Serve identity for ranges |
| Expired signature | 403 after a while | Short expiry, clock skew | Re-sign; sync clocks; extend within limits |
| Leaked signed URL | Unauthorized access | Logs, referrer, sharing | Short TTL; rotate; proxy for revocation |
| Header injection | Broken download name | CR/LF in filename | Sanitize; `filename*`; strip controls |
| Cache poisoning | Malicious variant cached | Unvalidated input in key | Validate; key correctly; purge |
| Hotlinking | Egress or load spike | Public URLs reused elsewhere | Referrer policy, signatures, rate limits |
| Path behavior overlap | Private file served publicly | First matching cache behavior wins | Reorder behaviors; test each path |
| Image bomb | Edge CPU/memory spike | Unbounded transform | Bound dimensions; precompute |

## Incident notes

- If private content was cached publicly: identify the key, purge, rotate any leaked
  signature, and check access logs for who fetched it.
- If a signed URL leaked: shortening the TTL is only a mitigation; rotate the key if
  the URL can be reused and the exposure is serious.
- Never "fix" a leak by making more content public.

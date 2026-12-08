# Cache and security rules

## When to load this reference

Load when diagnosing cache behavior, designing Cache Rules, tuning WAF or rate limiting, or explaining why a response was or was not cached.

## Cache decision order

1. Is the record proxied? If not, Cloudflare's HTTP cache does not apply.
2. Is the method cacheable (GET by default)?
3. Do origin headers forbid caching (`private`, `no-store`, `no-cache`, `max-age=0`) or set cookies?
4. Does a Cache Rule override eligibility or TTL?
5. What does the cache key include: query string, headers, cookies?
6. Is the response status one that is cached by default?

## Defaults to remember (verify on the current docs)

- HTML and JSON are not cached by default.
- Cacheability is decided by file extension and headers, not MIME type alone.
- `Set-Cookie` on the response generally prevents caching.
- Common status codes are cached with default Edge TTLs when no directive is present (for example 200/206/301 for 120 minutes, 302/303 for 20 minutes, 404/410 for 3 minutes).
- Cacheable object size is plan-dependent (512 MB on Free/Pro/Business, larger on Enterprise at the time of writing).

## Cache Rule design

- Scope by hostname and path prefix. Avoid a zone-wide "cache everything" rule.
- Separate static assets from authenticated responses. If they share a path, split the rule.
- Set browser TTL deliberately; a long Edge TTL with a short browser TTL is often the right balance.
- Be careful with cache keys: including a header or cookie improves correctness but breaks simple URL purge.
- Cache error pages only on purpose. A cached 404 can hide a newly uploaded object.
- After a rule change, watch `cf-cache-status` for HIT/MISS/BYPASS/DYNAMIC and the hit rate over time.

## Purge strategy

| Need | Purge |
|---|---|
| One URL | Single-file purge (requires a simple cache key) |
| Everything under a path | Prefix purge |
| A release's assets | Tag purge |
| A hostname after a bad deploy | Hostname purge |
| Unknown or emergency | Purge everything, then fix the cause |

Purge is a production action. State the scope and reason, and avoid repeated purge-everything as a substitute for diagnosis.

## WAF layers

- **Managed rules**: preconfigured rulesets, regularly updated. Availability varies by plan.
- **Custom rules**: expressions over request properties with actions such as block, challenge or skip.
- **Rate limiting rules**: characteristics, period, requests per period, mitigation timeout and action.
- **Bot and DDoS controls**: separate products that also act on the request.

Rule order matters, and a block action can stop evaluation of later rules. Read the interoperability page before stacking products.

## Rate limiting cautions

- Counters are not exact; a short delay can let excess requests through.
- Counting scope (IP, header, path, and so on) determines who shares a bucket. NAT and mobile carriers make IP-based limits blunt.
- Plan limits cap the rule count, period and mitigation timeout. Verify rather than assume.
- Log or simulate first, then enable. Review Security Events for false positives.

## Verification

```bash
curl -sSI https://example.com/asset.js     # cf-cache-status, age, cache-control
curl -sSI https://example.com/api/me       # confirm it is not cached
# Security Events: filter by hostname, path and rule before and after a change
```

Record the exact URL, response headers and time. "It feels faster" is not evidence.

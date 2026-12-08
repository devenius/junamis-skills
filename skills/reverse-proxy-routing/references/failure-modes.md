# Routing failure modes

Load this when a route misdirects, an upstream misbehaves, or a cached or streamed response is wrong.

## Diagnostic sequence

1. Capture the exact request: method, host, path, query, headers, body size, client address.
2. Find which route matched. Use the access log, debug log or the product's router API. Do not infer it from the file.
3. Compare the backend's observed request with the route table's prediction: path, query, `Host`, client identity, protocol.
4. Check upstream selection: which member, why, and was it healthy?
5. Check the response path: status, headers, compression, buffering, cache status.
6. Only then change one thing and re-test.

## Failure table

| Failure | Symptom | Evidence | Recovery |
|---|---|---|---|
| Matcher overlap | Wrong backend for a subset of paths | Matched route in log vs expected | Add a more specific rule or reorder; test the overlapping pair explicitly. |
| Rewrite mismatch | Backend 404 or doubled prefix | Backend path in its log | Fix the rewrite contract; test both trailing-slash variants. |
| Trailing-slash redirect | 301 to a path that then 404s | `Location` header | Match the backend's canonical path; avoid automatic slash redirects you did not intend. |
| Upstream DNS stale | Requests go to a removed instance | Resolved address in log | Use service discovery or a resolver with a short TTL; reload if static. |
| Health probe false negative | All members down, but app works | Probe path, status, host, source IP | Fix the probe to match the real service; use a dedicated health route. |
| Health probe false positive | Traffic to a broken member | Member returns 200 on probe but errors on real requests | Probe the dependency or use passive checks from real traffic. |
| Wrong balancing default | Uneven load after config change | Per-member request counts | Set the intended method explicitly; confirm version default. |
| Keepalive mismatch | Intermittent 502/reset | Upstream reset in error log, idle times | Align keepalive timeout with the upstream. |
| Retry duplicates | Duplicate orders or writes | Two backend entries for one client request | Restrict retries to idempotent methods; add an idempotency key. |
| Retry storm | Outage worsens after a member fails | Retry counts, latency | Bound retries, back off, circuit-break. |
| Sticky session loss | Users logged out during deploy | Affinity cookie, member list | Drain slowly, share sessions, or accept and communicate re-login. |
| Cache key collision | One user sees another's data | Cache key and response body | Purge immediately, add identity to key or disable cache. |
| Cache stampede | Origin spike every TTL | Cache miss burst | Add lock/coalescing, jitter, stale-while-revalidate. |
| Compression breaks stream | Events arrive in a batch | `Content-Encoding`, timing | Disable compression for the stream. |
| Buffering breaks SSE | No events until the end | Time to first byte | Disable proxy buffering and upstream buffering. |
| WebSocket upgrade dropped | 400/502 instead of 101 | Request headers at upstream | Forward `Upgrade`/`Connection`, use HTTP/1.1, raise timeout. |
| Timeout budget mismatch | 504 at the proxy while the app is still working | Upstream latency vs proxy timeout | Measure and align budgets; do not mask a stuck app with a longer timeout. |
| Path normalization bypass | Allowlist route reached via encoded path | Raw and normalized path at each hop | Reject ambiguous encodings at the edge; normalize once. |

## Logs worth having

- Upstream address and status (`$upstream_addr`, `$upstream_status` in nginx; equivalent fields elsewhere).
- Request time and upstream response time.
- Cache status.
- Final client identity after trust processing, not the raw header.
- Bytes sent and received, for upload/download issues.

Do not log cookies, authorization headers or full bodies.

## What not to do

- Do not "fix" a 504 by disabling timeouts; find out whether the backend is slow or stuck.
- Do not add a second proxy layer to compensate for a routing mistake.
- Do not cache a response to make a slow endpoint look fast without proving the key is safe.
- Do not retry non-idempotent requests to hide an upstream error.
- Do not declare success from a config parse; require a request that traverses the route.

## Reporting an unverified route

If you cannot reach the environment, state which route was reviewed statically, which behavior is unverified, and what request would prove it. Keep the task open rather than implying it works.

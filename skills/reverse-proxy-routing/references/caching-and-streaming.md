# Caching, compression and streaming

Load this when deciding whether a response may be cached, how compression affects a response, or why a long-lived connection stalls.

## Response caching

A proxy cache is shared storage. The default assumption must be "do not cache" until the response is proven shareable.

### Safe to cache

- Anonymous, static assets with a stable URL and a content hash or version.
- Public API responses that do not vary by user, tenant, cookie or authorization.
- Responses with explicit freshness (`Cache-Control: max-age`, `s-maxage`, `Expires`) and a correct `Vary`.

### Never cache by accident

- Anything with `Set-Cookie` in the response.
- Anything requested with `Authorization` or a session cookie, unless the cache key includes it and you have proven isolation.
- Per-tenant or per-user JSON.
- Error responses that could stick (a cached 500 is an outage).
- Responses to non-idempotent methods.

### Cache key

A cache key must contain everything that changes the response: scheme, host, path, query (or a canonical subset), and any header the origin varies on. A key missing a tenant header is a data leak, not a performance bug.

nginx's default proxy cache key is scheme + proxy host + request URI; cookies and auth headers are not included. If you cache authenticated content, you must change the key and the bypass conditions.

### Freshness and stampede

- Respect `Cache-Control` unless you have a reason to override it.
- Use `stale-while-revalidate` / `stale-if-error` where supported to survive origin blips.
- Add request coalescing or a cache lock so an expired hot key does not send a burst to the origin.
- Plan invalidation: TTL, purge by key, or versioned URLs. A cache you cannot invalidate is a liability.

### Compression and caching interaction

Do not compress and cache the same bytes inconsistently. If the cache stores identity and compresses per client, the `Vary: Accept-Encoding` must be correct. Storing pre-compressed variants is often simpler.

## Compression

- Compress text (HTML, CSS, JS, JSON, SVG, XML), not images, video, archives or already-compressed payloads.
- Compression costs CPU per response; a proxy under CPU pressure may be slower with it on.
- Compression before TLS is normal. Compression of secret-bearing responses combined with attacker-controlled input is the BREACH class of risk; do not add compression to authenticated token-bearing pages without considering it.
- For streaming and SSE, compression can buffer output and destroy the stream. Disable it per route.
- Range requests and compression interact badly; serve ranges uncompressed.
- Check both the client's `Accept-Encoding` and the upstream's `Content-Encoding` to avoid double compression.

## WebSocket

A WebSocket is an HTTP upgrade followed by a bidirectional tunnel.

Requirements:

- Forward `Upgrade` and `Connection: Upgrade` to the upstream.
- Use HTTP/1.1 to the upstream where the product requires it (nginx historically requires `proxy_http_version 1.1` for keepalive and upgrade).
- Disable response buffering for the tunnel.
- Set an idle/read timeout longer than the longest expected quiet period, or rely on ping/pong.
- Decide what happens on config reload: some proxies close upgraded connections; a close delay or connection draining reduces reconnect storms.
- Check the access log for status 101 and the upstream address; a 400/502 means the upgrade never reached the backend.

## Server-sent events and streaming responses

- Disable response buffering and compression for the route.
- Set a flush interval or low-latency mode if the product offers one.
- Keep the read timeout longer than the interval between events.
- Ensure the upstream does not buffer either; a framework or middleware may collect the whole response.
- For gRPC streaming, confirm the proxy speaks HTTP/2 to the upstream and does not impose a short stream timeout.

## Large uploads and downloads

- Decide whether the proxy buffers request bodies. Buffering protects the upstream from slow clients but uses disk and delays the first byte.
- Set `client_max_body_size` (nginx) or the product's equivalent deliberately, and match it to the application limit.
- For downloads, range support, buffering and compression all interact; test with a large file and a resumed transfer.

## Timeout budget

Define per class, not one global number:

| Class | Typical concern |
|---|---|
| API call | Short connect, moderate read; must exceed p99 upstream latency. |
| Upload | Long send timeout; body size limit. |
| Download / stream | Long read timeout; buffering off. |
| WebSocket | Long idle timeout; ping/pong. |
| Backend connect | Short, so a dead member fails fast. |

The shortest timeout in the chain wins. Document the chain: client, CDN, LB, proxy, app.

## Verification

- Cache: request twice as two different users and confirm no cross-serving; check `X-Cache`/`$upstream_cache_status` or the product's cache status.
- Compression: compare `Content-Encoding` and size with and without `Accept-Encoding`.
- WebSocket: connect, hold idle past the old timeout, send a message, and observe both directions.
- Streaming: measure time to first event, not only total time.
- Upload: test just below and just above the limit.

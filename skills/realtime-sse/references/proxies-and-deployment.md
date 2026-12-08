# Proxies and deployment

SSE is a long-lived HTTP response, so every intermediary between server and browser must (a) not buffer it, (b) not time it out while idle, and (c) not compress it in a way that delays flushes.

## nginx

```
location = /events {
    proxy_pass http://backend;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_buffering off;      # critical
    proxy_cache off;
    proxy_read_timeout 120s;   # > heartbeat interval
}
```

- `proxy_buffering` defaults to `on`; with it on, nginx may hold small events until a buffer fills, turning a stream into a batch.
- `proxy_read_timeout` defaults to 60s and measures the gap between reads. A heartbeat below it keeps the connection alive; a huge timeout hides dead backends.
- The application can override buffering per response with `X-Accel-Buffering: no` (honored unless `proxy_ignore_headers` disables it). Prefer both: the header for safety, the location setting for clarity.
- `proxy_set_header Connection ""` keeps upstream keepalive on newer nginx; do not send `Connection: close` for every ordinary request.
- Upstream HTTP version defaults changed across nginx releases; set `proxy_http_version 1.1` explicitly for older versions.

## Compression

- gzip/deflate can buffer until a block fills, delaying events.
- Do not include `text/event-stream` in gzip types, or verify that the compressor flushes per event.
- Send `Cache-Control: no-cache, no-transform`.
- Some CDNs re-compress regardless; test through the CDN, not only the origin.

## CDNs and cloud edges

- Many CDNs buffer responses by default and some have minimum idle timeouts.
- Configure the route as a passthrough / no-buffer / streaming path if the product allows.
- Some edges cap response duration; design resume so a forced reconnect is harmless.
- HTTP/2 to the edge and HTTP/1.1 to the origin (or vice versa) changes connection limits and timeout behavior; test the real path.

## Connection limits

- Over HTTP/1.1, browsers limit concurrent connections per origin (commonly six). Each open `EventSource` consumes one, across all tabs of that origin. This is a known "won't fix" in some browsers.
- Over HTTP/2, streams are multiplexed; the limit is the negotiated max concurrent streams (commonly 100 by default).
- Practical mitigations: serve over HTTP/2, share one stream across tabs (for example a `SharedWorker` or `BroadcastChannel` fan-out), or use a different transport.
- Close streams on page unload and when hidden if the product allows, and reopen on focus.

## Load balancing and autoscaling

- Long-lived connections keep a worker/instance busy; autoscaling based on request rate can under-provision. Scale on connection count.
- Drain carefully: on deploy, stop accepting new streams, let existing ones finish or close them with a signal that makes the client reconnect elsewhere.
- Sticky sessions are not required for SSE if the producer can reach any node (a shared log or backplane), but they simplify local state.
- Connection count and memory per connection matter more than requests per second.

## Serverless

Many function platforms cap execution time and may buffer the response. SSE can work on streaming-capable runtimes, but check the maximum duration, whether the response streams, and how disconnect is signaled. If the platform cannot stream or cuts at a limit, prefer a managed stream service or a long-running server.

## Checklist

1. `curl -N` directly to the origin: events flush immediately.
2. Through each proxy and the CDN: still flush immediately.
3. Idle for longer than every timeout: connection survives.
4. Many tabs on HTTP/1.1: connection cap hit? On HTTP/2: fine?
5. Kill the client: the server cancels work.
6. Deploy: existing streams handled; no retry storm.

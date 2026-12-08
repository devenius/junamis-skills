# Sources

Dated register for `realtime-sse`. Checked 2026-12-08. Browser defaults and proxy behavior change; re-verify before quoting a number.

| Source | Version / status | URL | Used for | Checked |
|---|---|---|---|---|
| WHATWG HTML Standard, Server-sent events | Living Standard, last updated 2026-12-08 | https://html.spec.whatwg.org/multipage/server-sent-events.html | Event-stream ABNF, parsing, `id`/`retry`, `Last-Event-ID`, reconnection model, `204` behavior | 2026-12-08 |
| WHATWG HTML Standard (developer edition), Server-sent events | Living | https://html.spec.whatwg.org/dev/server-sent-events.html | Cross-check of the same sections | 2026-12-08 |
| MDN, EventSource | Living reference | https://developer.mozilla.org/en-US/docs/Web/API/EventSource | API surface, HTTP/1.1 6-connection warning, HTTP/2 multiplexing | 2026-12-08 |
| MDN, Using server-sent events | Living reference | https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events | Field semantics, one-way nature | 2026-12-08 |
| caniuse, Server-sent events | Living data | https://caniuse.com/eventsource | Global browser support (Baseline widely available since January 2020) | 2026-12-08 |
| nginx, ngx_http_proxy_module | Living docs | https://nginx.org/en/docs/http/ngx_http_proxy_module.html | `proxy_buffering` default `on`, `proxy_read_timeout` default 60s, `X-Accel-Buffering`, `proxy_ignore_headers` | 2026-12-08 |
| OWASP, WebSocket Security Cheat Sheet | Living page | https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html | Origin, auth and validation principles applicable to long-lived streams | 2026-12-08 |

## Caveats

- The reconnection time is user-agent defined when no `retry` is sent; the spec says "probably in the region of a few seconds". Do not present a specific default as normative.
- The per-origin connection limit is a browser implementation detail, commonly six on HTTP/1.1. It is not in the SSE specification.
- nginx upstream HTTP-version defaults changed across releases; read the deployed version.
- HTTP/2 max concurrent streams is negotiated, commonly 100 by default; do not treat that as a guarantee.

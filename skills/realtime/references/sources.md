# Sources

Dated register for the `realtime` family. Versions and dates were checked on 2026-12-08 and must be re-verified before making a version-dependent claim. Specs are living or stable documents; browser, proxy and library behavior changes independently.

| Source | Version / status | URL | Used for | Checked |
|---|---|---|---|---|
| RFC 6455, The WebSocket Protocol | Proposed Standard, December 2011; updated by RFC 7936, 8307, 8441 | https://www.rfc-editor.org/rfc/rfc6455.html | Handshake, framing, close codes, security model | 2026-12-08 |
| RFC 8441, Bootstrapping WebSockets with HTTP/2 | Proposed Standard, September 2018 | https://www.rfc-editor.org/rfc/rfc8441.html | WebSocket over HTTP/2 via extended CONNECT | 2026-12-08 |
| RFC 7692, Compression Extensions for WebSocket | Proposed Standard, December 2015 | https://www.rfc-editor.org/rfc/rfc7692.html | `permessage-deflate` and compression risk | 2026-12-08 |
| WHATWG HTML Standard, Server-sent events | Living Standard, last updated 2026-12-08 | https://html.spec.whatwg.org/multipage/server-sent-events.html | Event-stream format, `id`, `retry`, `Last-Event-ID`, reconnect model | 2026-12-08 |
| WHATWG WebSockets Standard | Living Standard, last updated 2026-11-12 | https://websockets.spec.whatwg.org/ | Browser WebSocket API, `bufferedAmount`, close event | 2026-12-08 |
| MDN, WebSocket | Living reference | https://developer.mozilla.org/en-US/docs/Web/API/WebSocket | `binaryType`, `bufferedAmount`, backpressure note | 2026-12-08 |
| MDN, EventSource | Living reference | https://developer.mozilla.org/en-US/docs/Web/API/EventSource | HTTP/1.1 per-origin connection limit, HTTP/2 multiplexing | 2026-12-08 |
| MDN, Using server-sent events | Living reference | https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events | Field semantics | 2026-12-08 |
| OWASP, WebSocket Security Cheat Sheet | Living page | https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html | Origin validation, auth, message validation, logging | 2026-12-08 |
| OWASP WSTG, Testing WebSockets (WSTG-CLNT-09) | Living guide | https://wstg.owasp.org/latest/15-Client-side/09-WebSockets/ | CSWSH test, authorization per frame | 2026-12-08 |
| IANA WebSocket Close Code registry | Living registry | https://www.iana.org/assignments/websocket/websocket.xhtml | Close-code meanings, including 1012–1014 | 2026-12-08 |
| nginx, Module ngx_http_proxy_module | Living docs | https://nginx.org/en/docs/http/ngx_http_proxy_module.html | `proxy_buffering`, `proxy_read_timeout`, `X-Accel-Buffering` | 2026-12-08 |
| nginx, WebSocket proxying | Living docs | https://nginx.org/en/docs/http/websocket.html | Forwarding `Upgrade` and `Connection` | 2026-12-08 |
| Node.js, Native WebSocket client | Living docs | https://nodejs.org/learn/getting-started/websocket | Built-in client since v21, stable in v22.4.0; no built-in server | 2026-12-08 |
| Undici, WebSocket | Living docs | https://undici.nodejs.org/api/WebSocket | `WebSocketStream`, `ping()` helper | 2026-12-08 |
| Shapiro, Preguiça, Baquero, Zawirski, Conflict-free Replicated Data Types | INRIA RR-7687 v2, 2011 | https://inria.hal.science/inria-00609399 | Convergence, commutativity, CRDT families | 2026-12-08 |
| Ellis and Gibbs, Concurrency control in groupware systems | ACM SIGMOD Record, 1989 | https://doi.org/10.1145/66926.66963 | Operational transformation, convergence vs precedence | 2026-12-08 |

## Caveats

- Browser connection limits and defaults are implementation-defined; the HTML Standard intentionally leaves the reconnection delay to the user agent. Measure the actual browser rather than quoting a number.
- Proxy defaults differ by product and version. Read the deployed configuration, not a blog post.
- Close codes 1012, 1013 and 1014 entered the IANA registry after RFC 6455; a peer may not recognize them.
- Compression is negotiated; its presence and parameters differ per connection and should be logged, not assumed.

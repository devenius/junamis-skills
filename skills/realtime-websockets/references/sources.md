# Sources

Dated register for `realtime-websockets`. Checked 2026-12-08. Re-verify before making a version-dependent claim; browser, proxy and library behavior changes independently of the RFCs.

| Source | Version / status | URL | Used for | Checked |
|---|---|---|---|---|
| RFC 6455, The WebSocket Protocol | Proposed Standard, December 2011; updated by RFC 7936, 8307, 8441 | https://www.rfc-editor.org/rfc/rfc6455.html | Handshake, framing, close codes, security model | 2026-12-08 |
| RFC 8441, Bootstrapping WebSockets with HTTP/2 | Proposed Standard, September 2018 | https://www.rfc-editor.org/rfc/rfc8441.html | Extended CONNECT, `:protocol = websocket`, no Upgrade/Connection | 2026-12-08 |
| RFC 7692, Compression Extensions for WebSocket | Proposed Standard, December 2015 | https://www.rfc-editor.org/rfc/rfc7692.html | `permessage-deflate` negotiation and parameters | 2026-12-08 |
| WHATWG WebSockets Standard | Living Standard, last updated 2026-11-12 | https://websockets.spec.whatwg.org/ | Browser API, `bufferedAmount`, close event, `CloseEvent` | 2026-12-08 |
| MDN, WebSocket | Living reference | https://developer.mozilla.org/en-US/docs/Web/API/WebSocket | API surface and backpressure note | 2026-12-08 |
| MDN, CloseEvent.code | Living reference | https://developer.mozilla.org/en-US/docs/Web/API/CloseEvent/code | Close-code table including 1012–1014 | 2026-12-08 |
| MDN, WebSocket.close() | Living reference | https://developer.mozilla.org/en-US/docs/Web/API/WebSocket/close | Allowed codes (1000 or 3000–4999), 123-byte reason limit | 2026-12-08 |
| MDN, Writing WebSocket servers | Living reference | https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API/Writing_WebSocket_servers | Handshake example, Accept computation | 2026-12-08 |
| IANA WebSocket Close Code registry | Living registry | https://www.iana.org/assignments/websocket/websocket.xhtml | Registered meanings, 1012/1013/1014 provenance | 2026-12-08 |
| OWASP, WebSocket Security Cheat Sheet | Living page | https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html | Origin validation, auth, compression, validation, logging | 2026-12-08 |
| OWASP WSTG, Testing WebSockets | Living guide | https://wstg.owasp.org/latest/15-Client-side/09-WebSockets/ | CSWSH test method, per-frame authorization | 2026-12-08 |
| nginx, WebSocket proxying | Living docs | https://nginx.org/en/docs/http/websocket.html | Forwarding Upgrade/Connection, read timeout, ping keepalive | 2026-12-08 |
| nginx, ngx_http_proxy_module | Living docs | https://nginx.org/en/docs/http/ngx_http_proxy_module.html | `proxy_http_version`, `proxy_read_timeout`, `proxy_buffering` | 2026-12-08 |
| Node.js, Native WebSocket client | Living docs | https://nodejs.org/learn/getting-started/websocket | Built-in client since v21, stable v22.4.0; no built-in server | 2026-12-08 |
| Undici, WebSocket | Living docs | https://undici.nodejs.org/api/WebSocket | `WebSocketStream`, `ping()` helper, stable since undici 7 | 2026-12-08 |

## Caveats

- RFC 6455 is stable, but close codes 1012, 1013 and 1014 were registered later and older peers may not understand them.
- The HTML/WHATWG standards intentionally leave some behavior (such as reconnection around EventSource) implementation-defined; measure the browser in use.
- nginx upstream HTTP version defaults changed across releases. State the deployed version and set directives explicitly when in doubt.
- Node's global `WebSocket` is a client only; a server still needs a library. Do not assume server support from client availability.
- Compression parameters are negotiated per connection; log the actual value rather than assuming `permessage-deflate` is on or off.

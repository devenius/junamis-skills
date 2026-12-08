# Handshake and proxies

## The RFC 6455 opening handshake

The client sends an HTTP/1.1 (or higher) `GET`:

```
GET /chat HTTP/1.1
Host: server.example.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Origin: https://app.example.com
Sec-WebSocket-Protocol: chat, superchat
Sec-WebSocket-Version: 13
```

Requirements: method `GET`, HTTP/1.1+, `Host`, `Upgrade` containing `websocket`, `Connection` containing `Upgrade`, a base64 16-byte `Sec-WebSocket-Key`, and `Sec-WebSocket-Version: 13`. `Origin` is sent by browsers.

The server proves receipt by returning `101 Switching Protocols` with:

```
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

`Sec-WebSocket-Accept` is base64(SHA-1(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")). Any status other than `101` means the handshake failed and HTTP semantics still apply, so a `401`, `403` or `429` is a legitimate rejection.

Reject before upgrading when the method, version, key or origin is wrong. Return an HTTP error, not a half-open socket.

## HTTP/2 bootstrapping (RFC 8441)

HTTP/2 has no connection-wide `Upgrade` or `101`. Instead the client sends an extended `CONNECT`:

```
:method = CONNECT
:protocol = websocket
:scheme = https
:path = /chat
:authority = server.example.com
sec-websocket-version = 13
origin = https://app.example.com
```

The server must have advertised `SETTINGS_ENABLE_CONNECT_PROTOCOL = 1`. On success it replies `:status = 200`, and the stream carries WebSocket data. `Upgrade` and `Connection` must not be sent. This is how a WebSocket shares a multiplexed connection, which matters on HTTP/2-only ingress.

## Reverse proxies

`Upgrade` and `Connection` are hop-by-hop headers. A proxy consumes them and does not forward them unless told to.

nginx, minimal:

```
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

location /socket/ {
    proxy_pass http://backend;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $connection_upgrade;
    proxy_read_timeout 120s;   # longer than the app heartbeat
}
```

Notes:

- `proxy_http_version 1.1` is required on older nginx; newer releases default to HTTP/1.1 for upstreams, but setting it is harmless and explicit.
- `proxy_read_timeout` defaults to 60 seconds and measures the gap between reads, not total duration. A silent socket is closed. Either send heartbeats or raise the timeout for this route only.
- Do not set `Connection "upgrade"` unconditionally for routes that also serve ordinary HTTP; use the `map`.
- Upstream keepalive interacts with the `Connection` value; an empty string avoids forcing `close` on non-upgrade requests on newer nginx.

Other layers have the same two requirements plus their own idle timeouts: load balancers (for example ALB idle timeout), CDNs, service meshes and API gateways. Enumerate every hop and record its timeout.

## Debugging checklist

1. `curl -i` the upgrade directly against the origin: expect `101`.
2. Repeat through each proxy in order; the first hop that returns something else is the culprit.
3. Confirm `Upgrade`/`Connection` reach the origin (log them).
4. Confirm the origin speaks HTTP/1.1 to the proxy, or uses RFC 8441 for HTTP/2.
5. Confirm TLS terminates where expected and `wss` is used end to end.
6. Watch for a ~60s disconnect: that is usually an idle timeout, not a protocol bug.

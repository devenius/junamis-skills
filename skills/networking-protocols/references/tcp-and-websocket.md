# TCP behaviour and the WebSocket upgrade

## When to load this reference

Load this when a connection establishes but performs badly, when you need to interpret retransmissions or connection states, or when a WebSocket connects and then misbehaves.

## 1. TCP handshake and states

```text
Client                          Server
  SYN  ─────────────────────▶
       ◀───────────────── SYN-ACK
  ACK  ─────────────────────▶       ESTABLISHED
```

Useful states from `ss`:

| State | Meaning |
|---|---|
| `LISTEN` | A socket is accepting connections. |
| `SYN-SENT` | Client sent SYN, no reply yet: path/filter problem. |
| `SYN-RECV` | Server saw SYN and replied, client's ACK not seen: return path. |
| `ESTAB` | Handshake complete. |
| `FIN-WAIT-1/2`, `CLOSE-WAIT`, `TIME-WAIT` | Teardown states; many `TIME-WAIT` sockets can exhaust ports. |
| `CLOSE-WAIT` accumulating | The application is not reading/closing; a process problem, not a network one. |

```bash
ss -tan state established
ss -lntp
ss -s
ss -tanp '( sport = :443 )'
```

## 2. Retransmission and loss

- A missing ACK causes retransmission after an RTO (with backoff) or via fast retransmit on duplicate ACKs.
- Repeated SYN retransmits mean no reply: route, NAT, filter or server down.
- Data retransmits with eventual progress mean loss but recovery; persistent retransmits with no progress mean a black hole or an overloaded path.
- TCP congestion control and receive window limit throughput; window scaling must be negotiated by both ends.

## 3. Keepalive and timeouts

- TCP keepalive probes an idle connection; the interval is OS-specific and often hours by default.
- Application and proxy idle timeouts usually close connections first. Compare client, proxy and server settings.
- A half-open connection (peer vanished) stays established until a probe or write fails.
- HTTP keep-alive reuses connections; a stale pooled connection can surface as a reset on the next request.

## 4. MTU interaction

- Large segments can be dropped when a hop cannot forward them and ICMP "fragmentation needed" is filtered.
- Symptoms: handshake stalls when the ClientHello grows (more extensions, larger SNI), large responses hang, small ones work.
- Test carefully with `ping -M do -s <size>` (Linux) and capture ICMP. Do not lower the MTU permanently without evidence.

## 5. WebSocket upgrade

HTTP/1.1 handshake:

```http
GET /chat HTTP/1.1
Host: example.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13
```

```http
HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

- `Sec-WebSocket-Accept` is the base64 SHA-1 of the key plus the fixed GUID; it proves the server understood the handshake.
- After `101`, frames are WebSocket frames (RFC 6455), optionally compressed via extensions.
- Proxies must forward the upgrade headers and switch to tunnelling; buffering proxies break it.
- Idle timeouts on proxies or load balancers commonly close long-lived sockets; configure ping/pong and timeouts to match.
- Origin checking is a browser control, not server authorization. Authenticate and authorize the upgrade on the server.
- Over HTTP/2 and HTTP/3, extended CONNECT (RFC 8441, RFC 9220) carries WebSocket rather than the classic upgrade.

## 6. Observing without changing state

```bash
ss -tan
tcpdump -ni eth0 -c 50 'tcp port 443'
curl -v telnet://example.com:443
curl -v --http1.1 -H 'Connection: Upgrade' -H 'Upgrade: websocket' \
  -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' \
  http://example.com/
openssl s_client -connect example.com:443 -servername example.com
```

Capture on both ends when possible. A capture that shows SYNs leaving but none arriving is evidence about the path, not the application.

## 7. Version-dependent notes

- TCP itself is stable (RFC 9293 consolidates the base specification). OS keepalive defaults, congestion control and `ss` output fields differ by kernel and iproute2 version.
- `ss` is from iproute2; observed versions are 7.1.0-1 (Debian testing) and 7.2.0 (unstable). Some new filters or columns may not exist on older releases.
- WebSocket compression and HTTP/2/3 bootstrapping depend on client, server and proxy support; verify each component.

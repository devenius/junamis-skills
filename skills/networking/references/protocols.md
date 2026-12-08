# Protocols along the request path

## When to load this reference

Load this when you need to decide which hop owns a symptom, or when a protocol detail changes the diagnosis. It is a map of the path, not a replacement for `networking-protocols`, which owns record types, handshakes and version negotiation.

## 1. The path as a sequence of decisions

```text
application request
  │  name lookup        DNS: A/AAAA, CNAME, HTTPS/SVCB, search domains
  ▼
address (v4/v6)
  │  route lookup      which interface, gateway, NAT, VPN
  ▼
transport             TCP handshake or QUIC (UDP)
  │  port
  ▼
session               TLS: SNI, ALPN, certificate chain
  │
  ▼
HTTP/1.1, HTTP/2, HTTP/3 or WebSocket upgrade
  │
  ▼
proxy / ingress       routing, TLS termination, header handling
  │
  ▼
origin / upstream
```

Each arrow is a place where a different tool and a different owner apply. A symptom such as "the site is down" is not a layer.

## 2. Symptom to layer

| Symptom | First suspect | Cheap check |
|---|---|---|
| Name does not resolve | DNS, search domain, resolver unreachable | `dig name`, then `dig @<authoritative> name` |
| Resolves but connection refused | Nothing listening, wrong port, local firewall reject | `ss -lntp` on the target, `curl -v` |
| Connect times out | Route, security group, firewall drop, NAT | `mtr`, `tcpdump` for SYN/SYN-ACK |
| Connects then stalls | TLS, MTU, proxy, slow origin | `curl -v`, `openssl s_client`, packet size test |
| TLS handshake error | SNI, certificate chain, ALPN mismatch, clock | `openssl s_client -servername`, check date |
| Works for small responses only | MTU / path MTU discovery black hole | Compare small and large payloads |
| HTTP 4xx/5xx but TCP is fine | Application, proxy routing, origin | Inspect status, headers, upstream log |
| WebSocket closes immediately | Upgrade blocked, proxy timeout, origin rejection | `curl` upgrade probe, proxy config |

## 3. Trust boundaries and what changes at each

- **DNS is unauthenticated by default.** Answers can be forged or poisoned unless DNSSEC is validated end to end, and even then the resolver must actually validate. Treat a resolution result as a hint about where to connect, not as proof of identity.
- **TCP establishes reachability, not trust.** A completed handshake only proves something answered at that address and port.
- **TLS establishes the server's identity for a name**, and optionally the client's. It does not authorize the request. Certificate verification is part of the boundary; disabling it removes the only identity check.
- **HTTP intermediaries re-interpret the request.** A proxy may rewrite host, path and forwarded headers. Trust `X-Forwarded-*` only from a known proxy, never from the client-facing hop.
- **WebSocket inherits the HTTP handshake** and then becomes a long-lived bidirectional stream. Origin checks in the browser are not a server-side authorization mechanism.

## 4. Where versions change the model

- HTTP/1.1, HTTP/2 and HTTP/3 carry the same semantics (RFC 9110) over different transports. HTTP/3 runs on QUIC over UDP; a firewall that permits only TCP will silently break it while HTTP/1.1 and HTTP/2 still work.
- HTTP/2 is negotiated over TLS with ALPN (`h2`), HTTP/3 with `h3`. A missing ALPN token produces a fallback, not an error, which hides misconfiguration.
- TLS 1.3 is specified by RFC 9846 (July 2026), which obsoletes RFC 8446 and RFC 5246. TLS 1.0 and 1.1 are deprecated. An old client library may still negotiate TLS 1.2.
- QUIC and HTTP/3 behavior varies by server and library version; do not assume a feature from a version string.
- DNS over HTTPS, TLS and QUIC (RFC 8484, 7858, 9250) change what is visible on the wire. A capture that shows no plaintext DNS is not evidence that DNS is unused.

## 5. Vantage points

Always say where the check ran:

| Vantage point | What it proves | What it misses |
|---|---|---|
| Client host | What the user actually experiences | Server-side state |
| Same network, another host | Whether the fault is host-specific | Remote networks |
| Edge / proxy | Whether the request reached the edge | Origin health |
| Origin host | Whether the app and upstream are healthy | Client and path |
| External network | Whether the service is publicly reachable | Private-only paths |

A result from one vantage point does not transfer to another. When you cannot reach a vantage point, mark the hop unverified.

## 6. Minimal evidence set for a handoff

Before routing to a child skill, capture:

1. Exact command, host, network and time.
2. Name, address, port and protocol tested.
3. Whether resolution, connect, handshake and request succeeded, each separately.
4. The first failing step and its error text.
5. The suspected hop and the check that would confirm it.
6. What was not tested and why.

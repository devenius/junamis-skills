---
name: networking-protocols
description: "Explain and troubleshoot the protocols on an application connection path. Use when you need DNS record types and resolution order, HTTP/1.1 versus HTTP/2 versus HTTP/3 negotiation, the TLS handshake with SNI, ALPN and certificate chains, TCP handshake, retransmission or keepalive behaviour, WebSocket upgrade mechanics, or the port a service actually uses."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: networking
  category: infrastructure-devops
  kind: capability
---

# Networking protocols

## Purpose and activation

Outcome: the behaviour of each protocol hop is explained from the current specification, tied to the exact version in play, and either confirmed or marked unverified. This capability owns how a hop behaves; it does not own address plans, proxy placement or packet-capture procedure.

Activate when:

- "Why does this name resolve to one address on one resolver and another elsewhere?"
- "Is this client using HTTP/2 or falling back to HTTP/1.1, and why?"
- "TLS works with `curl` but fails in the app; what differs in SNI, ALPN or the chain?"
- "Connections stall after a while; is it keepalive, a retransmit storm or an idle timeout?"
- "The WebSocket connects then closes; what does the upgrade actually require?"
- "Which port and transport should this service use?"

## When not to use

- **The question is which hop fails and what the packets show.** Use `networking-diagnostics`.
- **The question is addressing, routing, NAT, VPN/mesh or segmentation.** Use `networking-topology`.
- **The task is a proxy, gateway or TLS-termination configuration.** Use `reverse-proxy`, `reverse-proxy-routing`, `reverse-proxy-security` or `reverse-proxy-implementations`.
- **The host's resolver, sockets or firewall configuration is the subject.** Use `linux-networking`.
- **The task is certificate issuance, secret storage or rotation.** Use `security-secrets`; this skill explains the handshake and chain.
- **The task is application authorization or session design.** Use `authentication-authorization` or the owning application skill.
- **You only need a broad path overview.** Use the `networking` family entry point first.

## Project discovery

Establish before explaining behaviour.

| Area | What to find |
|---|---|
| Client stack | Browser, `curl` version, language HTTP library, TLS library (OpenSSL, BoringSSL, rustls, Go `crypto/tls`), proxy. |
| Server stack | Web server/proxy, TLS library, HTTP version support and ALPN tokens, HTTP/3 enabled or not. |
| DNS | Resolver(s), search domains, record types present, DNSSEC validation, TTLs, split horizon. |
| Transport | TCP or QUIC, MTU, keepalive settings, middleboxes. |
| TLS | Certificate chain, SNI names, SANs, validity dates, client auth, protocol versions allowed. |
| Ports | Declared port and transport; whether a proxy or NAT rewrites them. |
| Constraints | Compatibility targets (old clients), compliance, change window. |

Record versions from `curl -V`, `openssl version`, the library manifest, or the server's own version output. Do not assume a feature from a product name.

## Workflow

1. **Name the hop and the question.** "TLS handshake" is a hop; "why does the app fail" is not.
2. **Pin the versions and configuration on both ends.** Client library, server, TLS stack, HTTP version support.
3. **State the expected sequence** for that hop from the specification, with the version caveat.
4. **Collect one observation per step.** Resolution answer, ClientHello parameters, negotiated version and cipher, certificate chain, HTTP status, upgrade response.
5. **Compare observation with expectation.** The first divergence is the finding.
6. **Explain the mechanism, not just the symptom.** Cite the record type, extension, header or state transition.
7. **Bound the fix.** Configuration on which side, with what compatibility impact.
8. **Verify with the same client and name.** Record what was not tested.

### DNS resolution path

```text
stub resolver (OS/library, /etc/resolv.conf, systemd-resolved)
  → recursive resolver (ISP, corporate, 8.8.8.8, 1.1.1.1, DoH endpoint)
    → root servers (.)         NS for the TLD
      → TLD servers (.com)     NS for the zone
        → authoritative NS    A/AAAA/CNAME/HTTPS/...
```

The stub may apply search domains and `ndots`. The recursive resolver applies caching and, if configured, DNSSEC validation. A CNAME chain is followed by the resolver, but an HTTPS/SVCB record can change how the client connects. Private zones and split horizon mean the same name can have different answers on different resolvers.

### HTTP version negotiation

- **HTTP/1.1 over TCP** (RFC 9112) is the baseline: text framing, one request per connection at a time unless pipelined (rarely used).
- **HTTP/2** (RFC 9113) is negotiated over TLS with ALPN `h2`, or by prior knowledge over cleartext. It multiplexes streams over one TCP connection, so TCP loss blocks all streams.
- **HTTP/3** (RFC 9114) runs over QUIC (UDP) with ALPN `h3`. It is discovered via `Alt-Svc` or an HTTPS/SVCB DNS record. A UDP block makes it fall back silently.
- Version choice is per connection, not per site. A proxy can speak one version to the client and another to the origin.

### TLS handshake and certificate chain

- ClientHello carries supported versions, cipher suites, SNI, ALPN and key shares.
- The server selects the version and cipher, returns its certificate chain, and proves key possession.
- The client validates the chain to a trusted root, the name against SANs (SNI selects the virtual host; it does not itself validate the name), validity dates and revocation policy as configured.
- ALPN selects the application protocol (`h2`, `h3`, `http/1.1`).
- TLS 1.3 is specified by RFC 9846 (July 2026), which obsoletes RFC 8446 and RFC 5246; TLS 1.2 remains in use for compatibility. TLS 1.0/1.1 are deprecated.
- Session resumption and 0-RTT change what appears on the wire and carry replay considerations for early data.

### TCP behaviour

- Three-way handshake: SYN, SYN-ACK, ACK. A failed handshake is a path or listener problem, not an application one.
- Retransmission occurs when an ACK is missing; repeated SYNs or data retransmits indicate loss or a black hole.
- Keepalive probes detect dead peers but do not guarantee the application is healthy.
- Window scaling, SACK and congestion control affect throughput; they are negotiated, so both ends matter.
- MTU and path MTU discovery interact with TLS record size and large responses.

### UDP tunnels: WireGuard and DERP fallback

- WireGuard carries both handshake and data packets over UDP; it has no TCP mode. The kernel implementation is in Linux since 5.6, and `wireguard-tools` (v1.0.20260223, 2026-02-23 tag) provides `wg` and `wg-quick`.
- Encapsulation adds outer IP and UDP headers, a WireGuard data header and an AEAD tag, and pads the inner packet to a multiple of 16 bytes. The tunnel MTU must leave room for all of it. `wg-quick` derives an MTU from the endpoint or default route and accepts an explicit `MTU` override; do not hard-code one without measuring the path.
- Symptom pattern: the handshake succeeds, small packets work, and large responses or the TLS ClientHello with many extensions stall. That is MTU/path-MTU discovery, not an application bug.
- When NAT or a firewall blocks direct UDP, Tailscale falls back to DERP relays. DERP servers forward already-encrypted WireGuard packets and cannot decrypt them. Tailscale also uses STUN (UDP 3478) to discover the path; direct tunnels use UDP from source port 41641 by default, and coordination/DERP use TCP 443. (Tailscale firewall-ports doc, last validated 2026-02-02.)
- For the overlay architecture, ACLs and subnet/exit-node routing, load `networking-mesh-vpn`; this skill explains the transport behaviour only.

### WebSocket upgrade

The client sends an HTTP/1.1 request with `Upgrade: websocket`, `Connection: Upgrade`, `Sec-WebSocket-Key` and `Sec-WebSocket-Version: 13`. The server answers `101 Switching Protocols` with `Sec-WebSocket-Accept` derived from the key. After that the connection is framed WebSocket data. Proxies must pass the upgrade headers and not buffer the stream; idle timeouts often close it later. Over HTTP/2 and HTTP/3, extended CONNECT (RFC 8441, RFC 9220) replaces the classic upgrade.

## Correctness, security and operations

**Correctness**

- Read the current RFC for normative behaviour; note when a document is obsoleted or updated.
- Distinguish "not negotiated" from "not supported": ALPN fallback and Alt-Svc absence are silent.
- Check both ends' supported versions and ciphers before blaming one.

**Security**

- Never disable certificate verification to diagnose. Use `-k`/`--insecure` only to inspect what is served, and never in production configuration.
- SNI is visible on the wire unless Encrypted Client Hello is in use. Treat it as metadata, not a secret.
- A certificate proves the server's identity for a name; it does not authorize the request.
- Do not paste keys, cookies or authorization headers into reports. Redact `curl -v` output.
- Redirects can downgrade to cleartext or another host; inspect each hop.
- 0-RTT early data is replayable; do not use it for state-changing requests without application protection.

**Operations**

- Record versions and negotiated parameters in the report: this is what makes a later comparison meaningful.
- Prefer per-hop tests from the same client and network.
- Keep compatibility targets explicit: an old client may force TLS 1.2 or HTTP/1.1.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Resolver/cache confusion | Different answer per host or over time | Compare resolver and authoritative answers; check TTL and search domains. |
| CNAME misuse | Name resolves everywhere but at the apex, or extra lookups | Use the apex-appropriate record; avoid CNAME at a zone apex where other records exist. |
| SNI mismatch | Wrong certificate or default virtual host | Connect with the exact name clients use; check server name-based config. |
| Missing intermediate | Works in browsers, fails in strict clients | Serve the full chain; verify with `openssl s_client -showcerts`. |
| ALPN mismatch | Falls back to HTTP/1.1 or fails handshake | Check client and server ALPN lists. |
| HTTP/3 blocked | Slower fallback, no obvious error | Test UDP 443; check Alt-Svc/HTTPS record. |
| TCP retransmits / MTU | Stalls under load or on large responses | Capture both sides; test payload sizes. |
| UDP tunnel stalls | WireGuard or DERP works for pings but large responses hang | Check tunnel MTU, outer headers and PMTUD; compare a direct path with a relayed one. |
| Keepalive/idle timeout | Connection closes after a fixed interval | Compare proxy, server and client idle settings. |
| WebSocket buffered | Upgrade succeeds but messages arrive late or connection closes | Check proxy buffering, upgrade headers and idle timeout. |

When blocked, report which end or version could not be inspected and which access would resolve it.

## Verification and completion criteria

- Versions of client, server and TLS/HTTP stacks are recorded.
- The expected sequence for the hop is stated with the current specification.
- The negotiated parameters (DNS answer, TLS version/cipher/ALPN, HTTP version, upgrade status) are observed, not assumed.
- The first divergent step is named with evidence.
- Any version-dependent claim is marked.
- The same client and name were used before and after any change.
- No secret appears in the report.

Complete when the requester can explain the hop's behaviour from the record, knows which side to change, and knows what remains unverified.

## Related first-party skills

- `networking` — family entry for drawing the path and selecting a child.
- `networking-diagnostics` — when you need packet or reachability evidence for the hop.
- `networking-topology` — when the address, route or NAT changes the answer.
- `reverse-proxy-routing`, `reverse-proxy-security` — proxy-side HTTP and TLS behaviour.
- `linux-networking` and `linux` — host resolver, sockets and interface configuration.
- `security`, `security-secrets` — certificate lifecycle, key handling and exposure.
- `kubernetes-networking` — service, ingress and pod-level protocol behavior.

If a named skill is unavailable, use this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. Protocol behaviour is defined by the standards and the exact implementation version, so a generic external skill cannot supply it. The first-party fallback is this skill and its references; IETF, IANA, MDN and the implementation's documentation remain authoritative.

## Sources

Opened or referenced 2026-12-08. Version context is a discovery target.

- IANA, *Service Name and Transport Protocol Port Number Registry* (2026-11-30): https://www.iana.org/assignments/service-names-port-numbers
- IETF, RFC 1034 and RFC 1035 (DNS), RFC 9460 (SVCB/HTTPS, November 2023): https://www.rfc-editor.org/
- IETF, RFC 9110–9114 (HTTP), RFC 9204 (QPACK): https://httpwg.org/specs/
- IETF, RFC 9846, *TLS 1.3* (July 2026): https://www.rfc-editor.org/rfc/rfc9846.html
- IETF, RFC 6066 (TLS extensions incl. SNI) and RFC 7301 (ALPN): https://www.rfc-editor.org/
- IETF, RFC 9293 (TCP, August 2022): https://www.rfc-editor.org/rfc/rfc9293.html
- IETF, RFC 6455 (WebSocket), RFC 8441 and RFC 9220 (extended CONNECT): https://www.rfc-editor.org/
- IETF, RFC 8484 (DoH), RFC 7858 (DoT), RFC 9250 (DoQ): https://www.rfc-editor.org/
- MDN, *HTTP resources and specifications*: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Resources_and_specifications
- curl, *Download* (8.23.0, 2026-10-14): https://curl.se/download.html
- dig(1), BIND 9.20.31 (2026-11-18): https://man.archlinux.org/man/dig.1
- WireGuard, *Protocol & Cryptography* and *Quick Start*: https://www.wireguard.com/protocol/ and https://www.wireguard.com/quickstart/ — accessed 2026-12-09.
- wg-quick(8), wireguard-tools (tools v1.0.20260223, 2026-02-23 tag): https://git.zx2c4.com/wireguard-tools/about/src/man/wg-quick.8
- Tailscale, *What firewall ports should I open to use Tailscale?* (last validated 2026-02-02): https://tailscale.com/kb/1082/firewall-ports

## Reference map

| File | Load when |
|---|---|
| [DNS](references/dns.md) | You need record types, the resolution path, caching or DNSSEC behaviour. |
| [HTTP and TLS](references/http-and-tls.md) | You need version negotiation, handshake detail, SNI, ALPN or chain validation. |
| [TCP and WebSocket](references/tcp-and-websocket.md) | You need handshake, retransmission, keepalive or upgrade mechanics. |
| [Failure modes](references/failure-modes.md) | A protocol symptom is ambiguous or a version difference is suspected. |
| [Sources](references/sources.md) | You need the current RFC, registry or man page for a claim. |

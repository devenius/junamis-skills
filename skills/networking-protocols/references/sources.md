# Source selection and versions

## When to load this reference

Load this when you need the normative document for a protocol claim or must record which version a fact came from. Open the page before quoting a default, extension or behavior.

## 1. Pick the source by question

| Question | First source | Why |
|---|---|---|
| How must DNS/HTTP/TLS/TCP behave? | The RFC (rfc-editor.org, datatracker.ietf.org) | Normative and versioned. |
| Is this port assigned? | IANA service registry | Authoritative assignment. |
| What does a browser API do? | MDN / WHATWG | Overview and living standard. |
| What does `dig`/`curl`/`ss` do here? | The installed man page and `--help` | Flags differ by version. |
| What is the current release? | Project release page | Avoids stale memory. |
| How does a proxy behave? | Vendor docs for the detected version | Defaults differ. |

## 2. Hierarchy

1. RFC / IANA / WHATWG-W3C standard.
2. Upstream man page and project documentation for the installed version.
3. Vendor documentation and advisories.
4. MDN and curated references for orientation.
5. Secondary guides only for orientation; verify commands against a primary source.

## 3. Version anchors observed 2026-12-08

| Source | Version | Use |
|---|---|---|
| HTTP | RFC 9110 (semantics), 9111 (caching), 9112 (1.1), 9113 (2), 9114 (3), 9204 (QPACK) | Current core specs. |
| TLS 1.3 | RFC 9846 (July 2026), obsoletes RFC 8446 and RFC 5246 | Current TLS 1.3 text. |
| TLS extensions | RFC 6066 (SNI), RFC 7301 (ALPN) | Extension semantics. |
| TCP | RFC 9293 (August 2022) | Base TCP. |
| DNS | RFC 1034/1035; RFC 7766 (TCP); RFC 8484 (DoH); RFC 7858 (DoT); RFC 9250 (DoQ); RFC 9460 (SVCB/HTTPS) | Resolution and transports. |
| WebSocket | RFC 6455; WHATWG WebSockets living standard (2026-11-12); RFC 8441, RFC 9220 | Upgrade and extended CONNECT. |
| QUIC | RFC 9000, 9001, 9002 | HTTP/3 transport. |
| dig | BIND 9.20.31 (Arch, 2026-11-18); 9.20.30 (Debian testing) | Query tool. |
| curl | 8.23.0 (2026-10-14) | HTTP/TLS client. |
| ss | iproute2 7.1.0-1 (testing), 7.2.0 (unstable) | Socket inspection. |
| nginx | 1.30.8 stable, 1.31.10 mainline (2026-11-23) | Proxy context. |
| Caddy | 2.11.9 (2026-11-05) | Proxy context. |
| Traefik | 3.8.1 (2026-12-07) | Proxy context. |
| WireGuard | tools v1.0.20260223 (2026-02-23 tag); kernel module in Linux since 5.6 | UDP transport, encapsulation and MTU. |
| Tailscale firewall ports | Doc last validated 2026-02-02 | DERP (TCP 443), STUN (UDP 3478), direct UDP (41641 default). |

An anchor is a discovery target. `dig -v`, `curl -V`, `ss -V` and the server's version command report what is installed.

## 4. Common ports

Confirm in the IANA registry every time.

| Service | Port | Transport |
|---|---|---|
| HTTP | 80 | TCP |
| HTTPS / HTTP/3 | 443 | TCP / UDP |
| DNS | 53 | TCP, UDP |
| DNS over TLS | 853 | TCP |
| DNS over QUIC | 853 | UDP |
| IMAP | 143 | TCP |
| IMAPS | 993 | TCP |

## 5. Verification checklist

- [ ] The RFC is current (check "Obsoletes/Updates" and errata).
- [ ] The flag exists in the installed tool.
- [ ] The claim is behaviour, not a copied benchmark.
- [ ] The retrieval date accompanies the URL.
- [ ] Version-dependent statements are marked.

## 6. Sources not reviewed here

No live client, server, resolver or proxy was inspected for this skill. Negotiated parameters in a specific deployment remain unverified until observed there.

## Sources

Opened or referenced 2026-12-08.

- IANA, *Service Name and Transport Protocol Port Number Registry*: https://www.iana.org/assignments/service-names-port-numbers
- HTTP Working Group, *HTTP Documentation*: https://httpwg.org/specs/
- IETF, RFC 9846, *TLS 1.3* (July 2026): https://www.rfc-editor.org/rfc/rfc9846.html
- IETF, RFC 8446, *TLS 1.3* (2018, obsoleted by RFC 9846): https://www.rfc-editor.org/info/rfc8446
- IETF, RFC 9293, *TCP* (August 2022): https://www.rfc-editor.org/rfc/rfc9293.html
- IETF, RFC 6455, *WebSocket* (2011): https://www.rfc-editor.org/rfc/rfc6455.html
- WHATWG, *WebSockets Standard* (2026-11-12): https://websockets.spec.whatwg.org/
- IETF, RFC 9460, *SVCB and HTTPS Resource Records* (November 2023): https://www.rfc-editor.org/rfc/rfc9460.html
- MDN, *HTTP resources and specifications*: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Resources_and_specifications
- curl, *Download* (8.23.0, 2026-10-14): https://curl.se/download.html
- dig(1), BIND 9.20.31: https://man.archlinux.org/man/dig.1
- ss(8), iproute2 7.1.0: https://manpages.debian.org/testing/iproute2/ss.8.en.html

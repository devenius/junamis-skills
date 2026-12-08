# Source selection and versions

## When to load this reference

Load this when you need to justify a protocol claim, choose between a standard, a man page and vendor documentation, or record where a fact came from. Always open the page for the detected version before quoting a default, flag or behaviour.

## 1. Pick the source by question

| Question | First source | Why |
|---|---|---|
| What does a protocol require? | The RFC at `rfc-editor.org` / `datatracker.ietf.org` | Normative text and current status. |
| Is a port assigned to this service? | IANA registries | Authoritative assignment, not convention. |
| How does a browser or HTTP feature behave? | MDN | Consistent overview with links to the specs. |
| What does this CLI flag do? | The man page for the installed version | Flags differ between releases. |
| What is the current release? | The project's own release page | Avoids stale memory. |
| What did the vendor change? | Vendor documentation and advisories | Backports differ from upstream. |
| How is Tailscale routing configured? | Tailscale docs for the feature | Product behaviour changes over time. |

## 2. Source hierarchy

1. **Standards (IETF RFCs, IANA registries, WHATWG/W3C living standards)** for normative protocol behaviour.
2. **Man pages and upstream project documentation** for the exact installed tool version.
3. **Vendor documentation and advisories** for a managed product or distribution package.
4. **MDN and similar curated references** for orientation; follow the linked specification for any normative claim.
5. **Secondary guides and blogs** for orientation only. Verify every command and default against a primary source.

Never present a secondary guide as the authority for a default or a security claim.

## 3. Version anchors observed on 2026-12-08

| Source | Version observed | Use |
|---|---|---|
| IANA port registry | last updated 2026-11-30 | Service/port assignment. |
| IETF HTTP specs | RFC 9110–9114 (2022), RFC 9204 | Semantics and HTTP/1.1, /2, /3. |
| TLS 1.3 | RFC 9846 (July 2026), obsoletes RFC 8446 and RFC 5246 | Current normative TLS 1.3 text. |
| TCP | RFC 9293 (August 2022) | TCP behaviour. |
| WebSocket | RFC 6455 (2011); WHATWG living standard (2026-11-12) | Wire protocol and browser API. |
| SVCB/HTTPS records | RFC 9460 (November 2023) | Service binding in DNS. |
| dig | BIND 9.20.31 (Arch, 2026-11-18); 9.20.30 in Debian testing | Query tool. |
| ss | iproute2 7.1.0-1 (Debian testing), 7.2.0 (unstable) | Socket inspection. |
| curl | 8.23.0 (2026-10-14) | HTTP/TLS client. |
| tcpdump / libpcap | 4.99.7 (2026-09-21) / 1.11.1 (2026-11-24) | Packet capture. |
| nginx | 1.30.8 stable, 1.31.10 mainline (2026-11-23) | Proxy/edge context (owned by `reverse-proxy*`). |
| Caddy | 2.11.9 (2026-11-05) | Proxy/edge context. |
| Traefik | 3.8.1 (2026-12-07) | Proxy/edge context. |
| Tailscale docs | subnet routers 2026-09-29; exit nodes 2026-10-08 | Mesh/subnet behaviour. |

A version anchor is a discovery target, not an assumption. `dig -v`, `curl -V`, `ss -V`, `tcpdump --version` and the product's own version command report what is actually installed.

## 4. Ports worth knowing

Always confirm in the IANA registry rather than trusting memory.

| Service | Port | Transport |
|---|---|---|
| HTTP | 80 | TCP (also registered for UDP and SCTP) |
| HTTPS | 443 | TCP (also UDP for HTTP/3, SCTP) |
| DNS | 53 | TCP and UDP |
| DNS over TLS | 853 | TCP |
| DNS over QUIC | 853 | UDP |
| SMTP submission | 587 | TCP |
| IMAP over TLS | 993 | TCP |

A port being assigned says nothing about whether traffic on it is legitimate. Firewall policy is a separate decision.

## 5. Verification checklist

- [ ] The page is for the detected product and version, not "latest" by default.
- [ ] The RFC status is current (obsoleted or updated documents are noted).
- [ ] The flag or default exists in the installed tool (`--help`, man page).
- [ ] The claim is about behaviour, not a benchmark copied from another environment.
- [ ] The retrieval date is recorded with the URL.
- [ ] A vendor advisory claim names the fixed version.

## 6. Sources not reviewed here

No packet capture, resolver, proxy or mesh environment was inspected for this family entry point. Version-specific claims about a specific deployment remain unverified until checked on that deployment.

## Sources

Opened or referenced 2026-12-08.

- IANA, *Service Name and Transport Protocol Port Number Registry* (2026-11-30): https://www.iana.org/assignments/service-names-port-numbers
- HTTP Working Group, *HTTP Documentation*: https://httpwg.org/specs/
- IETF, RFC 9846, *TLS 1.3* (July 2026): https://www.rfc-editor.org/rfc/rfc9846.html
- IETF, RFC 8446, *TLS 1.3* (August 2018, obsoleted by RFC 9846): https://www.rfc-editor.org/info/rfc8446
- IETF, RFC 9293, *TCP* (August 2022): https://www.rfc-editor.org/rfc/rfc9293.html
- IETF, RFC 6455, *The WebSocket Protocol* (December 2011): https://www.rfc-editor.org/rfc/rfc6455.html
- WHATWG, *WebSockets Standard* (living, 2026-11-12): https://websockets.spec.whatwg.org/
- IETF, RFC 9460, *SVCB and HTTPS Resource Records* (November 2023): https://www.rfc-editor.org/rfc/rfc9460.html
- MDN, *HTTP resources and specifications*: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Resources_and_specifications
- Tailscale, *Subnet routers* (2026-09-29): https://tailscale.com/docs/features/subnet-routers
- tcpdump.org (tcpdump 4.99.7, libpcap 1.11.1): https://www.tcpdump.org/
- curl, *Download* (8.23.0, 2026-10-14): https://curl.se/download.html
- nginx, *Latest News* (1.30.8 / 1.31.10): https://nginx.org/

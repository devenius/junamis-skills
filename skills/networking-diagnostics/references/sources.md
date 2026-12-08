# Source selection and versions

## When to load this reference

Load this when you need the installed tool's man page, the registry behind a port, or the RFC behind a protocol behaviour during diagnosis.

## 1. Pick the source by question

| Question | First source | Why |
|---|---|---|
| What does this `dig`/`curl`/`ss`/`tcpdump` flag do? | The man page for the installed version, then `--help` | Flags differ by release. |
| Is this port assigned? | IANA service registry | Assignment, not convention. |
| What do TCP flags or states mean? | RFC 9293 and the implementation's man page | Normative plus observed output. |
| What does a TLS error mean? | RFC 9846 and the TLS library's documentation | Current spec plus error text. |
| What filter syntax does tcpdump accept? | `pcap-filter(7)` for the installed libpcap | Extensions vary. |
| How do nftables/iptables behave? | netfilter project docs and the man pages | Rule semantics are exact. |
| What is the current release? | Project release page | Avoids stale memory. |

## 2. Hierarchy

1. Man page for the installed tool.
2. RFC / IANA for protocol and port semantics.
3. Upstream project documentation (netfilter, tcpdump.org, curl, ISC BIND).
4. Vendor/distribution docs for packaged versions.
5. Secondary guides for orientation only; verify commands before running.

## 3. Version anchors observed 2026-12-08

| Tool / source | Version | Use |
|---|---|---|
| dig | BIND 9.20.31 (Arch, 2026-11-18); 9.20.30 (Debian testing) | DNS queries. |
| ss | iproute2 7.1.0-1 (testing), 7.2.0 (unstable) | Socket state. |
| curl | 8.23.0 (2026-10-14) | HTTP/TLS checks. |
| tcpdump | 4.99.7 (2026-09-21) | Packet capture. |
| libpcap | 1.11.1 (2026-11-24) | Capture library and filter syntax. |
| mtr | bitwizard mtr, man page observed | Path/loss. |
| TLS 1.3 | RFC 9846 (July 2026) | Handshake semantics. |
| TCP | RFC 9293 (August 2022) | Base TCP. |
| IANA ports | Registry last updated 2026-11-30 | Port assignment. |

An anchor is a discovery target: run `dig -v`, `curl -V`, `ss -V`, `tcpdump --version` (or `-h`) before relying on a flag.

## 4. Distribution differences

- Man pages and available options depend on the package build and version.
- Container images often omit `dig`, `mtr`, `tcpdump` or `ss`; install only with the owner's approval, and prefer what is already present.
- `tcpdump` in a container needs the right namespace and capabilities.
- `ss -p` needs privilege to see other users' processes.

## 5. Verification checklist

- [ ] The flag exists in the installed version (`--help` or man page).
- [ ] The port is confirmed in the registry.
- [ ] The RFC is current (check obsoletes/updates).
- [ ] The claim names the vantage point and environment.
- [ ] The retrieval date accompanies the URL.

## 6. Sources not reviewed here

No live packet capture, resolver, firewall or proxy was inspected for this skill. Tool output in a specific environment remains unverified until run there.

## Sources

Opened or referenced 2026-12-08.

- dig(1), BIND 9.20.31: https://man.archlinux.org/man/dig.1
- dig(1), bind9-dnsutils 9.20.30 (Debian testing): https://manpages.debian.org/testing/bind9-dnsutils/dig.1.en.html
- ss(8), iproute2 7.1.0: https://manpages.debian.org/testing/iproute2/ss.8.en.html
- curl, *Download* (8.23.0, 2026-10-14): https://curl.se/download.html
- tcpdump.org (tcpdump 4.99.7, libpcap 1.11.1): https://www.tcpdump.org/
- mtr(8): https://linux.die.net/man/8/mtr
- IANA, *Service Name and Transport Protocol Port Number Registry*: https://www.iana.org/assignments/service-names-port-numbers
- IETF, RFC 9293, *TCP*: https://www.rfc-editor.org/rfc/rfc9293.html
- IETF, RFC 9846, *TLS 1.3*: https://www.rfc-editor.org/rfc/rfc9846.html
- netfilter project documentation: https://netfilter.org/documentation/

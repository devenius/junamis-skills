# Source selection for Linux networking

## When to load this reference

Load when you need to choose an authoritative source for a version-dependent claim, check whether a syntax or default is verified, or write a report that cites network behaviour. It is a selection guide, not a duplicate of the skill's source list.

## Selection order

1. The manual page installed on the target (`man 8 nft`, `man 8 ip-route`, `man 5 resolv.conf`) — it matches the installed version.
2. The upstream project documentation for the detected release (nftables wiki, firewalld documentation, systemd manual, iproute2).
3. The distribution's administration guide for that release (Debian, Red Hat, Ubuntu, SUSE) for packaging, defaults and service ownership.
4. The kernel documentation for the running kernel line for sysctl names, conntrack behaviour and namespace semantics.
5. Vendor or cloud documentation only for the provider layer; never for host rule syntax.

## Which source answers which question

| Question | Primary source | Do not rely on |
|---|---|---|
| nft rule syntax, sets, maps, verdicts | `nft(8)` for the installed version; nftables wiki | Blog posts, copied rulesets |
| `nft -c` behaviour | `nft(8)` option description | Assumption that check means reachable |
| firewalld zones, runtime vs permanent | firewalld manual pages and `firewall-cmd` docs | A single `--list-all` output |
| iptables versus nft backend | `iptables --version`, distribution docs | The presence of an `iptables` binary |
| Route selection and policy tables | `ip-route(8)`; `ip-rule(8)` | `route -n` output alone |
| Socket states and filters | `ss(8)` | `netstat` habits |
| Resolver keywords and search behaviour | `resolv.conf(5)` | A single `/etc/resolv.conf` sample |
| systemd-resolved ownership and cache | systemd manual for the installed version | Assuming the file is authoritative |
| Conntrack limits and timeouts | kernel documentation and `/proc/sys/net/netfilter/*` | A copied `sysctl` value |
| Packet capture filters | `pcap-filter(7)` and `tcpdump(8)` | Untested filter expressions |
| Distribution service names and paths | Distribution guide for the detected release | Another distribution's paths |

## Version boundaries to record

| Component | Record | Why it changes the advice |
|---|---|---|
| Distribution and release | `/etc/os-release` | Package names, defaults, service ownership |
| Kernel | `uname -r` | nft features, conntrack sysctls, namespace behaviour |
| iproute2 | `ip -V` | Output columns and supported subcommands |
| nftables | `nft --version` | Syntax, set/map features, check-mode coverage |
| firewalld | `firewall-cmd --version` | Zone and rich-rule behaviour, reload semantics |
| systemd | `systemctl --version` | resolved, networkd and socket-unit behaviour |
| iptables | `iptables --version` | `nf_tables` versus `legacy` backend |
| tcpdump/libpcap | `tcpdump --version` | Filter syntax and capture options |

## Claim discipline

- **Verified:** the command was run on the named host and the output is recorded. Cite host, namespace, timestamp.
- **Documented:** the behaviour is stated in the installed manual or upstream documentation for the detected version. Cite the page and retrieval date.
- **Inferred:** the behaviour is expected from architecture but not observed. Label it and say what would confirm it.
- **Unknown:** the component could not be inspected. Say so; do not fill the gap with a default.

Never present an inferred default as the installed default. Never describe a rule as applied when only the file was written.

## Retrieval register

Pages below were opened on 2026-12-08 during this skill's authoring. The register records what each page supports, not a claim that the page is current forever.

| Source | Supports | Note |
|---|---|---|
| `ip-route(8)` at man7.org | Route tables, `ip route get`, route types | Rendering generated 2026-09-09 |
| `ip-link(8)` at man7.org | Interface, MTU, namespace attributes | Same rendering |
| `ss(8)` at man7.org | Socket states, filters, timers | Same rendering |
| `resolv.conf(5)` at man7.org | Resolver keywords and search behaviour | Same rendering |
| systemd-resolved manual | Stub resolver, per-link DNS, cache | Page reports systemd 262 |
| `nft(8)` at netfilter.org | Rule syntax, `-c`, handles | Man page updated 2026-07-02 |
| nftables wiki quick reference | Tables, chains, matches | Living wiki; verify syntax on host |
| nftables wiki NAT page | NAT chain type and first-packet binding | Living wiki |
| firewalld manual pages | Zones, services, rich rules, runtime/permanent | Verify installed firewalld version |
| Kernel conntrack sysctl docs | Count, max and timeout variables | Tree reported 7.4.0-rc6; anchor stable is 7.3.8 |
| `tcpdump(8)` | Capture filters, snaplen, output | Verify installed libpcap |

The kernel documentation tree reported 7.4.0-rc6 at retrieval while the reference version anchor is stable 7.3.8. Confirm sysctl names and defaults on the installed kernel before quoting them.

## What was not verified

- No firewall rule was loaded, no service reloaded and no packet capture executed for this skill.
- Distribution-specific defaults (zone names, resolver ownership, service unit names) were not tested on a live host.
- IPv6 mapped-address behaviour depends on the kernel and the application's socket options and must be checked per host.

## Sources

Opened 2026-12-08.

- `ip-route(8)`: https://man7.org/linux/man-pages/man8/ip-route.8.html
- `ss(8)`: https://man7.org/linux/man-pages/man8/ss.8.html
- `resolv.conf(5)`: https://man7.org/linux/man-pages/man5/resolv.conf.5.html
- `systemd-resolved.service` (systemd 262): https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html
- `nft(8)` (updated 2026-07-02): https://netfilter.org/projects/nftables/manpage.html
- nftables wiki: https://wiki.nftables.org/
- firewalld manual pages: https://firewalld.org/documentation/man-pages/
- Netfilter conntrack sysctl: https://docs.kernel.org/networking/nf_conntrack-sysctl.html
- `tcpdump(8)`: https://man7.org/linux/man-pages/man8/tcpdump.8.html

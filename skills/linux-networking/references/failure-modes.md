# Networking failure modes and recovery

## When to load this reference

Load when a network change went wrong, access is at risk, or the symptom matches a known trap: lockout, rule-order error, MTU black hole, resolver confusion, namespace mismatch or capture exposure. Each entry gives the signature, the confirming evidence and the recovery order.

## Recovery principles

1. Restore access before diagnosing. A host you cannot reach cannot be debugged.
2. Prefer the automatic revert or saved ruleset over improvised commands.
3. Change one thing at a time and re-probe from the same source.
4. Never widen exposure or disable a control to shorten the incident.
5. Record what was restored and what remains unverified.

## Failure table

| Failure | Signature | Confirm with | Recovery |
|---|---|---|---|
| Remote lockout | SSH stops answering immediately after a firewall, route or interface change | Console or serial shows the host alive; local `ss` shows sshd listening | Let the timed revert fire or restore `before.nft` from console; confirm the management rule; re-plan with a proven second path |
| Firewall order error | Intended deny is ineffective, or an allowed flow is dropped | `nft -a list ruleset`; counter on the wrong rule increments | Move or add the specific rule; keep established/related acceptance; re-test allowed and denied paths |
| Default-policy mistake | Everything not explicitly allowed fails, including DNS and health checks | Chain policy and per-rule counters | Add the missing narrow allows (loopback, established, DNS, monitoring); do not switch to accept |
| Wrong backend | Rule is present but traffic is unaffected | Compare `nft list ruleset`, `firewall-cmd --list-all`, `iptables-save` | Edit the owning backend; remove shadow duplicate rules |
| Wrong family | IPv4 works, IPv6 fails, or the reverse | `ss -6 -lntup`; `ip -6 route`; `nft` family | Add the missing family rule or listener; state the gap if IPv6 is intentionally unsupported |
| Resolver ownership | `/etc/resolv.conf` edit has no effect or is reverted | Symlink target, `resolvectl status`, NetworkManager state | Change the owning service's configuration, restart it, flush cache, re-test `getent` and the application |
| Search-domain leak | A short name reaches an unrelated host | `getent ahosts shortname`; `resolvectl query`; resolver logs | Use fully qualified names; correct search/`ndots`; flush negative cache |
| Negative caching | A fixed record still fails for minutes | Query the authoritative server directly, then the local resolver | Flush the cache through the owner; confirm TTL and the answer source |
| MTU black hole | Ping and small requests work; large responses hang or reset | `ping -M do -s <size>`; `tracepath`; capture shows retransmission or ICMP too-big | Correct tunnel/interface MTU or MSS clamping at the right hop; retest with real payload |
| Asymmetric routing | Request arrives, reply leaves by another path and is dropped | `ip route get <src> from <dst>`; capture on both interfaces | Fix the reverse route or policy rule; check rp_filter; do not disable filtering as a fix |
| Namespace mismatch | Host has no listener, workload works; or the reverse | `/proc/<pid>/ns/net`; `ip netns exec`; `nsenter` | Repeat every probe inside the correct namespace; fix the published port or bind |
| Conntrack exhaustion | Intermittent drops under load; `nf_conntrack_count` near max | `conntrack -S`; count and max; flow churn | Reduce churn or add capacity; tune only with measured evidence; preserve established flows |
| NAT reload drop | Established sessions die after a ruleset reload | Conntrack table emptied or flow missing | Restore state where possible; use a reload path that preserves conntrack; notify session owners |
| Ephemeral port exhaustion | Connect failures to many destinations under churn | `ss -s`; `TIME-WAIT` count; port range | Connection reuse/pooling or more source addresses; avoid global timeout reduction |
| Backlog overflow | Client timeouts while the process is alive | Listener `Recv-Q`/`Send-Q`; `ss -s`; app accept loop | Fix the accept loop or raise the listen backlog and `somaxconn` within measured limits |
| Duplicate address | Intermittent connectivity, ARP conflicts | `ip -br addr`; ARP/neighbour table; switch or hypervisor logs | Remove the duplicate; check DHCP and static assignment |
| Capture exposure | A pcap holds credentials or personal data | File contents and permissions | Restrict access, delete after diagnosis, report metadata only |

## Lockout drill

Before any remote firewall, SSH or route change:

```text
[ ] Second independent SSH session open and verified
[ ] Console, serial or provider out-of-band console reachable
[ ] Current ruleset and SSH configuration saved with a timestamp
[ ] Revert command written down, not remembered
[ ] Timed revert armed or an operator ready, with a stated window
[ ] The exact rule or setting permitting the current session identified
[ ] Change approved by the owner, with a maintenance window
```

If any box is unchecked, the change is not ready. Choose a read-only step or reschedule.

## Ordering errors in detail

A ruleset is a program, not a set. Common structures that fail:

```text
# Wrong: broad accept before the deny
tcp dport 8080 accept
ip saddr 203.0.113.0/24 tcp dport 8080 drop

# Right: specific decision first, or one rule with the condition
ip saddr 203.0.113.0/24 tcp dport 8080 drop
tcp dport 8080 accept
```

Also check:

- A `jump` to a chain that ends without a verdict returns to the caller and continues.
- `accept` in an input chain does not bypass a later drop in a different base chain at a later hook.
- A rule with `ct state established` placed after a drop never sees established traffic.
- A reject rule can produce `Connection refused`, which looks like "no listener" to the client.

## Resolver failure detail

| Symptom | First check | Do not |
|---|---|---|
| Works with IP, fails with name | `getent hosts`, resolver owner | Edit `/etc/hosts` as a permanent fix |
| Works in shell, fails in application | Application resolver library and config; container `resolv.conf` | Assume the app uses glibc |
| One name wrong, others right | Search order, split DNS, stale cache | Flush everything before reading the answer |
| Slow first request, fast later | Timeout to a dead nameserver, negative cache | Add more nameservers without checking reachability |
| IPv6 address returned but unreachable | AAAA and IPv6 route, client preference | Remove AAAA records as a shortcut |

## MTU failure detail

- Encapsulation (VXLAN, GRE, WireGuard, PPPoE) reduces the usable MTU.
- IPv4 can fragment if DF is clear; IPv6 relies on path MTU discovery.
- A working `ping` of 56 bytes says nothing about a 1400-byte response.
- Fix at the tunnel or overlay, or clamp MSS at the correct border. Lowering the physical interface MTU affects every path.
- After a fix, test a large response and a TLS handshake, not just ICMP.

## Reporting a failure

State:

- What was changed, by whom, and when.
- What broke, from which source and namespace.
- What was restored and the evidence it worked.
- What remains degraded or unverified.
- The follow-up change that prevents recurrence.

Never report an unrun revert or probe as successful. If access was restored by someone else, say so and do not claim the step.

## Sources

Opened 2026-12-08.

- `nft(8)`, nftables man page updated 2026-07-02: rule evaluation, handles and check mode. https://netfilter.org/projects/nftables/manpage.html
- `ip-route(8)`, iproute2 man-pages: route types including `unreachable`, `blackhole` and `prohibit`. https://man7.org/linux/man-pages/man8/ip-route.8.html
- `ss(8)`, iproute2 man-pages: socket states, queues, timers and summary. https://man7.org/linux/man-pages/man8/ss.8.html
- `systemd-resolved.service`, systemd 262 manual: resolver ownership, cache and per-link configuration. https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html
- Netfilter conntrack sysctl, Linux kernel documentation (tree reported 7.4.0-rc6): table pressure and timeouts. https://docs.kernel.org/networking/nf_conntrack-sysctl.html

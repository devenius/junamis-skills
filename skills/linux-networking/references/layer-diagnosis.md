# Layer diagnosis from link to application

## When to load this reference

Load when a connection fails and the failing layer is unknown, or when a proposed fix must be justified by evidence. This reference gives the ordered checks, the command for each layer, the evidence to keep, and the rule for when to stop descending.

Do not load it for a known single-layer question (for example "what does this nft rule do"); use [firewall and NAT](firewall-and-nat.md) instead.

## The invariant

Record this tuple before running anything:

```text
source address + source namespace -> destination address : port / protocol
observed error class (refused | timeout | reset | wrong address | works locally)
first occurrence, last known good, recent change
```

Without a named source and namespace, a probe is not reproducible and the result is not evidence.

## Ordered checks

| # | Layer | Command | Pass evidence | Stop if |
|---|---|---|---|---|
| 1 | Link | `ip -br link`; `ethtool <dev>` | Interface `UP`, carrier present, expected MTU, no error/drop growth | Interface down, no carrier, MTU wrong |
| 2 | Address | `ip -br addr`; `ip -6 addr` | Expected address present with correct scope and prefix | Address missing, duplicate, or only link-local |
| 3 | Route | `ip route get <dst> from <src>`; `ip rule show`; `ip -6 route get` | Expected egress device, source and gateway | `unreachable`, wrong table, wrong device, no route |
| 4 | Name | `getent ahosts <name>`; `resolvectl query <name>`; `dig <name> A`; `dig <name> AAAA` | Same addresses the application would use | NXDOMAIN, wrong address, inconsistent A/AAAA |
| 5 | Listener | `ss -lntup`; `ss -lunp`; `ss -x -p` | Listener on the expected address, port, protocol and namespace | No listener, loopback-only, wrong family, wrong namespace |
| 6 | Firewall | `nft list ruleset`; `firewall-cmd --list-all`; `iptables-save` | A matching accept rule reached in order; policy understood | Drop/reject reached first, wrong zone or table |
| 7 | Conntrack/NAT | `conntrack -L`; `cat /proc/sys/net/netfilter/nf_conntrack_count`; `nf_conntrack_max` | Flow present and translated as intended; table below limit | No flow, wrong NAT, table full |
| 8 | Transport | `ss -ti`; `tcpdump -ni any ...`; MTU probe | Handshake completes; no unexpected RST or retransmit storm | RST, repeated retransmit, ICMP fragmentation needed |
| 9 | TLS/application | Client `-v`, service log, HTTP status | Expected protocol stage reached | Handshake or application error; hand off |

Stop at the first failing layer. A later layer can still be broken, but fixing it first hides the real fault and produces unverifiable changes.

## Command detail

### Link and address

```bash
ip -br link
ip -br addr
ip -s link show <dev>        # counters: errors, dropped, overrun
ethtool <dev>                # speed, duplex, link detected
ethtool -S <dev>             # driver counters, names vary by driver
```

`state UP` means administratively up. `LOWER_UP` or `link detected: yes` is closer to "carrier present". Neither proves reachability.

### Route and policy

```bash
ip route show table all
ip rule show
ip route get 203.0.113.10 from 192.0.2.10
ip route get 203.0.113.10 from 192.0.2.10 ipproto tcp sport 45000 dport 443
ip -6 route get 2001:db8::10 from 2001:db8::20
```

`ip route get` asks the kernel to resolve the path, including policy rules and VRF. Compare its answer with `ip route show`; a disagreement is itself the finding.

Decision rules:

- No route and no default: link-scope problem or missing gateway.
- Route via an unexpected device: policy rule, metric or VRF leak.
- Route present but `unreachable`/`prohibit`: explicit reject route; find its owner before deleting it.
- Asymmetric paths: the reply may leave by a different interface; check the reverse direction and any rp_filter setting.

### Listener

```bash
ss -lntup
ss -lunp
ss -x -p
ss -s
ss -tan state time-wait | wc -l
```

Interpretation:

| Output | Meaning |
|---|---|
| `127.0.0.1:8080` | Local only; remote clients cannot connect |
| `[::]:8080` with `IPV6_V6ONLY=0` | May accept IPv4-mapped connections; verify, do not assume |
| `0.0.0.0:8080` | All IPv4 addresses; not IPv6 unless a separate socket exists |
| `Recv-Q` non-zero on a listening socket | Current accept queue of unaccepted connections |
| `Send-Q` on a listening socket | Configured listen backlog limit, not a saturation signal |
| `Recv-Q` approaching or reaching `Send-Q` on a listener | Accept queue near or at the backlog; new connections may be dropped. Verify `net.core.somaxconn` and the application's `listen()` backlog |
| No entry in the host namespace | Listener may live in a container or netns |

### Namespace

```bash
ip netns list
ip netns exec <ns> ss -lntup
nsenter -t <pid> -n ss -lntup
nsenter -t <pid> -n ip route get <dst>
```

The host view and the workload view are different networks. Confirm which one owns the listener, then run every later probe in that same namespace.

### Packet evidence

```bash
tcpdump -ni any -c 50 -s 96 'host 192.0.2.10 and tcp port 8080'
tcpdump -ni <dev> -c 20 'icmp or icmp6'
```

Capture the minimum: one host pair, one port, bounded count and snaplen. `-s 96` keeps headers while limiting payload. Treat any capture as sensitive; restrict permissions and delete it after diagnosis.

What the capture can show:

- SYN sent, no SYN-ACK: drop, route or upstream problem.
- SYN, RST: reject rule or no listener at the destination.
- Repeated retransmission of the same segment: loss or MTU.
- ICMP `fragmentation needed` / packet too big: MTU problem.
- Clean handshake then application error: not a network-layer fault.

## MTU and fragmentation

Small probes (`ping`) pass while bulk transfer stalls is the classic signature.

```bash
ip link show <dev>                  # current MTU
ping -M do -s 1472 <dst>            # IPv4, 1500-byte path, DF set
ping -6 -s 1452 <dst>               # IPv6, 1500-byte path; routers do not fragment
tracepath <dst>                     # path MTU discovery, no root needed
```

The payload size that fails identifies the path MTU. Do not lower an interface MTU blindly; fix the tunnel, overlay or MSS clamping at the correct point. IPv6 has no router fragmentation, so an MTU fault there is harder and more common.

## Evidence sheet

Keep, per layer: command, timestamp, host, namespace, output excerpt, and interpretation. A verdict without the command that produced it cannot be reviewed or repeated.

| Field | Example |
|---|---|
| Host / namespace | `web-01` / host netns |
| Tuple | `192.0.2.10:45000 -> 198.51.100.20:8080/tcp` |
| Error class | timeout, 5 s |
| Layer verdict | firewall drop in `inet filter input` |
| Rule evidence | handle 12, `ip saddr 192.0.2.0/24 tcp dport 8080 accept`, counter 0 |
| Counter delta | input chain drop counter +37 during probe |
| Untested | IPv6 path from second subnet |

## Hand-off rules

- Link, address, route, socket, firewall and conntrack are this skill's layers.
- A unit that will not start, a permission denial or an OOM kill belongs to `linux-system`.
- A TLS chain, certificate or protocol-policy question belongs to the owning TLS skill, not here.
- A cloud security group, load balancer or cross-host route belongs to `cloud`; `networking` (planned) covers deeper topology. Record the host-side evidence and hand off.
- A pod, Service or Ingress fault belongs to the Kubernetes guidance; node-level evidence stays here.

## Sources

Opened 2026-12-08.

- `ip-route(8)` and `ip-link(8)`, iproute2 man-pages: route resolution, policy tables, interface attributes. https://man7.org/linux/man-pages/man8/ip-route.8.html
- `ss(8)`, iproute2 man-pages: socket states, filters, timers and memory. https://man7.org/linux/man-pages/man8/ss.8.html
- `tcpdump(8)`, tcpdump manual: capture filters, snaplen and file output. https://man7.org/linux/man-pages/man8/tcpdump.8.html
- Netfilter conntrack sysctl, Linux kernel documentation (tree reported 7.4.0-rc6): table count, maximum and timeouts. https://docs.kernel.org/networking/nf_conntrack-sysctl.html

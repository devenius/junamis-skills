# Topology failure modes

## When to load this reference

Load this when reachability differs by location, when a route or firewall change is proposed, or when "private" and "isolated" claims need testing.

## 1. The classic patterns

| Pattern | Signature | Cause | Recovery |
|---|---|---|---|
| Overlap | Works from one VPN peer, not another | Same CIDR in two networks | Renumber, or use deliberate more-specific routes and document. |
| One-way route | Connect succeeds, data stalls | Missing return route or asymmetric NAT | Add return route; align NAT/firewall state. |
| Gateway not forwarding | Route present, no packets beyond | `ip_forward=0` or forward-drop firewall | Enable forwarding with owner approval; allow the specific flow. |
| DNS/overlay mismatch | Name resolves to 100.x but client is not on tailnet | MagicDNS answer outside overlay | Use split DNS or an address the client can reach. |
| Proxy header trust | Backend logs the proxy IP, or a spoofed client IP | Forwarded headers trusted from untrusted hop | Define trusted proxies; strip at the edge. |
| MTU on tunnel | Small requests work, large hang over VPN | Encapsulation overhead, PMTUD blocked | Lower tunnel MTU or fix ICMP path. |
| Hairpin gap | Public name fails from inside | NAT loopback unsupported | Split DNS or internal LB. |
| Stale route | Traffic goes to an old gateway after a change | Static route or cloud route table | Remove the stale entry; verify with `ip route get`. |
| IPv6 gap | Firewall allows IPv4 only | Policy not mirrored | Mirror rules or disable IPv6 deliberately. |

## 2. Diagnose before changing

Read-only order:

1. From the source: `ip addr`, `ip route get <dest>`, `resolvectl query <name>` (or `dig`).
2. From the gateway: forwarding state, routes, firewall counters, NAT state.
3. From the destination: `ss -lntp`, host firewall, bind address.
4. Capture on both sides if the above disagree.

A route in a table is a claim; `ip route get` and a capture are evidence.

## 3. Unsafe changes

Route, firewall, VPN and DNS changes can cut access. Before any:

- Save current configuration.
- Write the exact reversal.
- Keep an independent session open (console, serial, second VPN path, provider console).
- Agree a timed rollback.
- Get explicit confirmation from the owner.
- Change one thing at a time.

Never widen a range to `0.0.0.0/0`, disable a firewall, or advertise a default route as a shortcut.

## 4. Mesh-specific traps

- Advertising a subnet route does not approve it; approval does not grant ACL permission.
- An exit node changes internet egress for the device; check policy and DNS.
- Subnet routers need forwarding and a firewall that allows the forwarded traffic.
- Overlapping advertised prefixes resolve by longest match; this may be intentional or a surprise.
- A compromised subnet router reaches everything it advertises.

## 5. Private-claim failures

- Public wildcard DNS matches the "private" name.
- A public load balancer fronts the private backend.
- The process binds `0.0.0.0` on a multi-homed host.
- The gateway allows the whole overlay, not a principal.
- Management plane shares the workload subnet.

## 6. Change record template

```text
Environment / zones:
Change:
Reason:
Current state (saved where):
Rollback (exact command):
Second access path:
Owner who approved:
Verification (from which zones):
Result:
Unverified / remaining risk:
```

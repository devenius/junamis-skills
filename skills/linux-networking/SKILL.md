---
name: linux-networking
description: "Diagnose the Linux host network data plane from link to application: interfaces, addresses, routes, the resolver path, listening sockets, nftables/firewalld rules, conntrack, NAT, namespaces and MTU. Use when a connection is refused, times out, resets or resolves to the wrong address, or when a firewall or access change risks cutting off the only session."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: linux
  category: infrastructure-devops
  kind: capability
---

# Linux networking

## Purpose and activation

Establish, with evidence, which layer of one host's network path is failing, and prepare the smallest reviewable change that fixes it without severing management access. The deliverable is a named source, destination, port, protocol and namespace; the failing layer with its evidence; the ordered ruleset and listener state; a validated change plus rollback; and an explicit list of what was not tested.

Activate this skill when:

- A process is listening but clients cannot connect, and the cause could be bind address, route, firewall, conntrack or DNS.
- One internal name resolves correctly and another does not; search domains, `ndots` or a cached answer are suspected.
- A default-deny firewall or NAT rule must be designed, validated and rolled back safely.
- Connections reset or hang intermittently and packets, retransmissions or MTU need inspection.
- A container, VM or network namespace reaches the network differently from its host.
- A ruleset or resolver change is proposed and the current management path must be preserved.

## When not to use

- **The process, unit, permission or cgroup is the fault.** Use `linux-system`; a unit that exits or cannot read its config is not a network-layer problem.
- **SSH policy, user access or host hardening is the task.** Use `linux-security`; this skill only reports whether a port is reachable.
- **Routing, DNS, TLS or load balancing across hosts is the design question.** Use `networking` (planned) for topology and `networking-diagnostics` (planned) for end-to-end method.
- **Cloud security groups, network ACLs, NAT gateways or private endpoints are the boundary.** Use `cloud` (planned); only the guest's own stack is in scope here.
- **A Kubernetes Service, Ingress, NetworkPolicy or CNI is the failing component.** Use the Kubernetes networking guidance; use this skill only to gather node-level evidence.
- **A container bridge, published port or Compose network is the fault.** Use `docker-compose` or `docker`; the host view here is supporting evidence.
- **TLS certificate issuance, chain building or renewal is requested.** That lifecycle is out of scope; this skill stops at the TCP/TLS handshake boundary.
- **Traffic generation, scanning or exploitation against a third party is requested.** Refuse; diagnosis is limited to systems the requester owns or is authorised to test.

## Project discovery

Record evidence before proposing a change. Do not assume a tool, backend or default.

| Area | Collect |
|---|---|
| Host | Distribution and release, kernel release, init system, virtualization or cloud platform, host role. |
| Versions | `ip -V`, `ss -V`, `nft --version`, `firewall-cmd --version`, `ufw --version`, `systemctl --version`, `tcpdump --version`, conntrack tool version. |
| Interfaces | `ip -br link`, `ip -br addr`, MTU, operstate, bonding/bridge/VLAN membership, `ethtool` driver and offloads. |
| Addresses and routes | `ip route show table all`, `ip -6 route show table all`, `ip rule show`, default gateways, VRF and namespace context. |
| Namespaces | `ip netns list`, container runtime, `nsenter` or `ip netns exec` availability; which namespace owns the listener. |
| Resolver | `/etc/resolv.conf` ownership, `resolvectl status` if systemd-resolved is active, `nsswitch.conf` hosts line, search domains and `ndots`. |
| Firewall | Effective backend: `nft list ruleset`, `firewall-cmd --state`, `ufw status verbose` (and `ufw show raw` where relevant), `iptables-save`/`ip6tables-save` when nft compatibility is in use. Record default policy. |
| Sockets | `ss -lntup`, `ss -lunp`, `ss -x -p`, socket states, bind addresses, backlog and owning process. |
| Access path | Current session, a second independent session, console or serial, out-of-band management, and who may approve the change. |
| Acceptance | The exact probe, source, destination, port, protocol and namespace that must succeed, and the owner who accepts the residual risk. |

If a namespace, resolver or backend cannot be inspected, say so and mark that layer unverified rather than inferring it.

## Workflow

1. **Freeze the symptom.** Write the failing tuple: source address and namespace, destination address, port, protocol, and whether it is refused, timed out, reset or resolved wrongly. Note when it started and what changed.
2. **Probe the real thing.** `ping` proves only ICMP. Test the actual TCP or UDP port from the named source with a tool that reports the error, and record the exact command and timestamp. A probe from a different network or namespace is not equivalent.
3. **Walk the layers in order.** Stop at the first layer that fails and keep its output. Later layers cannot be convicted while an earlier one is broken.

   | Order | Layer | Primary evidence |
   |---|---|---|
   | 1 | Link | `ip -br link`, carrier/operstate, interface counters, `ethtool` |
   | 2 | Address | `ip -br addr`, duplicate or missing address, scope |
   | 3 | Route | `ip route get <dst> from <src>`, `ip rule`, table and VRF |
   | 4 | Name resolution | `getent ahosts`, `resolvectl query`, `dig`, resolver config and cache |
   | 5 | Listener | `ss -lntup`, bind address, namespace, protocol, backlog, socket state |
   | 6 | Firewall | full ordered ruleset, default policy, counters, zone and family |
   | 7 | Conntrack/NAT | `conntrack -L`, table usage, NAT chain and established flows |
   | 8 | Transport/TLS | handshake, resets, retransmits, MTU; TLS design is out of scope |
   | 9 | Application | HTTP status or application log; hand off to the owning skill |

4. **Inspect the listener before the firewall.** Confirm the process, PID, bind address, IPv4 versus IPv6, UDP versus TCP and network namespace. A listener on `127.0.0.1` or `::1` is not reachable from another host, and no firewall change fixes it.
5. **Resolve names through the same path the application uses.** Compare `/etc/nsswitch.conf`, the effective resolver, `getent`, and a direct query. Check search-domain expansion, `ndots`, negative caching and A versus AAAA preference. A `dig` success does not prove the application resolves the same way.
6. **Read the whole ruleset before editing.** Identify the default policy, every rule that could match the flow, and the specific rule permitting the current management session. Rule order, family (`inet` versus `ip`/`ip6`) and zone all matter.
7. **Design the minimal change.** Add the narrowest source, destination, port and protocol. Keep default-deny. Do not widen to `0.0.0.0/0` or `any` for a service that is not intentionally public. Cover both IPv4 and IPv6 or state the gap.
8. **Validate without applying.** Render the proposed ruleset and run the backend's check mode, for example `nft -c -f <file>`. A syntax pass does not prove reachability; test in a disposable namespace or VM where possible.
9. **Prepare rollback and preserve access.** Save the current ruleset, prepare a timed revert, keep an independent session open, and require console access for a remote firewall change. The user applies; you do not.
10. **Verify end to end.** Re-run the original probe from the original source and namespace, inspect counters and logs, confirm the allowed path works and an unrelated path still works, then test DNS and IPv6.
11. **Report.** Give the tuple, layer verdict, commands with output, rule diff, validation result, rollback, and every unverified layer.

## Correctness, security, performance and operations

**Correctness**

- Distinguish `REFUSED` (usually no listener or a reject rule), timeout (drop, route or upstream loss) and reset (policy, conntrack or application). The error class narrows the layer.
- `ip route get` resolves the kernel's actual choice including policy rules; `ip route show` only lists entries. Use both when they disagree.
- `ss` state and bind address are evidence; a process name in `-p` output is not proof the application accepted the connection.
- Interface counters and socket retransmit counters are cumulative. Record before/after deltas rather than quoting a total.
- UDP has no handshake. Prove the request left and a reply arrived; an open UDP socket is not proof of a working service.
- A successful TCP connect does not prove TLS or HTTP works. Report the layer reached, not "the service is up".

**Security**

- Read-only first. The user performs rule loads, reloads, route changes, resolver changes and service restarts.
- Firewall and SSH changes require an out-of-band path and a rollback before anything is applied. Never risk the only session.
- Never disable a firewall, flush a ruleset, set a default-accept policy or broaden a source to make a probe pass.
- Captures can contain credentials and personal data. Filter to the minimum host/port, limit snaplen and count, restrict file permissions, and delete the capture after diagnosis.
- Do not paste secrets, tokens or full payloads into a report. Redact values and cite only the field that proves the point.
- A rule that exposes a service is a security change: name the new reachable population and have the owner accept it.

**Performance**

- Separate loss from latency: retransmissions and `ss -ti` counters indicate loss; RTT and queueing indicate latency.
- MTU and fragmentation show up as small probes succeeding while large payloads stall. Test with the real payload size and the DF bit where applicable.
- Check socket backlog drops (`ss -lnt` Send-Q/Recv-Q, `ss -s`), ephemeral port exhaustion and `TIME_WAIT` volume before blaming the application.
- DNS latency and negative caching can dominate connection setup. Measure resolution separately from connect.
- Conntrack table pressure and NAT port exhaustion cause intermittent failures under load, not at idle.

**Operations**

- Name the namespace and host for every claim. Host and container views are different networks.
- Prefer a drop-in or version-controlled ruleset file over ad-hoc commands so the change is reviewable and repeatable.
- Schedule remote changes in a window with a second operator available and a stated revert time.
- Record the backend actually in use. iptables-nft, firewalld and raw nft can coexist; editing the wrong one has no effect.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Remote lockout | SSH stops answering after a firewall or route change | Use console/serial, let the timed revert fire, restore the saved ruleset, then re-plan with a proven second path. |
| Wrong bind address | Local probe works, remote probe is refused | Fix the service bind address or front it with a proxy; do not open the firewall. |
| Firewall order error | A broad accept above a specific deny, or established traffic dropped | Read the full ordered ruleset with handles, move or add the specific rule, and keep stateful established/related acceptance. |
| Wrong backend | Rules appear correct but have no effect | Identify nft, iptables-nft, firewalld or ufw ownership, edit that backend, and remove duplicate shadow rules. |
| Resolver ownership | Editing `/etc/resolv.conf` changes nothing | Trace the owner (systemd-resolved, NetworkManager, DHCP client, container runtime) and change it at the source. |
| Search-domain leak | A short name reaches an unintended domain | Use fully qualified names for critical dependencies, fix search domains and `ndots`, and re-test. |
| MTU black hole | Small probes pass, large transfers hang | Find the path MTU, correct the tunnel/interface MTU or MSS clamping, and retest with real payload sizes. |
| Namespace mismatch | Host shows no listener; container works | Enter the correct namespace with `nsenter` or `ip netns exec` and repeat the socket and route checks. |
| Conntrack exhaustion | Intermittent drops under load; table near maximum | Measure usage and timeouts, reduce flow churn, tune only with evidence, and preserve established flows across reloads. |
| Capture exposure | A pcap contains credentials or personal data | Restrict access, delete it after diagnosis, and report only metadata. |

When blocked, state which layer could not be observed, why, the risk that remains, and the access or approval needed. Never present an unrun probe as passing.

## Verification and completion criteria

- The failing tuple (source, destination, port, protocol, namespace) is written and the original probe was re-run after the change.
- The failing layer is named with command output, and earlier layers are shown healthy.
- The listener, its bind address, protocol and namespace were inspected before any firewall edit.
- The full ordered ruleset and default policy were reviewed; the management-session rule was identified.
- The proposed ruleset passed the backend's syntax check; the check command and result are recorded.
- IPv4 and IPv6 were both tested, or the untested family is stated.
- Management access, a second session or console, and a rollback were confirmed before the user applied anything.
- Allowed and denied probes, counters and logs are recorded, with timestamps.
- Cross-host, cloud, TLS or orchestration layers outside scope are named as out of scope.

Complete when the requester can read the report and answer: what failed, how it was proven, what changed, how to revert it, and what remains unverified.

## Related first-party skills

- `linux` — parent host context, distribution and service discovery, child selection.
- `linux-system` — processes, units, permissions and cgroups when the fault is below the network.
- `linux-security` — when a firewall or access change touches SSH, accounts or host hardening.
- `linux-storage` — network-backed storage and backup transfer failures.
- `docker`, `docker-compose` — bridge networks, published ports and container DNS.
- `devops`, `devops-infrastructure`, `devops-deployment` — change control, environment context and post-change verification.
- `security`, `security-auditing` — exposure review and evidence standards when a rule widens reachability.
- `observability` — interface, flow and resolver telemetry for detection and alerting.
- `reliability`, `reliability-incident-response` — production connectivity incidents and communication.
- `performance` — latency, throughput and capacity analysis beyond host counters.
- `database` — database listen/bind configuration and connection limits, with this skill for the host path.
- `networking` (planned) and `networking-diagnostics` (planned) — cross-host routing, DNS, TLS and load-balancer design; do not invent their procedures.
- `cloud` (planned) — security groups, network ACLs and provider network paths.
- `kubernetes` (planned) — cluster networking; use only node-level evidence here.

Load only the layer under investigation. A host firewall change normally needs this skill alone, plus `linux-security` only if SSH policy also changes.

## External recommendations

None. All host networking guidance is first-party and version-gated on the detected distribution, kernel and firewall backend. Third-party rule sets, hardening scripts and packet-analysis playbooks are not bundled and must not be pasted in: their syntax, defaults and assumptions may not match the installed tools. The fallback is this skill, its references, and the official documentation for the detected backend.

## Sources

All pages were opened on 2026-12-08. Man-pages HTML rendering was generated 2026-09-09 unless stated otherwise.

- `ip-route(8)`, iproute2 man-pages — policy tables, `ip route get`, route types. https://man7.org/linux/man-pages/man8/ip-route.8.html
- `ip-link(8)`, iproute2 man-pages — interface, MTU, namespace and link attributes. https://man7.org/linux/man-pages/man8/ip-link.8.html
- `ss(8)`, iproute2 man-pages — socket states, filters, `-i`, `-s`, namespace selection. https://man7.org/linux/man-pages/man8/ss.8.html
- `resolv.conf(5)`, man-pages — resolver keywords, search and `ndots`. https://man7.org/linux/man-pages/man5/resolv.conf.5.html
- `systemd-resolved.service`, systemd 262 manual — stub resolver, per-link DNS, `resolv.conf` compatibility. https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html
- `nft(8)`, nftables 2026-07-02 man page — tables, chains, `-c/--check`, handles, `list ruleset`. https://netfilter.org/projects/nftables/manpage.html
- nftables wiki, "Quick reference" and "Performing Network Address Translation (NAT)" — rule syntax and NAT chain semantics. https://wiki.nftables.org/
- firewalld manual pages — zones, runtime versus permanent, `firewall-cmd`. https://firewalld.org/documentation/man-pages/
- Netfilter conntrack sysctl, Linux kernel documentation (tree reported 7.4.0-rc6) — table limits and timeouts. https://docs.kernel.org/networking/nf_conntrack-sysctl.html
- `tcpdump(8)`, tcpdump manual — capture filters, snaplen, rotation and file output. https://man7.org/linux/man-pages/man8/tcpdump.8.html

The kernel documentation tree reported 7.4.0-rc6 while the reference anchor is stable 7.3.8; sysctl names and defaults must be confirmed on the installed kernel. Firewall syntax and resolver ownership differ by distribution and release.

## Reference map

| File | Load when |
|---|---|
| [Layer diagnosis](references/layer-diagnosis.md) | You need the ordered link-to-application check sequence and the evidence to capture at each layer. |
| [DNS and sockets](references/dns-and-sockets.md) | Name resolution, search domains, bind addresses, socket states, backlog or namespace ownership is in question. |
| [Firewall and NAT](references/firewall-and-nat.md) | You are reading or proposing nftables/firewalld rules, NAT, conntrack changes or a safe reload. |
| [Failure modes](references/failure-modes.md) | There is a lockout, order error, MTU black hole, resolver confusion or namespace mismatch. |
| [Sources](references/sources.md) | You need the dated source register, version boundaries or the evidence standard for a claim. |

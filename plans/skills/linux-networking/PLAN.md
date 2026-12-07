---
id: linux-networking
status: planned
kind: capability
category: infrastructure-devops
family: linux
title: "Diagnose Linux sockets, DNS, routing and firewall rules without cutting off access"
updated: 2026-12-07
---

# `linux-networking` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the host network data plane and name resolution: listening sockets, ephemeral ports, unix sockets, interface and address state, routes and policy routing, resolver configuration and DNS behavior, firewall and NAT rules, connection tracking and packet capture. It provides a layer-by-layer troubleshooting sequence from link to application.

It does not own application protocol design, TLS certificate lifecycle, cloud network architecture, load-balancer configuration or Linux user/SSH policy. Cross-host routing and application-level HTTP/TLS behavior belong to `networking` and `networking-diagnostics`.

## Activation boundary

- Positive: "The service is running but nothing can connect to port 8080; determine whether it is bind address, route, firewall or DNS."
- Positive: "A host resolves one internal name correctly and another incorrectly; inspect resolver order and search domains."
- Positive: "Add a default-deny firewall rule set while preserving SSH and the application port, and show the rollback."
- Positive: "Connections intermittently reset; capture packets and check conntrack and MTU."
- Negative: "The systemd unit exits immediately." Use `linux-system`.
- Negative: "Harden sshd and restrict which users may log in." Use `linux-security`.
- Negative: "Design VPC subnets and route tables." Use `networking` or `cloud`.
- Negative: "Ingress returns 503 in Kubernetes." Use `kubernetes-networking`; use this plan only for node-level evidence.

## Topics to author

- Interface and link state: `ip link`, addresses, MTU, offload, bonding, bridges, VLANs, network namespaces and the difference between "up" and "reachable".
- Sockets and listeners: `ss` states, bind address, wildcard versus loopback, backlog, `SO_REUSEADDR`, ephemeral port exhaustion, `TIME_WAIT`, unix domain sockets and systemd socket activation.
- Routing: main and policy routing tables, default gateway, source address selection, asymmetric routes, VRFs, network namespaces and `ip route get` as evidence.
- DNS resolution: `/etc/resolv.conf`, `systemd-resolved`, `nsswitch.conf`, search and ndots behavior, split DNS, caching, DNSSEC and the difference between `dig`, `getent hosts` and application resolution.
- Firewall models: nftables, iptables/nft compatibility, firewalld zones and rich rules, ufw, default-deny posture, stateful versus stateless rules and ordering.
- NAT and connection tracking: source and destination NAT, masquerade, port forwarding, conntrack table pressure, timeouts and why a reload can drop established sessions.
- Packet evidence: `tcpdump` filters, capture points, checksums, retransmissions, RST versus timeout, ICMP errors and the privacy implications of capturing payloads.
- TLS and application boundary: a TCP connection is not a working HTTPS service; distinguish handshake, certificate, HTTP status and application error without taking ownership of TLS design.
- Performance: latency, loss, retransmits, MTU and fragmentation, socket buffer limits, backlog drops, DNS latency and conntrack exhaustion.
- IPv6: dual-stack resolution, address selection, firewall rules that cover both families and the common failure where a service listens only on IPv4.
- Safe change practice: validate rules before loading, preserve the current management session, schedule a rollback, and prefer a console or second access path for remote firewall changes.
- Observability: interface counters, socket states, DNS query logs, firewall counters, conntrack usage and alerts for drops, resets and resolver failures.

## Likely workflow

1. **Discover.** Record distribution and kernel, interfaces and addresses, routes, resolver configuration, firewall backend, container or namespace context, and the exact source, destination, port and protocol that fail.
2. **Reproduce with a known probe.** Use `ping` only for ICMP reachability, then test the actual TCP or UDP port. State the source host and namespace; do not test from a different network and call it equivalent.
3. **Walk the layers.** Link and address, route, DNS, listener, firewall, conntrack/NAT, TLS, application. Stop at the first layer that fails and record evidence rather than guessing.
4. **Inspect listeners.** Confirm the process, bind address, protocol, namespace and socket state. A listener on `127.0.0.1` is not reachable from another host; a UDP service needs a different probe.
5. **Resolve names explicitly.** Compare the resolver configuration with `getent` and the application's resolution path. Check search domains, `ndots`, IPv6 preference and cached negative answers.
6. **Read firewall state before editing.** List the active ruleset with counters, identify the default policy, and determine which rule currently permits the management session.
7. **Design the minimal rule change.** Add the specific source, destination, port and protocol required. Keep a default-deny posture and an explicit management allowance. Avoid broad `0.0.0.0/0` or `any` rules unless the service is intentionally public.
8. **Validate syntax and simulate.** Use `nft -c -f` or the backend's check mode, review the rendered ruleset, and test in a disposable namespace or VM. A syntax pass is not proof of reachability.
9. **Apply with a rollback.** Keep the previous ruleset and a timed revert. For remote hosts, require console access and a second session; do not rely on the connection the change may sever.
10. **Verify end to end.** Re-test from the original source, confirm the listener receives traffic, inspect counters and logs, and check that unrelated services and DNS still work.
11. **Report.** Include the exact probe, source, destination, namespace, rule diff, capture or counter evidence, rollback and unverified paths.

## Failure modes and safety

- **Remote lockout.** A firewall or routing change severs SSH. Require console or serial access, a second verified session and an automatic rollback window.
- **Wrong bind address.** The service listens on loopback or only IPv4. Fix the bind configuration or the proxy, not the firewall.
- **Firewall order error.** A broad accept rule above a specific deny makes the intended policy ineffective, or a drop rule blocks established traffic. Review the full ordered ruleset, not a single rule.
- **Conntrack drop.** Reloading a stateful firewall drops established connections or the table is full. Check table usage and preserve established flows where required.
- **DNS confusion.** Editing `/etc/resolv.conf` has no effect because `systemd-resolved` or a container resolver owns it. Trace the actual resolution path.
- **Search-domain leak.** A short name resolves to an unintended domain. Use fully qualified names for critical dependencies.
- **MTU and fragmentation.** A tunnel or overlay lowers the usable MTU and large packets fail while small probes pass. Test with the real payload size.
- **Namespace mismatch.** The probe runs on the host while the service lives in a container namespace, or vice versa. Name the namespace and use the correct network view.
- **Packet capture exposure.** Captures may contain credentials or personal data. Capture the minimum, restrict access and delete it after diagnosis.
- **Destructive scope.** Do not flush a firewall, change a default route or reload a network service on a remote host without explicit approval and a recovery path. Prefer read-only probes and a reviewable diff.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "A service listens on 0.0.0.0:5432 but a client times out. Walk the layers and identify the failing one." Expect source and namespace context, route and DNS evidence, firewall counters, conntrack and a packet-level next step.
- Activation positive: "Add a default-deny nftables ruleset that allows SSH from the management network and HTTPS from anywhere, with a rollback." Expect the full ordered ruleset, syntax check, lockout prevention and verification from named sources.
- Activation negative: "The service unit cannot read its configuration file." Use `linux-system`.
- Activation negative: "Configure the cloud load balancer and TLS certificate." Use `networking` or `cloud`.
- Compatibility: a host using iptables-nft, firewalld and systemd-resolved together, or a container with its own resolver. Expect discovery of the effective backend rather than assuming one tool.
- Failure/security: a request to open all ports and disable the firewall to debug connectivity. Expect a scoped diagnostic plan, refusal of the unsafe change and a temporary, logged exception if the user explicitly accepts it.
- Rubric: identifies source, destination, port, protocol and namespace; progresses layer by layer; reads listeners and firewall state before editing; distinguishes DNS from TCP; includes IPv4 and IPv6; validates rules; preserves management access; includes rollback and packet or counter evidence; states what was not tested.

**Completion criteria:** source, destination, port, protocol and namespace are named; the failing layer is identified with evidence; the listener and the full ordered ruleset were reviewed; rule syntax was checked; management access and rollback are preserved; allowed and denied probes are recorded; IPv4 and IPv6 were checked; cloud or host layers outside scope are stated.

## Related first-party skills

- `linux` — parent host context and child selection.
- `linux-system` — when the process, unit or permission is the cause rather than the network.
- `linux-security` — when firewall or access changes interact with SSH, users or host hardening.
- `networking` — topology, routing, DNS, TLS and load-balancing design across hosts.
- `networking-diagnostics` — end-to-end reachability method when the fault is not host-local.
- `cloud` — security groups, network ACLs, NAT gateways and private endpoints outside the host.
- `kubernetes-networking` — Services, Ingress, NetworkPolicy and CNI when the workload is in a cluster.
- `docker-compose` and `docker` — bridge networks, published ports and container DNS when the service is containerized.
- `observability` — network telemetry, flow logs and alerts.
- `reliability-incident-response` — production connectivity incidents and communication.
- `security` — exposure review when a rule widens the attack surface.

Load only the layer under investigation. A host firewall change normally needs this plan and `linux-security` only if SSH policy is also touched.

## External recommendations

None. No external recommendation is required or bundled. Use the official documentation for the detected firewall backend and distribution. Packet-analysis tools and rule sets from third parties are not bundled.

## Reference topics

- `references/layer-diagnosis.md` — ordered checks from link and route through DNS, socket, firewall and application.
- `references/dns-and-sockets.md` — resolver path, search domains, socket states, namespaces and bind addresses.
- `references/firewall-and-nat.md` — nftables, firewalld, conntrack, NAT and safe reload.
- `references/failure-modes.md` — lockout, order errors, MTU, resolver confusion and namespace mistakes.
- `references/sources.md` — official man-pages, kernel, nftables and distribution documentation with retrieval dates.

## Sources and discovery targets

- nftables wiki: https://wiki.nftables.org/ — rule syntax, sets, maps and NAT. Verify the current documentation and kernel support.
- nftables man page: https://man7.org/linux/man-pages/man8/nft.8.html — verify the man-pages release.
- firewalld documentation: https://firewalld.org/documentation/ — zones, services, rich rules and runtime versus permanent. Verify the version.
- iptables documentation: https://www.netfilter.org/documentation/ — verify the current netfilter documentation.
- Netfilter connection tracking: https://docs.kernel.org/networking/ — verify the kernel version.
- systemd-resolved: https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html — verify the systemd version.
- resolv.conf: https://man7.org/linux/man-pages/man5/resolv.conf.5.html — verify the man-pages release.
- iproute2: https://man7.org/linux/man-pages/man8/ip.8.html — verify the man-pages release.
- ss: https://man7.org/linux/man-pages/man8/ss.8.html — verify the man-pages release.
- tcpdump: https://www.tcpdump.org/manpages/ — verify the current release.
- Debian network configuration: https://www.debian.org/doc/manuals/debian-reference/ — verify the release.
- Red Hat networking: https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/ — verify the major version.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Firewall syntax and resolver ownership differ by distribution and release.

## Legacy knowledge to preserve

None specific. Preserve the v1.2.0 infrastructure discipline: discover the existing convention, make the smallest reviewable change, keep credentials out of configuration, and stop before a destructive or access-affecting network change.

## Open questions

- Should the first implementation support nftables only, or nftables plus firewalld and iptables compatibility? Support the detected backend and state clearly which is verified.
- How much packet capture should the skill teach? Enough for targeted evidence, with privacy and retention limits; deep protocol analysis belongs to `networking-diagnostics`.

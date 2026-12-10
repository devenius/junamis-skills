---
name: networking
description: "Reason about application networking end to end. Use when a request, connection or private service is slow, failing or being designed, when you need to follow the path from DNS through TCP/TLS to HTTP or WebSocket, or when deciding whether networking-protocols, networking-topology, networking-diagnostics, networking-mesh-vpn, reverse-proxy, linux or security owns the next step."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: networking
  category: infrastructure-devops
  kind: domain
---

# Networking

## Purpose and activation

Outcome: a named connection path with each hop identified, the layer that actually fails isolated, and the next action routed to the capability that owns it. The path is always the same shape:

```text
name ──DNS──▶ address ──TCP──▶ transport ──TLS──▶ session ──HTTP/WebSocket──▶ application
```

Every hop crosses a trust boundary. This family entry owns the cross-hop reasoning: drawing the path, naming the boundary at each hop, and selecting a child. It does not re-teach a child's procedure.

Activate when:

- "The service works from one network but not another, and we do not know if it is DNS, routing, TLS or the app."
- "Requests intermittently hang or reset; is it TCP, MTU, a proxy or the origin?"
- "We are adding a private service, a subnet or a mesh node and need to know where it sits."
- "Which networking skill applies?" when the failing layer is not yet narrowed.
- A design decision spans naming, addressing, exposure and diagnosis at once.

## When not to use

- **The question is a specific protocol field, handshake or record type.** Use `networking-protocols`.
- **The question is addressing, routing, NAT, ingress/egress or segmentation.** Use `networking-topology`.
- **The question is an identity-based mesh overlay, tailnet grant/ACL, subnet router, exit node or WireGuard peer design.** Use `networking-mesh-vpn`.
- **Something is broken now and you need evidence.** Use `networking-diagnostics`.
- **A proxy, gateway, load balancer or TLS-termination rule is the subject.** Use `reverse-proxy`, `reverse-proxy-routing`, `reverse-proxy-security` or `reverse-proxy-implementations`.
- **The host's interfaces, routes, sockets or local firewall are the subject.** Use `linux-networking`; host hardening belongs to `linux-security`.
- **The task is identity, authorization, secrets or a threat model.** Use `security`, `security-secrets` or `security-threat-modeling`.
- **The task is a cloud VPC, security group or provider-specific mesh.** Use `cloud` or `cloud-security`, and the provider network skills `aws-networking` or `cloudflare-network` when the provider is known.
- **The task is cluster or pod networking.** Use `kubernetes-networking`.

## Project discovery

Establish before drawing conclusions. Ask for what you cannot inspect.

| Area | What to find |
|---|---|
| Path | Client, resolver, edge, proxy, origin, database or upstream; which hops exist and which are bypassed. |
| Names | Hostnames, search domains, resolver(s) in use, split-horizon or private zones, TTLs. |
| Addresses | IPv4/IPv6, public/private, CIDR ranges, overlapping ranges, NAT points. |
| Transport | TCP or UDP (QUIC), ports, keepalive, MTU and path MTU, retransmits. |
| TLS | Where it terminates, certificate chain, SNI, ALPN, client auth, renewal owner. |
| Application | HTTP version(s), WebSocket, gRPC, streaming, timeouts, retries, body limits. |
| Topology | Zones, subnets, routes, firewalls/security groups, VPN or tailnet, ingress and egress. |
| Tooling | Versions of `dig`, `curl`, `mtr`, `ss`, `tcpdump`; permissions to capture or change rules. |
| Constraints | Change window, rollback, data classification, who authorizes a firewall change. |

Record the command or file behind each fact. A value copied from another environment is an assumption.

## Workflow

1. **State the symptom precisely.** Who, from where, to what name and port, doing what, since when, and how often. "It does not work" hides the layer.
2. **Draw the actual path.** Mark every hop and whether it is known or assumed. Include the resolver, not just the destination.
3. **Name the trust boundary at each hop.** Client to edge, edge to origin, host to network, tailnet to subnet, public to private zone. Mark where encryption starts and ends and who can read the traffic.
4. **Locate the failing layer with cheap, read-only checks.** Resolve, connect, handshake, request: do them in order and stop at the first failure. Use `networking-diagnostics` for the evidence method.
5. **Select one child by the layer, not by the tool.** `networking-protocols` for how a hop behaves, `networking-topology` for where traffic can go, `networking-mesh-vpn` for an identity overlay or encrypted tunnel, `networking-diagnostics` for proving which hop fails. Add `reverse-proxy-*`, `linux` or `security` only when the boundary genuinely crosses there.
6. **Bound the change.** State what you will not touch. A firewall or route change needs an out-of-band path and a rollback before it is proposed.
7. **Apply the smallest change and verify the same symptom path.** Re-run the same check from the same vantage point.
8. **Report.** Give the path, the evidence per hop, the selected child, the change and rollback, and what remains unverified.

### Selecting a child

| Question in front of you | Load |
|---|---|
| What does this record, header, handshake or version negotiation mean? | `networking-protocols` |
| Can traffic get from A to B, and through what? | `networking-topology` |
| Do devices or sites need private access through a tailnet, mesh or WireGuard tunnel? | `networking-mesh-vpn` |
| Which hop is failing, and what is the proof? | `networking-diagnostics` |
| Where should the proxy sit, terminate TLS or route? | `reverse-proxy*` |
| Is the host's own stack, listener or firewall at fault? | `linux-networking` |
| Is this access, identity, secrets or exposure? | `security`, `security-secrets` |
| Is this a cloud VPC, security group or managed mesh? | `cloud`, `cloud-security` |

Load one child for execution. Add a second only when evidence crosses the boundary, such as a TLS failure caused by an MTU problem.

### Trust boundaries worth naming

- **Client to edge:** untrusted input, spoofable source addresses, SNI visible unless ECH is in use.
- **Edge to origin:** who terminates TLS, whether `X-Forwarded-*` is trustworthy, whether the origin is publicly reachable.
- **Host to network:** what a compromised process can reach, what the firewall actually allows.
- **Tailnet or VPN to private subnet:** which device is the gateway, what routes are advertised and approved.
- **Public to private zone:** where the only intended entry point is, and whether private services leak.

## Correctness, security and operations

**Correctness**

- Test the same name, port, path and vantage point before and after. A fix verified from a different network is not a fix.
- Separate cached from live answers: compare a resolver answer with an authoritative query when DNS is suspected.
- Treat timeouts as evidence, not as "slow". Distinguish connect timeout, TLS timeout and response timeout.

**Security**

- Read-only first. Firewall, route, DNS and proxy changes are state changes: propose, validate and explain rollback.
- Never disable a firewall, TLS verification or a private boundary to "make it work". Scope the rule instead.
- Do not paste production traffic, credentials, keys or customer names into a capture or report. Redact and record the capture location.
- Packet capture sees sensitive payloads. Capture the minimum, filter by host and port, and delete the file when done.
- Confirm the source of every rule you add: a broad `0.0.0.0/0` ingress is a finding, not a default.

**Operations**

- Name the environment and vantage point for every claim. Lab, staging and production are not interchangeable.
- Keep a rollback: previous rule set, route, DNS record or proxy config, plus the exact command to restore it.
- For anything that can cut access, keep a second session open and a timed rollback before applying.
- Record MTU, timeout and retry settings that can masquerade as other faults.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Layer misattribution | "DNS is broken" when the resolver answers but the port is filtered | Resolve, connect, handshake and request separately; stop at the first failure. |
| Cache illusion | Works locally, fails elsewhere because of a cached or split-horizon answer | Compare resolver and authoritative answers; check TTL and search domains. |
| MTU black hole | Small requests work, large ones hang; TLS handshake stalls | Test with increasing payload sizes; check path MTU; disable only for the test. |
| Proxy misread | `X-Forwarded-For` trusted from an untrusted hop | Identify the trusted proxy set; never take the header from a client-facing hop. |
| TLS termination confusion | Certificate looks right at the edge but the origin is plaintext or has another cert | Map where TLS starts and stops; inspect each segment. |
| Route asymmetry | Return path differs from forward path; NAT or mesh drops replies | Trace in both directions; check the gateway on each side. |
| Unsafe firewall change | Proposed rule locks out the only access path | Require explicit confirmation, a second session, rollback and a verification plan. |
| Unverified claim | A hop was assumed rather than inspected | Mark it unknown, name the next read-only check. |

When blocked, report what could not be inspected, why, what risk remains, and which access or decision would unblock it.

## Verification and completion criteria

- The path is written down with each hop marked inspected or assumed.
- The failing layer is identified, or explicitly unknown with the next check named.
- One child is selected and any second is justified by cross-boundary evidence.
- The change is re-verified from the same vantage point with the same test.
- Rollback assets and the exact reversal command are recorded.
- Captures and reports contain no secrets or unredacted customer data.
- No change is claimed unless it was applied and observed.

Complete when the requester can answer from the record alone: what path, what hop fails, who owns the next step, how it is reversed, and what is still unverified.

## Related first-party skills

Select by the failing layer; do not load the whole family.

- `networking-protocols` — DNS records and resolution, HTTP versions, TLS/SNI/ALPN, TCP behavior, WebSocket upgrade, ports.
- `networking-topology` — CIDR/subnets, routes, NAT, VPN/mesh, private services, ingress/egress, segmentation, load-balancer placement.
- `networking-mesh-vpn` — identity overlays (Tailscale, Headscale) and WireGuard links, grants/ACLs, subnet routers, exit nodes and key lifecycle.
- `networking-diagnostics` — reachability, packet evidence, DNS failure classes, MTU/TLS timeouts, safe firewall changes.
- `reverse-proxy`, `reverse-proxy-routing`, `reverse-proxy-security`, `reverse-proxy-implementations` — where a proxy belongs, routing, TLS/ACME, header hygiene and concrete configuration.
- `linux-networking` and `linux` — host interfaces, routes, sockets, firewall and the rest of host operations.
- `security`, `security-secrets`, `security-threat-modeling` — exposure, identity, credentials and boundary analysis.
- `devops`, `devops-deployment`, `devops-environments` — delivery, environment parity and change control.
- `kubernetes-networking` and `kubernetes` — pods, services, ingress controllers and cluster network policy.
- `cloud`, `cloud-security`; `aws-networking` and `cloudflare-network` — provider VPCs, security groups and edge networks.
- `observability` and `reliability` — what the network telemetry can and cannot prove.

If a named skill is unavailable, use this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. Networking evidence depends on the exact vantage point, tool versions and environment, so a generic external skill cannot substitute for the inspected path. The first-party fallback is this entry point, its four children and the references below; IETF, IANA, MDN, man pages and vendor documentation for the detected product remain authoritative.

## Sources

Opened or referenced 2026-12-08. Version context is a discovery target, not an assumption.

- IANA, *Service Name and Transport Protocol Port Number Registry* (last updated 2026-11-30): https://www.iana.org/assignments/service-names-port-numbers
- IETF HTTP Working Group, *HTTP Documentation* (RFC 9110–9114, RFC 9204): https://httpwg.org/specs/
- IETF, RFC 9846, *TLS 1.3* (July 2026, obsoletes RFC 8446): https://www.rfc-editor.org/rfc/rfc9846.html
- IETF, RFC 9293, *Transmission Control Protocol* (August 2022): https://www.rfc-editor.org/rfc/rfc9293.html
- IETF, RFC 6455, *The WebSocket Protocol* (December 2011): https://www.rfc-editor.org/rfc/rfc6455.html
- MDN, *HTTP resources and specifications*: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Resources_and_specifications
- Tailscale docs, *Subnet routers* (last validated 2026-09-29) and *Exit nodes* (2026-10-08): https://tailscale.com/docs/features/subnet-routers
- tcpdump.org, *TCPDUMP & LIBPCAP* (tcpdump 4.99.7, libpcap 1.11.1): https://www.tcpdump.org/
- curl, *Download* (curl 8.23.0, 2026-10-14): https://curl.se/download.html

## Reference map

| File | Load when |
|---|---|
| [Protocols](references/protocols.md) | You need the hop-by-hop model, which layer owns a symptom, or protocol-specific evidence. |
| [Topology](references/topology.md) | You need addressing, routing, NAT, VPN/mesh and trust-zone reasoning. |
| [Diagnostics](references/diagnostics.md) | You are choosing a read-only check or a capture for a specific layer. |
| [Failure modes](references/failure-modes.md) | The symptom is ambiguous, misleading or could become an incident. |
| [Sources](references/sources.md) | You need the right standards body, man page or vendor document for a claim. |

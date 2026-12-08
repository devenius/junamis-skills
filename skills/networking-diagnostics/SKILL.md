---
name: networking-diagnostics
description: "Diagnose network reachability and failures from evidence. Use when a connection is refused, times out or hangs, when you need dig, curl -v, mtr, ss or tcpdump output interpreted, when DNS returns NXDOMAIN, NODATA, SERVFAIL or times out, when MTU or TLS handshake stalls are suspected, or when a firewall change must be made safely with rollback and explicit confirmation."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: networking
  category: infrastructure-devops
  kind: capability
---

# Networking diagnostics

## Purpose and activation

Outcome: the failing hop is identified from reproducible evidence, not from a guess, and any state-changing step is bounded by rollback and explicit confirmation. This capability owns the evidence method; it does not own protocol semantics, address planning or proxy configuration.

Activate when:

- "The service refuses connections, times out, or hangs after connecting."
- "DNS returns NXDOMAIN / NODATA / SERVFAIL / timeout; which is it?"
- "Small requests work, large ones hang; is this MTU?"
- "The TLS handshake starts and stops; is it a timeout, SNI or a middlebox?"
- "We need to open a port safely without locking ourselves out."
- "Capture this and tell me which side is dropping the packets."

## When not to use

- **You need to explain a record type, HTTP version, TLS extension or TCP state in depth.** Use `networking-protocols`.
- **You are designing subnets, routes, NAT, VPN/mesh or segmentation.** Use `networking-topology`.
- **The subject is a proxy's routing or TLS configuration.** Use `reverse-proxy-routing`, `reverse-proxy-security` or `reverse-proxy-implementations`.
- **The subject is the host's interface, route, socket or local firewall configuration.** Use `linux-networking`; this skill produces the evidence that sends you there.
- **The task is a production incident with an SLO and an incident process.** Use `reliability-incident-response` and `reliability-rollback`.
- **The task is application code debugging.** Use `software-engineering-debugging`.
- **You only need a broad path overview.** Use the `networking` family entry point.

## Project discovery

Establish before running checks.

| Area | What to find |
|---|---|
| Symptom | Exact name, address, port, protocol, client, error text, since when, frequency. |
| Vantage point | Which host/network the check runs from, and whether it matches the affected user. |
| Environment | Production, staging, lab; change window; who authorizes changes. |
| Access | Permission to capture packets, read firewall state, or change rules; console/second path. |
| Tools | Versions of `dig`, `curl`, `mtr`, `ss`, `tcpdump`, `openssl`, `ip`; missing tools. |
| Path | Resolver, edge, proxy, origin, database or upstream; known or assumed. |
| Recent change | DNS, route, firewall, proxy, certificate, deployment within the failure window. |
| Constraints | Sensitive traffic, data classification, capture retention, approval. |

Record the exact command and output for each fact.

## Workflow

1. **State the symptom as a testable statement.** "From host A, `curl https://api.example.com/health` times out after 10 s since 09:00" beats "the API is down".
2. **Reproduce from a known vantage point.** Record the command, time and result. If it does not reproduce, say so and vary one dimension at a time (source network, name, port, payload size).
3. **Walk the path in order and stop at the first failure:**

   | Step | Check | Success evidence |
   |---|---|---|
   | Resolve | `dig +short name`, `dig name AAAA` | Address(es) or a specific rcode |
   | Route | `ip route get <addr>`, `mtr -rw -c 10 <addr>` | Selected gateway; per-hop loss |
   | Connect | `ss -lntp` on target, `curl -v telnet://host:443` | SYN-ACK / refusal / timeout |
   | Handshake | `openssl s_client -servername name`, `curl -v` | Negotiated TLS and ALPN |
   | Request | `curl -v https://name/path` | Status and headers |
   | Response | Body size, timing, retries | Complete response |

4. **Classify the failure.** DNS class, transport (refused/timeout/reset), TLS, application, or MTU. Give the class a name from the reference tables.
5. **Confirm with a second method.** A capture, a log, a counter or a test from another vantage point. One observation is a clue; two agreeing observations are evidence.
6. **Name the hop and the owner.** Hand off to `networking-protocols`, `networking-topology`, `linux-networking`, `reverse-proxy-*` or `security` as appropriate.
7. **If a change is needed, follow the firewall-change procedure below.** Otherwise stop at evidence.
8. **Report.** Commands, outputs, first failing hop, class, confidence, change and rollback, what was not tested.

### Safe firewall-change procedure

Never run a bare flush or default-deny as a diagnostic.

1. **Understand the current state.** Read the active ruleset, default policies, and which rules permit your own access (`nft list ruleset`, `iptables -S`, `firewall-cmd --list-all`, or the cloud/security-group equivalent).
2. **Capture the baseline.** Save the ruleset to a file with a timestamp; note the enforcing device and zone.
3. **Write the smallest change.** A scoped allow for a named source to a named port beats a default-policy change.
4. **Write the exact rollback.** The command that restores the saved ruleset, tested mentally against the saved file.
5. **Keep a second path.** Console, serial, second VPN path, provider console, or a timed `at`/systemd job that restores the ruleset.
6. **Get explicit confirmation** from the owner, naming the target, port, source and rollback.
7. **Apply in the window.** One change at a time.
8. **Verify from the same vantage point** with the same test, plus a check that unrelated access still works.
9. **Remove temporary allowances** and record the final state.

If any of steps 2, 4, 5 or 6 is impossible, do not make the change; report what is missing.

## Correctness, security and operations

**Correctness**

- Separate resolution, connect, handshake and request; a timeout at one step does not implicate another.
- Compare like with like: same client, name, port and network before and after.
- Treat `ping` as a hint. ICMP may be filtered while TCP works, or allowed while the port is closed.
- Read the error text literally: `Connection refused`, `Connection timed out`, `No route to host`, `SSL_ERROR_...` mean different things.

**Security**

- Capture the minimum traffic and treat payloads as sensitive. Redact, restrict permissions, delete when done.
- Do not paste credentials, cookies, authorization headers or customer data from `curl -v` or captures into reports.
- Do not disable TLS verification, firewalls or authentication to clear an error.
- A firewall change is a privileged action: confirm the owner, scope, and rollback.
- Packet capture requires privilege; use the least privilege that works and do not leave a capture running.
- Be careful with `tcpdump` filters that accidentally capture other tenants on shared infrastructure.

**Operations**

- Name the host, network and time for every observation.
- Preserve evidence before restarting, flushing or changing anything.
- Keep a change log with rollback.
- Prefer one variable at a time.
- State confidence: observed, inferred, or unknown.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong layer | Chasing DNS when the port is filtered | Walk the ordered path; stop at first failure. |
| Vantage mismatch | Works from laptop, fails from pod | Repeat from the affected context; note namespace/route. |
| Cache | Old answer or connection pool | Query authoritative; use a fresh client; check TTL. |
| MTU | Connect ok, handshake or large response hangs | Test increasing payload sizes; inspect ICMP; do not lower MTU blindly. |
| TLS timeout | ClientHello sent, no ServerHello | Check SNI, middlebox, server load, clock; compare with `openssl s_client`. |
| Asymmetric path | Handshake completes, data stalls | Capture both sides; check return route/NAT. |
| Capture on wrong interface | No packets seen | List interfaces, capture inside the right namespace/container. |
| Lockout | Firewall/route change removes access | Second path, timed rollback, console; restore saved ruleset. |
| Unredacted capture | Secret data in a file or report | Delete, restrict, redo with a narrow filter. |
| Unverified claim | "Should be open now" | Re-run the same test; mark unverified if it cannot be run. |

When blocked, report what could not be observed, why, what access would unblock it, and what risk remains.

## Verification and completion criteria

- The symptom is stated with command, host, network and time.
- Each path step is recorded as passed, failed or not tested.
- The first failing hop and its class are named.
- A second, independent observation confirms it (capture, log, counter or another vantage point).
- Any change has a saved baseline, exact rollback, second access path and explicit confirmation.
- The same test was re-run after the change; unrelated access still works.
- Captures are redacted or deleted, and reports contain no secrets.
- Unverified hops are listed.

Complete when the requester can answer from the record: what failed, where, how it is proven, what changed, how it is reversed, and what remains unknown.

## Related first-party skills

- `networking` — family entry for the whole path and child selection.
- `networking-protocols` — record types, HTTP versions, TLS/SNI/ALPN, TCP and WebSocket mechanics.
- `networking-topology` — addresses, routes, NAT, VPN/mesh, segmentation and load-balancer placement.
- `linux-networking`, `linux-security`, `linux` — host stack, sockets, firewall rules and access.
- `reverse-proxy-*` — proxy-side routing, TLS and configuration.
- `security`, `security-secrets` — exposure, identity and credential handling during diagnosis.
- `reliability-incident-response`, `reliability-rollback` — production incident process and rollback.
- `observability` and `observability-logging` — logs, metrics and traces that corroborate a capture.
- `kubernetes-networking` — when the affected context is a pod or service.
- `cloud`, `cloud-security`; `aws-networking` (planned) — provider network and security-group context.

If a named skill is unavailable, use this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. Diagnostics depend on the exact vantage point, tool versions and environment, so a generic external skill cannot substitute for evidence. The first-party fallback is this skill and its references; man pages for the installed tools and vendor documentation remain authoritative.

## Sources

Opened or referenced 2026-12-08. Versions are discovery targets.

- dig(1), BIND 9.20.31 (2026-11-18): https://man.archlinux.org/man/dig.1
- ss(8), iproute2 7.1.0-1 (Debian testing): https://manpages.debian.org/testing/iproute2/ss.8.en.html
- curl, *Download* (8.23.0, 2026-10-14): https://curl.se/download.html
- tcpdump.org, *TCPDUMP & LIBPCAP* (tcpdump 4.99.7, libpcap 1.11.1): https://www.tcpdump.org/
- mtr(8), *network diagnostic tool*: https://linux.die.net/man/8/mtr
- IANA, *Service Name and Transport Protocol Port Number Registry* (2026-11-30): https://www.iana.org/assignments/service-names-port-numbers
- IETF, RFC 9293 (TCP, August 2022): https://www.rfc-editor.org/rfc/rfc9293.html
- IETF, RFC 9846 (TLS 1.3, July 2026): https://www.rfc-editor.org/rfc/rfc9846.html
- Tailwind/nftables and iptables man pages: https://netfilter.org/documentation/

## Reference map

| File | Load when |
|---|---|
| [Reachability](references/reachability.md) | You are ordering `dig`, `mtr`, `ss` and `curl -v` checks and reading their output. |
| [Packet evidence](references/packet-evidence.md) | You need a `tcpdump` capture, filter, or help reading TCP flags and retransmits. |
| [DNS failures](references/dns-failures.md) | A name fails and you must separate NXDOMAIN, NODATA, SERVFAIL, timeout and cache. |
| [Firewall changes](references/firewall-changes.md) | A rule must change and you need a rollback-safe procedure with confirmation. |
| [Sources](references/sources.md) | You need the man page, RFC or registry behind a claim. |

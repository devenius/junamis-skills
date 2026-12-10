# Failure modes at the family level

## When to load this reference

Load this when a networking symptom is ambiguous, when a past fix may have masked the cause, or when a proposed change could become an incident.

## 1. Misattribution

The most common failure is fixing the wrong layer. Signals:

- A change "worked" but nobody re-ran the original failing check.
- The evidence is a tool's summary ("DNS is fine") rather than its output.
- Different people tested from different vantage points and compared results.

Recovery: restate the symptom as a path, re-run resolve, connect, handshake and request separately, and stop at the first failure.

## 2. Caching and stale state

DNS caches, negative caches, browser and proxy caches, connection pools, and kernel neighbour entries can each make a change look ineffective or a fault look intermittent. Compare authoritative and resolver answers, note TTLs, and test with a fresh client or an explicit resolver. Do not conclude "the change did not work" while a cache still serves the old answer.

## 3. Asymmetry and stateful devices

Forward and return paths that differ break NAT and stateful firewalls; a connection can open and then hang. Check `traceroute`/`mtr` in both directions where possible, and inspect the stateful device's counters, not only the endpoints.

## 4. MTU and fragmentation

Path MTU discovery can be blocked by ICMP filtering. Symptoms: TCP connects, TLS handshake or large responses hang, small requests succeed. Test with progressively larger payloads (`ping -M do -s <size>`) and inspect ICMP "fragmentation needed" messages. Changing the MTU is a hypothesis to confirm, not a first move.

## 5. Trust-boundary errors

- Trusting `X-Forwarded-For`, `Forwarded` or `Host` from the client-facing hop.
- Assuming a private address means authorized.
- Turning off certificate verification to clear an error.
- Allowing `0.0.0.0/0` ingress because "it is only temporary".
- Capturing or pasting production traffic without redaction.

Recovery: restore the boundary, scope the rule to the known source, and record the exception with an owner and expiry.

## 6. Change without rollback

A firewall, route, DNS or proxy change that removes access is an outage. Before applying:

1. Save the current configuration.
2. Write the exact reversal command and test it mentally.
3. Keep a second, independent session open.
4. Agree a timed rollback.
5. Get explicit confirmation from the owner.
6. Apply the smallest change and verify from the same vantage point.

## 7. Unverifiable claims

"This should fix it" is not evidence. Mark each hop inspected or assumed, and never present an unrun check as passed. If you cannot reach a vantage point or lack permission, say so and name what would unblock it.

## 8. Handoff table

| Situation | Route to |
|---|---|
| Protocol semantics or version negotiation | `networking-protocols` |
| Address plan, route, NAT, segmentation | `networking-topology` |
| Mesh overlay, tailnet ACL, subnet router, exit node | `networking-mesh-vpn` |
| Need evidence for which hop fails | `networking-diagnostics` |
| Proxy placement, routing, TLS termination | `reverse-proxy*` |
| Host stack, sockets, local firewall | `linux-networking` |
| Identity, policy, secrets, threat model | `security`, `security-secrets`, `security-threat-modeling` |
| Cloud network or security group | `cloud`, `cloud-security`; `aws-networking` |
| Cluster or pod path | `kubernetes-networking` |
| Production incident and rollback | `reliability-incident-response`, `reliability-rollback` |

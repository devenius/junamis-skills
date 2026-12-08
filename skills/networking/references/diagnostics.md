# Diagnostics: choosing a check

## When to load this reference

Load this when you know roughly which layer is suspect and need the cheapest read-only check that produces evidence. `networking-diagnostics` owns the full triage procedure, failure classes and the safe firewall-change method; this file is the family-level selection guide.

## 1. Order of checks

```text
resolve → route → connect → handshake → request → response
```

Run them in order and stop at the first failure. Running a capture before a simple resolve wastes time; running a request before confirming the port hides the transport failure inside an application error.

## 2. Check selection

| Question | Check | Evidence it produces |
|---|---|---|
| Does the name resolve, and to what? | `dig +short name`, `dig name A`, `dig name AAAA` | Answer, TTL, CNAME chain |
| Is the resolver or the zone at fault? | `dig @<resolver> name`, then `dig @<authoritative> name` | Difference between cached and authoritative |
| Which resolver is configured? | `resolvectl status`, `cat /etc/resolv.conf` | Search domains, per-link servers |
| Is the address reachable? | `ping -c 4 addr` (may be filtered) | ICMP reachability, RTT, loss (not proof of port) |
| Where is loss or latency? | `mtr -rw -c 10 name` | Per-hop loss and RTT |
| Is something listening? | `ss -lntp` on the target | Bound address, port, process |
| Is the port open end to end? | `curl -v telnet://host:443` or `nc -zv host 443` | Connect success or refusal/timeout |
| What does HTTP/TLS say? | `curl -v https://name/`, `curl -vk` only for inspection | DNS, connect, TLS, status, headers |
| Which certificate is served? | `openssl s_client -connect host:443 -servername name` | Chain, SNI, ALPN, dates |
| Is a packet arriving or leaving? | `tcpdump -ni iface host H and port P` | SYN/SYN-ACK/RST/retransmit evidence |
| Is it an MTU problem? | `ping -M do -s <size>` or large request test | Fragmentation behaviour |
| Is it a firewall drop? | Counters on the enforcing device, then capture both sides | Drop vs reject vs no route |

## 3. Reading the common signatures

- **Timeout on connect, no SYN-ACK, SYN seen at the target:** return path or inbound filter.
- **Timeout on connect, no SYN at the target:** route, NAT, or egress filter before the target.
- **Connection refused (RST):** reached the host, nothing listening, or a reject rule.
- **SYN then repeated SYNs:** packet loss or a black hole; check both directions.
- **Handshake begins then stalls:** MTU, TLS timeout, or a middlebox; test with a larger ClientHello (SNI) and smaller records.
- **Certificate error only from some clients:** SNI mismatch, missing intermediate, expired chain, or client clock.
- **Resolves externally but not internally (or the reverse):** split-horizon DNS, search domain, or cache.

## 4. Capture hygiene

- Filter by host and port; capture the minimum.
- Capture on both sides when possible: what leaves and what arrives are different facts.
- Record interface, filter, start time and duration.
- Treat payloads as sensitive: redact, restrict file permissions, and delete after analysis.
- A capture without the right interface (for example, inside a container namespace) can show nothing while traffic flows elsewhere.

## 5. What a check cannot prove

- ICMP success does not prove a TCP port is open; ICMP failure does not prove it is closed.
- A successful `curl` from one host does not prove the service is healthy for others.
- `ss` on the target shows the listener, not the path to it.
- Absence of packets in a capture may mean the wrong interface, not absence of traffic.
- A green health check may only test a local endpoint, not the full dependency chain.

## 6. Before a state-changing diagnostic

Some diagnostics change state: firewall rule changes, route changes, disabling a NIC, flushing caches. Before any of them, record the current configuration, the exact reversal, a second access path, and get explicit confirmation from the owner. Rollback detail for firewall changes lives in `networking-diagnostics`.

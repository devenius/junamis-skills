# Packet evidence with tcpdump

## When to load this reference

Load this when higher-level tools disagree or give no answer, and you need to see what actually crossed an interface.

## 1. Capture safely

```bash
sudo tcpdump -ni any -c 50 host 203.0.113.10 and port 443
sudo tcpdump -ni eth0 -w /tmp/opencode/cap.pcap host 203.0.113.10 and port 443
sudo tcpdump -r /tmp/opencode/cap.pcap -nn
```

- `-n` no name resolution (faster, avoids DNS noise), `-i` interface, `-c` count, `-w` write to file, `-r` read.
- Capture the minimum: a host and port filter. Avoid capturing other tenants' traffic on shared hosts.
- Payloads are sensitive. Restrict file permissions, redact, and delete when done.
- Capture on the right interface and in the right namespace. In containers, `nsenter` into the network namespace or run inside it; `any` may not show what you expect.
- Packet capture needs privilege (`CAP_NET_RAW`). Prefer a short, filtered capture over a long open one.

## 2. Filters worth knowing

| Intent | Filter |
|---|---|
| One host | `host 203.0.113.10` |
| One port | `port 443` |
| Host and port | `host 203.0.113.10 and tcp port 443` |
| Only SYN | `tcp[tcpflags] & tcp-syn != 0` |
| Only RST | `tcp[tcpflags] & tcp-rst != 0` |
| ICMP (incl. fragmentation needed) | `icmp` / `icmp6` |
| DNS | `udp port 53 or tcp port 53` |
| Exclude SSH noise | `not port 22` |

Read `pcap-filter(7)` for the installed libpcap; syntax is stable but extensions exist.

## 3. Reading TCP flags

| Flag | Meaning |
|---|---|
| `S` | SYN |
| `S.` | SYN-ACK |
| `.` | ACK |
| `P.` | PSH-ACK (data) |
| `F.` | FIN-ACK |
| `R` / `R.` | RST / RST-ACK |

Interpretation:

- `S` leaving, no `S.` returning → inbound drop or no listener side reply; check the target and the return path.
- `S`, `S.`, then `R` from client → client rejected the connection (rare) or port unreachable semantics.
- `S` retransmitted at 1 s, 2 s, 4 s → no reply; classic timeout.
- `S.` then `R` from client → the client got a SYN-ACK but sent RST (often no listener after all, or a firewall reject with RST).
- Data packets retransmitted → loss; check both directions.

## 4. MTU evidence

Large packets missing while small ones pass, or ICMP `fragmentation needed` present/absent, is the signature. Capture ICMP too (`icmp or icmp6`). If the ICMP is filtered, PMTUD fails silently.

## 5. Where to capture

| Place | Shows | Misses |
|---|---|---|
| Client host | What the client sent and received | Server-side drops |
| Edge / proxy | What reached the proxy | Origin path |
| Origin host | What arrived at the origin | Earlier drops |
| Both ends | The difference, which localises the drop | Nothing on the path itself |

Capture on both ends when possible: a packet that leaves but never arrives is a path problem, not an application problem.

## 6. Correlate

- Match timestamps across hosts (check clock sync first).
- Compare with `ss` connection states and application logs.
- Note retransmission timing to distinguish loss from an application that never replied.
- Keep the capture file, the filter and the interpretation together.

## 7. Cleanup

```bash
ls -l /tmp/opencode/cap.pcap
rm /tmp/opencode/cap.pcap
```

Delete captures that are no longer needed, especially those containing payloads.

## 8. Version notes

tcpdump 4.99.7 (2026-09-21) with libpcap 1.11.1 (2026-11-24) are the current releases observed. Older tcpdump may lack newer protocol dissectors and flags such as the Accurate ECN bit; filter syntax is broadly stable. Check `tcpdump --version`.

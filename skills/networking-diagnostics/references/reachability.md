# Reachability checks

## When to load this reference

Load this when you need the right read-only command for each step of the path, and how to read its output without over-claiming.

## 1. Resolve

```bash
dig +short api.example.com A
dig +short api.example.com AAAA
dig api.example.com            # full answer, rcode, flags
dig @1.1.1.1 api.example.com    # bypass the local resolver
dig @ns1.example.com api.example.com   # ask the authoritative server
resolvectl status              # per-interface resolvers and search domains (systemd-resolved)
resolvectl query api.example.com
```

Read: rcode, answer records, CNAME chain, TTL, and whether the answer differs by resolver.

## 2. Route and path

```bash
ip route get 203.0.113.10
ip -6 route get 2001:db8::1
mtr -rw -c 10 203.0.113.10
mtr -6 -rw -c 10 2001:db8::1
traceroute -n 203.0.113.10
ping -c 4 203.0.113.10
```

Read: selected gateway and interface; per-hop loss and RTT. Loss that appears at one hop and continues is meaningful; loss at one hop that disappears later is often ICMP rate limiting on that router. `mtr` shows both forward path and, indirectly, return behaviour; asymmetry still needs captures.

## 3. Listener and port

```bash
ss -lntp                       # TCP listeners with process (needs privilege for others' processes)
ss -lnup                       # UDP listeners
ss -tan state established
curl -v telnet://203.0.113.10:443
nc -zv 203.0.113.10 443
```

Read: whether anything is bound, on which address, and what the connect result is:

- `Connection refused` → host reached, RST returned: nothing listening or a reject rule.
- `Connection timed out` → no reply: drop rule, route, or host down.
- `No route to host` → routing/ARP failure on the local segment.
- Success → transport works; move to handshake.

## 4. TLS and HTTP

```bash
curl -v https://api.example.com/health
curl -v --resolve api.example.com:443:203.0.113.10 https://api.example.com/health
openssl s_client -connect 203.0.113.10:443 -servername api.example.com -alpn h2
curl -sS -o /dev/null -w '%{time_namelookup} %{time_connect} %{time_appconnect} %{time_starttransfer} %{time_total}\n' https://api.example.com/
```

`curl -v` prints each phase: DNS, connect, TLS handshake, request, response. The first phase that stalls is the finding. `--resolve` tests a host without changing DNS. The timing format separates name lookup, TCP connect, TLS, first byte and total, which distinguishes a slow resolver from a slow origin.

## 5. MTU

```bash
ping -M do -s 1472 203.0.113.10   # 1472 + 8 ICMP + 20 IP = 1500
ping -M do -s 1400 203.0.113.10
ping -6 -M do -s 1232 2001:db8::1
ip link show                     # current mtu
```

Bisect the size. A size that works and a larger one that fails (with "message too long" or no reply) indicates a path MTU limit. IPv6 has a 1280-byte minimum; tunnels reduce it further.

## 6. Clock and identity

```bash
date -u
openssl s_client -connect host:443 -servername name </dev/null 2>/dev/null | openssl x509 -noout -dates -subject -ext subjectAltName
```

Certificate failures are often a client clock or a missing intermediate, not an expired server certificate.

## 7. Recording results

```text
Vantage point (host, network, namespace):
Command:
Time (UTC):
Output (trimmed):
Interpretation:
Confidence: observed / inferred
Not tested:
```

Never generalise one vantage point to another. A pod, a laptop and an edge node can have different resolvers, routes and firewalls.

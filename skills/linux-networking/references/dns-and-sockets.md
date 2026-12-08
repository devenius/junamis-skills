# DNS resolution and socket ownership

## When to load this reference

Load when a name resolves differently for different tools or hosts, when a service listens but cannot be reached, or when bind address, socket state, backlog or namespace ownership is the question. It covers the resolver path and the listening-socket view; firewall and routing are in [Layer diagnosis](layer-diagnosis.md).

## Resolver path

Name resolution is a chain, not a file. Determine which element is authoritative for this host.

| Element | Check | Owns |
|---|---|---|
| `/etc/nsswitch.conf` | `grep '^hosts' /etc/nsswitch.conf` | Order of files, DNS, mDNS, systemd and other sources |
| `/etc/hosts` | `getent hosts <name>` | Static overrides; checked before DNS when `files` is first |
| `/etc/resolv.conf` | `cat /etc/resolv.conf`; `ls -l /etc/resolv.conf` | Nameservers, search list, `ndots`, options — if it is real and not a symlink |
| systemd-resolved | `resolvectl status`; `resolvectl query <name>` | Stub resolver, per-link DNS, cache, DNSSEC state |
| NetworkManager / DHCP client | `nmcli device show`; lease files | What writes the resolver configuration |
| Container runtime | `/etc/resolv.conf` inside the container; runtime config | Per-container resolver, embedded DNS |
| Application | library, connection string, custom resolver | Whether the application uses the system path at all |

Editing `/etc/resolv.conf` on a host where systemd-resolved or NetworkManager owns it changes nothing durable. Trace the owner first.

### Comparison probes

```bash
getent ahosts example.internal        # glibc path, includes nsswitch and search
getent hosts example.internal         # single-address form
resolvectl query example.internal     # systemd-resolved path and cache
dig +short example.internal A
dig +short example.internal AAAA
dig example.internal @192.0.2.53      # bypass local resolver
```

`dig` talks to a DNS server directly. `getent` follows the host's configured stack. They can legitimately disagree; that disagreement is the finding.

## Search domains and ndots

`search` appends domains to unqualified names. `ndots:n` controls how many dots a name must contain before it is tried as absolute first.

```text
search corp.example internal.example
options ndots:5
```

With `ndots:5`, `api.prod` (one dot) is tried as `api.prod.corp.example`, then `api.prod.internal.example`, then absolute. Consequences:

- A short name can resolve to an unintended host in a search domain.
- Extra queries add latency and can hit a slow or dead domain first.
- A negative cached answer for the expanded name can mask a later fix.
- Fully qualified names with a trailing dot remove ambiguity: `api.prod.example.`

Decision rules:

- Critical dependencies use fully qualified names.
- Do not raise `ndots` to "make it work"; fix the search list or the name.
- After changing resolver configuration, flush the cache through the owning service and re-test both `getent` and the application.

## IPv4, IPv6 and dual stack

| Observation | Meaning |
|---|---|
| A record only | IPv4-only service; IPv6 clients fail unless they fall back |
| AAAA record but no IPv6 route | Connection attempts may stall before falling back |
| Listener on `0.0.0.0` only | IPv4 only; IPv6 clients are refused |
| Listener on `[::]` with `IPV6_V6ONLY=0` | May accept IPv4-mapped traffic; confirm on the installed kernel |
| Resolution order differs between tools | `getaddrinfo` sorting, RFC 6724 rules or resolver policy |

Test both families explicitly. "It resolves" is not "it connects over the family the client prefers".

## Socket states

| State | Meaning | Typical cause |
|---|---|---|
| `LISTEN` | Accepting new connections | Healthy listener |
| `ESTAB` | Established connection | Working flow |
| `SYN-SENT` | Client sent SYN, no reply | Drop, route, firewall |
| `SYN-RECV` | Server received SYN, handshake incomplete | Return path or backlog |
| `TIME-WAIT` | Connection closed, waiting | Normal; volume matters at scale |
| `CLOSE-WAIT` | Peer closed, local application has not | Application not closing sockets |
| `FIN-WAIT-1/2` | Local close in progress | Peer or application behaviour |
| `LAST-ACK` | Waiting for final ACK | Rare; investigate peer |

`ss -s` summarises counts. A large `TIME-WAIT` count is usually normal; ephemeral port exhaustion is the real limit to check.

## Bind addresses

| Bind | Reachable from | Note |
|---|---|---|
| `127.0.0.1` / `::1` | Same host only | Proxy or change bind, not firewall |
| Specific address | That interface only | Address removal breaks the listener |
| `0.0.0.0` | All IPv4 interfaces | Includes public interfaces |
| `[::]` | IPv6, plus mapped IPv4 if enabled | Check `IPV6_V6ONLY` |
| Unix socket path | Local processes with permission | Check path, permissions and SELinux/AppArmor label |

A service bound to a specific address that has moved (new DHCP lease, new VIP) appears "down" while the process runs. Compare the bind address with `ip -br addr`.

## Backlog and queue limits

```bash
ss -lnt
ss -lntp 'sport = :8080'
ss -s
```

- `Recv-Q` on a listener is the current accept backlog; a persistent non-zero value means the application is not accepting fast enough.
- `Send-Q` on a listener reports the configured backlog limit.
- Backlog overflow shows as client timeouts or resets while the process looks healthy.
- The effective limit is the smaller of the application's `listen()` argument and `net.core.somaxconn`; both must be adequate.

Do not raise kernel limits to compensate for an application that blocks in its accept loop.

## Ephemeral ports and TIME_WAIT

```bash
cat /proc/sys/net/ipv4/ip_local_port_range
ss -tan state time-wait | wc -l
ss -s
```

- Client-side exhaustion appears as intermittent connect failures to any destination, often under high churn.
- `TIME_WAIT` is a protocol requirement, not a leak. Reducing it globally can break late segments.
- Prefer connection reuse, pooling or additional source addresses over aggressive kernel tuning.
- `SO_REUSEADDR` lets a listener rebind after close; it does not let two live listeners share the same tuple.

## Unix domain sockets and socket activation

```bash
ss -x -p
systemctl list-sockets
systemctl status <socket-unit>
```

- A missing unix socket is often a permission or path problem, not a network problem.
- With socket activation, the socket unit owns the listening socket; the service unit may show no listener until the first connection.
- Check the socket unit's `ListenStream`, `SocketMode` and the service's `Sockets=`/`Service=` relation.
- SELinux or AppArmor can deny connect or bind on a path that has correct Unix permissions.

## Namespace and container ownership

```bash
ip netns list
ip netns exec <ns> ss -lntup
nsenter -t <pid> -n ss -lntup
ss -lntup -N <ns>
docker ps --format '{{.Names}} {{.Ports}}'
```

Rules:

1. Identify the process first (`ss -lntup` or the runtime's inspect output).
2. Read `/proc/<pid>/ns/net` to see whether it differs from the host.
3. Enter that namespace for every subsequent probe.
4. A published container port is a host-level listener created by the runtime; the application listener lives in the container namespace.

## Checklist

- [ ] Resolver owner identified, not assumed.
- [ ] `getent` and a direct query both recorded.
- [ ] Search domains and `ndots` read, not guessed.
- [ ] Both A and AAAA tested.
- [ ] Listener address, protocol, family and namespace confirmed.
- [ ] Backlog and queue values read before tuning.
- [ ] Cache flushed through the owning service after a change.
- [ ] Application resolution path verified separately from shell tools.

## Sources

Opened 2026-12-08.

- `resolv.conf(5)`, man-pages: `nameserver`, `search`, `ndots` and resolver options. https://man7.org/linux/man-pages/man5/resolv.conf.5.html
- `systemd-resolved.service`, systemd 262 manual: stub resolver, per-link configuration, cache and `resolv.conf` compatibility. https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html
- `ss(8)`, iproute2 man-pages: states, filters, `-s`, `-N`, `-i`. https://man7.org/linux/man-pages/man8/ss.8.html
- `ip-link(8)`, iproute2 man-pages: interface and address attributes. https://man7.org/linux/man-pages/man8/ip-link.8.html

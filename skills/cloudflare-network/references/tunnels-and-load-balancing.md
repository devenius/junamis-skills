# Tunnels and load balancing

## When to load this reference

Load when an origin must be connected without inbound ports, when traffic must fail over across origins, or when an outage could be caused by either.

## Cloudflare Tunnel

- `cloudflared` runs in the origin environment and opens outbound-only connections to Cloudflare. No inbound firewall port is required.
- A tunnel is a persistent object with a UUID. Multiple `cloudflared` processes (connectors) can serve one tunnel, each connecting to the nearest data center.
- DNS routes traffic to the tunnel; the origin service is defined in the tunnel's ingress configuration or the dashboard.
- Because there is no inbound listener, Authenticated Origin Pulls does not apply. Connector credentials authenticate the origin.

### Discovery

```bash
cloudflared --version
cloudflared tunnel list
cloudflared tunnel info <name-or-uuid>
```

Check connector health, the ingress rules, and whether the DNS record actually points at the tunnel. A tunnel with zero healthy connectors produces 5xx errors even though DNS resolves.

### Safety

- Run the connector as a supervised service, not an interactive shell, for anything production.
- Keep a fallback access path; a broken tunnel can lock out the team.
- Rotate tunnel credentials like any secret and do not print them.
- Do not expose a private network through the tunnel without an access policy.

### Tunnel alongside a mesh overlay (Tailscale)

A Cloudflare Tunnel and a mesh overlay solve different problems, and mixing them is a topology decision:

- **Tunnel** gives an outbound-only path from the origin to Cloudflare's edge. It is the right tool when the application must be published through Cloudflare (public hostname, WAF, Access) without an inbound port.
- **Mesh overlay** (Tailscale/Headscale/WireGuard) gives private device-to-device reachability. It is the right tool for admin access and private services, not for publishing to the internet.

Patterns and cautions:

- A `cloudflared` connector can reach an origin over a tailnet address if the connector host is itself a member of that tailnet. The connector host then bridges two trust domains: harden it, keep it patched, and give it only the routes it needs. The origin still needs no inbound port.
- Do not run the Cloudflare One Client (WARP/Mesh) and `tailscaled` on the same host. Cloudflare documents that other VPN or mesh software competes for control of the system routing table, and running them simultaneously causes unpredictable behavior or total failure of traffic. Use separate hosts, or disable one client.
- MagicDNS names resolve only through the tailnet client and search domain. If the tunnel ingress target uses such a name, the connector host must have working tailnet DNS; a stable tailnet IP or an entry in the host's resolver is less fragile.
- A tailnet is reachability, not authentication. If a hostname is published through the Tunnel, Cloudflare Access or the application still decides who may use it.
- Trace in this order: connector health (`cloudflared tunnel info`), ingress rule, origin reachability from the connector host over the tailnet, then Cloudflare edge/DNS. Each layer has different evidence.

Cloudflare Mesh is now the default connector for private-network access, while Cloudflare Tunnel remains the public-application path; choose the connector for the job rather than treating them as interchangeable.

## Load Balancing

Load Balancing is an add-on product. Verify the account has it before planning around it.

Components to discover:

| Component | What to check |
|---|---|
| Pools | Endpoints, addresses, enabled/disabled state, weights |
| Monitors | Interval, timeout, expected status codes or body, retries, regions |
| Load balancer | Hostname, pools, fallback pool, steering policy, session affinity |
| Health | Current endpoint status and recent changes |

### Failure reasoning

- A monitor that is too strict drains a healthy pool; one that is too loose keeps a dead endpoint in rotation.
- Fallback pools can route to an origin that is not sized for full traffic.
- Geo or latency steering changes which users hit which pool; test from more than one region.
- Session affinity can pin a user to an unhealthy endpoint depending on configuration.

## Combined topology

A common production shape is: proxied DNS to a load balancer, pools pointing at tunnels or public origins, WAF in front. In that shape an outage can come from DNS, WAF, cache, load balancer, tunnel or origin. Trace in that order and record which layer failed.

## Verification

- Confirm endpoint health and the actual response from each pool where possible.
- Compare a direct request to the origin with a request through the edge.
- Record the time, hostname and evidence. Do not claim a failover test ran unless it did, and do not run one on production without approval.

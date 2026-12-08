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

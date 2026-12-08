# Segmentation and trust zones

## When to load this reference

Load this when you are defining which systems may talk to which, reviewing an exposure, or deciding where a proxy or load balancer belongs.

## 1. Define zones by sensitivity and peers

A trust zone is a set of systems with the same sensitivity and the same allowed peers. Zones are a policy concept; subnets, namespaces, accounts and security groups are enforcement mechanisms.

Typical zones:

| Zone | Contains | Allowed peers |
|---|---|---|
| Public edge | Load balancers, CDN origin, WAF | Internet inbound; backends outbound |
| Application | App servers, services | Edge inbound; data and dependencies outbound |
| Data | Databases, queues, object stores | Application inbound only |
| Management | Bastions, CI admin, observability | Controlled operator access; outbound to all with logging |
| Build | CI runners, artifact cache | Source and registry; limited deploy targets |
| User devices | Laptops, phones | Through mesh/VPN with policy |
| Partner | Third-party systems | Narrow, documented, directional |

For each ordered pair record: direction, port/protocol, purpose, owner, enforcement point and logging.

## 2. Default deny with explicit allow

- Start from deny both directions; add named allows.
- Prefer allow by identity (security group membership, service account, tag) over allow by wide CIDR.
- Separate inbound from outbound; most breaches need egress, so restrict it too.
- Deny all other traffic and log the deny at the boundary.
- Review exceptions for owner and expiry.

A rule set that is mostly allow-all with exceptions is hard to audit. A rule set that is mostly deny with named allows can be read.

## 3. East-west versus north-south

- **North-south:** client to service, across the edge. Usually the visible path.
- **East-west:** service to service, database, cache, mesh. Usually where lateral movement happens.

Segment east-west as deliberately as north-south. In clusters this may be NetworkPolicy or a service mesh; on VMs it may be host firewalls and subnets; in cloud it may be security groups per workload.

## 4. Ingress and egress design

- **Ingress:** one controlled entry per zone if possible, with TLS, authentication, rate limits and logging at the edge. Backends stay private.
- **Egress:** allow only required destinations and ports; use a proxy for HTTP(S) where it helps logging. An unrestricted egress path turns any compromise into an exfiltration path.
- **Management ingress:** separate from workload ingress, with stronger identity, source restriction and audit.
- **DNS:** private zones should resolve only where intended; a public wildcard can defeat a "private" service.

## 5. Is it actually private?

Check all of these, not one:

1. No public `A`/`AAAA`/`HTTPS` record, and no wildcard that matches the name.
2. No public IP attached to the service or its load balancer.
3. The process binds to a private interface or is fronted by a local proxy, not `0.0.0.0` on a public host.
4. The only path is a documented gateway (VPN, mesh, bastion, private link) with policy.
5. The gateway's ACL restricts principals, not just network reachability.
6. Egress from the service is also restricted.

A private DNS name alone is obscurity, not isolation.

## 6. Load balancer placement

Decide four things explicitly:

1. **Which zone the LB lives in** (edge, application, internal).
2. **Which zone the backends live in** and what source address they see.
3. **Where TLS terminates** (LB, backend, pass-through, or re-encrypt) and who holds keys.
4. **Whether forwarded headers are trusted** and by which hop.

Health checks should test something meaningful. A TCP connect check passes while the application is broken; an HTTP check against a shallow endpoint can also mislead. Match the check to the failure you want to catch.

## 7. Review checklist

- [ ] Zone map exists and matches the actual subnets/accounts/namespaces.
- [ ] Every allow has a purpose and an owner.
- [ ] Default deny is enforced and logged at each boundary.
- [ ] Management plane is separated from workload.
- [ ] Egress is restricted.
- [ ] Private services pass the six-point test.
- [ ] Load balancer zone, backend zone, TLS termination and header trust are documented.
- [ ] DNS cannot leak a private service to the public.
- [ ] IPv6 has the same policy as IPv4.
- [ ] Exceptions have an expiry.

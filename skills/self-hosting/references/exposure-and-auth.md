# Exposure and authentication

Load when deciding where a self-hosted service listens, who may reach it and what proves identity before it acts.

## Principle

Reachability and authorization are different controls. A VPN, tailnet or LAN changes *who can reach* a service; it does not decide *who is allowed to act* once reached. Configure both, and never let the network path be the only gate for an admin surface.

## Exposure path worksheet

For each service write the chain and the answer at every hop:

| Hop | Question | Evidence |
|---|---|---|
| Client | Browser, CLI, device, another service? | User agent, source address |
| Name | DNS record, hosts file, MagicDNS, tunnel hostname? | `dig`, resolver config |
| Ingress | Firewall, router port-forward, tunnel, VPN, tailnet? | `nft list ruleset`, `ufw status`, tunnel config |
| Proxy | Which proxy, which listener, what TLS, which headers? | Effective proxy config |
| Auth | App-native, forward-auth, OIDC, mTLS, none? | Login test, policy file |
| Service | Bind address and port, container network? | `ss -ltnp`, `docker inspect` |
| Data | Which store does it reach, with which credentials? | Volume and secret inventory |

If any hop is "unknown", that is the first task.

## Bind-address discipline

- Publish admin ports to `127.0.0.1` or a private interface, not `0.0.0.0`.
- If the proxy is the only intended entry, the service should not also be reachable directly; verify from another host.
- Docker `-p` can bypass host firewall assumptions by writing its own NAT rules. Check the effective path, not only the host firewall.
- Remove unused published ports rather than relying on a firewall in front of them.

## Authentication ladder

| Level | Mechanism | Appropriate for | Not sufficient for |
|---|---|---|---|
| None | Anonymous | Public read-only content, health probes without data | Anything administrative |
| App-native | Built-in accounts and sessions | Single-user tools with a maintained login | A fleet with many accounts you cannot audit |
| SSO gateway | Forward-auth or OIDC in front of the proxy | Multiple private apps, one identity plane | Machine-to-machine without scopes |
| SSO + MFA | Gateway with a second factor | Admin panels, sensitive data | Recovery design you have not tested |
| mTLS / workload identity | Certificate or signed service identity | Service-to-service, agents | Human users without a directory |

Use the lowest level that matches the data and the highest level for control planes. Admin panels should normally be reachable only privately *and* require authentication.

## Trusted-header rules

When a proxy asserts identity or client address:

- Exactly one trusted hop sets `X-Forwarded-For`, `X-Forwarded-Proto`, `X-Forwarded-Host` and any identity header; the edge strips client-supplied values rather than appending.
- Trust header values only from known proxy addresses/CIDRs. A service that trusts the header from everyone is trivially spoofed.
- Never let an identity header be client-settable. If the app trusts `Remote-User`, the app must be reachable only through the proxy and the proxy must overwrite that header.
- Cloud proxies may append to `X-Forwarded-For`; configure them to remove client IPs or the left-most value remains forgeable.
- Prefer a static proxy address on a dedicated network. Trusting an entire Docker network means any container on it can forge identity.

## Bootstrap checklist

Fresh instances are the most exposed they will ever be.

- Create the first admin immediately; do not leave a registration page open.
- Set a strong unique password, then enable MFA.
- Disable or remove default accounts and sample data.
- Bind to loopback before exposing anything.
- If the product uses a setup token or one-time claim window, treat it as a secret and close it after setup.
- Record who the admins are and how access is recovered.

## Verification

- From an untrusted host, an unauthenticated request to a protected service is denied or redirected.
- From a trusted host with a valid session, the same request succeeds.
- A request with a forged `X-Forwarded-For` or identity header from an untrusted source does not change the decision.
- The service is not reachable on any interface the record does not list.
- Admin bootstrap is closed: no open registration, no default password, MFA on.

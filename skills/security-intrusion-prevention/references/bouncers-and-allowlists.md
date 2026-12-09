# Bouncers and allowlists

## What a bouncer is

A Remediation Component ("bouncer") pulls decisions from the CrowdSec Local API and enforces them where the traffic is. The engine alone only detects. Typical choices:

| Enforcement point | Bouncer | Use when |
|---|---|---|
| Host firewall (L3/L4) | Firewall bouncer | SSH, database, SMTP, any non-HTTP service |
| nginx / Apache / OpenResty | Web-server bouncer | The app is behind that proxy and needs the real client IP |
| Traefik | Traefik plugin | Docker/Kubernetes with Traefik as the entry point |
| HAProxy | SPOA bouncer | High-throughput L7 inspection |
| Cloudflare | Cloudflare bouncer | The origin is hidden and the CDN is the edge |
| Blocklist mirror | HTTP blocklist | Appliances that consume an HTTP list |

Fail2ban's equivalent is a jail `action`, usually an iptables/nftables rule set, sometimes a proxy or notification action.

## Bouncer credentials

CrowdSec bouncer API keys are created on the Local API host:

```sh
sudo cscli bouncers add <name>
```

The key is shown once and cannot be retrieved later. Store it in a root-only file or the platform's secret mechanism, never in a repository. Use one key per bouncer so it can be revoked independently. `cscli bouncers list` shows enrolled bouncers and their activity.

## Choosing the chain

The enforcement point determines whether the rule sees the packet at all.

| Traffic | Chain that matters | Common mistake |
|---|---|---|
| Host service (sshd, postgres) | `INPUT` | None; standard jail works |
| Docker-published port | `DOCKER-USER` (or DOCKER chains) | Jail writes to `INPUT`, container port stays open |
| Proxy-fronted HTTP | Proxy middleware/bouncer | Firewall sees proxy IP, so every client looks the same |
| CDN-fronted site | CDN bouncer or origin allowlist + proxy bouncer | Origin reachable directly, bypassing CDN decisions |
| Kubernetes | Ingress bouncer or network policy | Banning a pod IP instead of the client IP |

Docker's port publishing uses NAT rules that bypass the host `INPUT` chain. Enforce in `DOCKER-USER` or at the reverse proxy. Verify with a counter or log entry, not by assuming the jail is effective.

When a proxy is the enforcement point, it must know the real client. That depends on overwriting untrusted forwarding headers at the edge. If it appends instead, an attacker can choose the value and get someone else banned.

## Allowlists: semantics differ

### CrowdSec

LAPI allowlists are IP/range lists that affect several paths:

- Local alerts from allowlisted IPs are dropped, with the action logged.
- Blocklist entries for those IPs are removed before database insertion.
- AppSec and bot detection bypass the allowlisted request entirely (refreshed every minute).
- `cscli` refuses to create a decision for an allowlisted IP unless a special flag is used.

Commands:

```sh
cscli allowlists create <name> -d "<description>"
cscli allowlists add <name> <ip-or-range> [-e <duration>] [-d "<note>"]
cscli allowlists inspect <name>
cscli allowlists remove <name> <ip-or-range>
```

Allowlists are IP-based. For rules based on other log fields (URL, user agent), CrowdSec offers parser whitelists or profile rules instead. Because an allowlisted IP skips AppSec completely, an allowlist is also a WAF bypass: keep it to infrastructure you truly trust.

### Fail2ban

`ignoreip` in a jail (or `[DEFAULT]`) is the allowlist. It accepts addresses and CIDR ranges, and is evaluated per jail. Verify with `fail2ban-client get <JAIL> ignoreip`. Adding to `ignoreip` does not automatically unban an IP already banned; unban it explicitly.

### Both

- Include IPv6 equivalents; an IPv4 allowlist does not protect the same host over IPv6.
- Include the office/VPN egress, monitoring, health checks and partner ranges only if they truly need exemption.
- Give every entry an owner and a reason. Expire temporary entries.
- Never allowlist a whole cloud provider or carrier to silence noise.

## Lockout safety

Before enforcing:

1. Confirm an out-of-band console or a second admin path.
2. Allowlist the admin source (with IPv6).
3. Keep a second admin account that is not subject to the same network ban.
4. Write the recovery commands down:
   ```sh
   fail2ban-client unban <IP>
   fail2ban-client set <JAIL> unbanip <IP>
   fail2ban-client banned
   cscli decisions list
   ```
   CrowdSec decisions are removed with `cscli decisions` commands per the installed version; read `cscli decisions --help` rather than guessing.
5. Test the recovery on a non-critical IP before you need it.
6. Start with short ban times and a single service.

If a ban removes your only session, stop changing configuration and use the console. Do not increase ban times while locked out.

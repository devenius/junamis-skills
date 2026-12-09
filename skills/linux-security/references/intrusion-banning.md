# Firewall-backed banning and lockout safety

## When to load this reference

Load when CrowdSec, Fail2ban or another log-driven engine enforces blocks through `iptables`, `nftables` or `ipset`, especially on a Docker host, or when enabling bans could remove your own access. Detection policy, scenarios, bouncer choice and allowlist strategy belong to `security-intrusion-prevention`; this reference owns the host firewall path and the access invariant around it.

## The access invariant comes first

A ban engine is an access-control change that acts without a human in the loop. Treat it like an SSH change:

- Name every path that must stay usable: current session, second session, management VPN, console or serial, provider out-of-band console, break-glass account.
- Allowlist the management source ranges in the engine **before** enabling enforcement, not after the first lockout.
- Start with a short `bantime` and a high `maxretry`, observe decisions, then tighten.
- Never use the path you are testing as the only way back in. A banned administrator cannot unban themselves.

## Where the packet actually goes

Ban rules only work in the chain the traffic traverses. This is the most common silent failure.

| Service reaches the host as | Packet path | Ban belongs in |
|---|---|---|
| Host process (sshd, host nginx) | `INPUT` | `INPUT` (or a dedicated chain jumped from it) |
| Container with a published port | `PREROUTING` DNAT, then `FORWARD` | `DOCKER-USER` (iptables) or the forward hook (nftables) |
| Docker with its nftables firewall backend | forward hook | a forward-hook chain |
| Direct-routed container address | `raw` `PREROUTING`, dropped before filter | not reachable by a `DOCKER-USER` rule |

Docker documents `DOCKER-USER` as the placeholder for user rules processed before its own `DOCKER-FORWARD` and `DOCKER` chains (Docker documentation, fetched 2026-12-09). A ban appended to `FORWARD` or placed in `INPUT` is processed too late or not at all for published container ports.

At `DOCKER-USER` the destination has already been DNAT'd. Match the **container** port, not the published port: for `-p 8080:80`, the rule sees port 80. When in doubt use an all-ports action.

IPv4 and IPv6 are separate rule sets. A ban engine that only writes IPv4 leaves an IPv6 path open.

## iptables and ipset

```bash
iptables -V                 # prints nf_tables when the frontend is nft-backed
iptables -S                  # full rule dump, IPv4
ip6tables -S                # IPv6 is separate
ipset list                  # sets used by ban actions
```

- Determine which frontend the engine and Docker both use. `iptables-legacy` and `iptables-nft` write different rule stores; mixing them while inspecting only one makes bans look applied when they are not. CrowdSec documents `iptables -V` showing `nf_tables` as the indicator of an nftables-backed system (CrowdSec firewall bouncer documentation, 2026).
- Keep ban rules in a chain owned by the engine, jumped from the intended hook. Do not hand-edit rules the engine will rewrite.
- Prefer an ipset or nftables set over one rule per address; large per-IP rule lists slow packet processing and make cleanup error-prone.
- Rules are runtime state. Decide how they are reapplied at boot and after a firewall reload, and check the order against Docker startup.

## nftables

```bash
nft list ruleset            # tables, chains, hooks, priorities, sets
nft list set inet <table> <set>
```

- A base chain is defined by its hook and priority, not by its name. A chain called `DOCKER-USER` on the input hook does nothing for forwarded container traffic.
- To filter container traffic, place a chain on the forward hook at a priority that runs before Docker's filter chains, or use Docker's own user chain where one exists.
- Sets with element timeouts let bans expire without a second cleanup job; verify that the engine actually sets a timeout.
- Do not mix raw `nft` rules with `iptables-nft` rules without knowing which tables each tool writes. Inspect with both `nft list ruleset` and `iptables -S`.

## CrowdSec firewall bouncer

CrowdSec 1.8.3 was released 2026-12-07. The security engine and the firewall bouncer are separate packages; the bouncer applies decisions from the local API.

- `mode` is `iptables`, `nftables`, `ipset` or `pf`. In `iptables` mode the bouncer manages ipsets; `ipset` mode only manages set contents you created.
- `iptables_chains` lists where rules are inserted. CrowdSec's documentation says to add `DOCKER-USER` when a dockerized application accepts remote connections on an exposed port:
  ```yaml
  iptables_chains:
    - INPUT
    - DOCKER-USER
  ```
- `deny_action` is `DROP` or `REJECT` (default `DROP`); `deny_log` logs dropped packets with a prefix. Logging every drop can be noisy under a flood.
- Allowlist management paths first. Adding an address also removes existing decisions for it (CrowdSec allowlists documentation, 2026):
  ```bash
  cscli allowlists create admins -d "Admin IPs"
  cscli allowlists add admins 192.0.2.10 -d "office"
  ```
- Inspect and remove decisions:
  ```bash
  cscli decisions list
  cscli decisions delete --ip 192.0.2.10
  cscli metrics show bouncers
  ```

## Fail2ban

Fail2ban 1.1.1 was released 2026-08-15. It edits firewall rules for addresses that exceed a filter's match count.

```ini
[DEFAULT]
ignoreip = 127.0.0.1/8 ::1 192.0.2.0/24
bantime  = 10m
findtime = 10m
maxretry = 5

[sshd]
enabled  = true
backend  = systemd
```

- `ignoreip` is the allowlist. Set it to the real management ranges and re-check it when the office or VPN range changes.
- Use the shortest useful `bantime` during rollout; `bantime.increment` is a deliberate choice, not a default.
- For published container ports, set the jail's chain to `DOCKER-USER` and choose an all-ports or multiport action, for example:
  ```ini
  [nginx-http-auth]
  enabled   = true
  logpath   = /var/log/nginx/error.log
  banaction = iptables-allports
  chain     = DOCKER-USER
  ```
  Check the action file in the installed release: putting `chain=` in the action brackets can be overridden by the jail's own value. Some 1.1.x action files accept a chain list; older releases need one chain per jail.
- The nftables action must be placed on the correct hook (forward for container traffic); renaming an input-hook chain is not enough.
- Inspect and reverse:
  ```bash
  fail2ban-client status <jail>
  fail2ban-client -d                 # resolved configuration and actions
  fail2ban-client set <jail> unbanip 192.0.2.10
  ```

## Boot order and persistence

A ban engine that restores bans before Docker has created `DOCKER-USER` fails its iptables commands. Order the units:

```ini
# systemctl edit fail2ban
[Unit]
After=docker.service
```

After a reboot, verify that the engine is running, its chains exist, and a known decision is present. Do not assume systemd ordering or a firewall service restored the rules.

## Lockout-safe rollout

1. Record the access paths and allowlist the management ranges.
2. Run observe-only or with a short ban time; confirm the engine reads the intended log.
3. Confirm the parsed client address is the real client, not a proxy or CDN address (see `reverse-proxy-security` for forwarded-header trust).
4. Trigger a ban from a controlled source you are willing to lose, such as a phone hotspot.
5. Prove the banned source is blocked and the management path is not.
6. Prove host SSH and the container application still work from the management path.
7. Increase ban time only with evidence, and write the exact unban and rollback commands.

Rollback, in order: unban the address, stop the jail or bouncer, stop the engine, flush only the engine's chain, restore the previous firewall state. Keep a console path open through all of it.

## Failure modes

| Failure | Symptom | Recovery |
|---|---|---|
| Ban in the wrong chain | `fail2ban-client` or `cscli` shows the ban, service still answers | Move the rule to `DOCKER-USER` or the forward hook; verify with `iptables -L DOCKER-USER -n` or `nft list ruleset` |
| Banned the CDN or proxy | Many users blocked, or no attacker blocked | Fix client-IP resolution in the proxy log first, then unban the proxy range and allowlist it deliberately |
| Admin locked out | Your own address rejected | Console or provider console, unban, then allowlist the management range before re-enabling |
| Engine started before Docker | Chain does not exist; action errors in the journal | Add `After=docker.service`, restart the jail |
| Rules lost after reboot or reload | Bans present in the engine, absent in the firewall | Reapply, fix persistence and ordering, test a reboot |
| Mixed iptables backends | Rules visible with one tool, not the other | Standardize on the backend Docker uses; inspect with the matching tool |
| Wrong port matched | Container port published as another number is not blocked | Use the container port or an all-ports action |
| IPv6 bypass | Attacker reaches the service over IPv6 | Add IPv6 rules or disable IPv6 on that path deliberately |
| Stale bans | Old addresses stay blocked after the incident | Review decisions and sets; expire or flush the engine's chain |
| Log unreadable | No matches, empty jail status | Fix file permissions or the container log mount; test the filter against a sample line |

Never flush a whole firewall to recover a ban. Remove the engine's rules and restore the previous state.

## Verification

- Ban engine status and decision list match the firewall (`fail2ban-client status`, `cscli decisions list`).
- The ban appears in the chain container traffic actually traverses (`iptables -S DOCKER-USER`, `nft list ruleset`).
- A controlled banned source is blocked; the management source is not.
- Host SSH and the protected application were tested after the rule was active.
- The allowlist contains the current management ranges and is reviewed on change.
- A reboot test shows the rules return in the right order.

## Boundaries

- Ban policy, scenarios, bouncer selection, allowlists and false-positive review: `security-intrusion-prevention`.
- Proxy trust and access-log client address: `reverse-proxy-security`.
- Host firewall design, routing and listening ports: `linux-networking`.
- Container privilege and runtime isolation: `docker-security`.

## Sources

Opened 2026-12-09.

- CrowdSec release 1.8.3, 2026-12-07: https://github.com/crowdsecurity/crowdsec/releases
- CrowdSec firewall bouncer documentation (modes, `iptables_chains`, nftables): https://docs.crowdsec.net/u/bouncers/firewall/
- CrowdSec allowlists documentation: https://docs.crowdsec.net/docs/local_api/centralized_allowlists/
- CrowdSec false-positive recovery ("I banned myself"): https://docs.crowdsec.net/u/troubleshooting/false_positives/
- Fail2ban release 1.1.1, 2026-08-15: https://github.com/fail2ban/fail2ban/releases
- Fail2ban README and `jail.conf` documentation: https://github.com/fail2ban/fail2ban
- Docker, "Docker with iptables" — `DOCKER-USER`, DNAT and published ports: https://docs.docker.com/engine/network/firewall-iptables/
- nftables wiki (hooks, sets, element timeouts): https://wiki.nftables.org/
- `iptables-extensions(8)`, `nft(8)`, `ipset(8)`, `iptables(8)` manual pages.

---
name: security-intrusion-prevention
description: "Deploy and review log-driven intrusion prevention with CrowdSec and Fail2ban: log acquisition, parsers and scenarios, bouncer/firewall enforcement, allowlists, false-positive control, lockout safety and the boundary with WAF and reverse-proxy logs. Use when brute-force or scanning traffic must be detected and blocked, when bans are hitting the wrong clients, or when an IPS is being added to a self-hosted stack."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: security
  category: security-identity
  kind: capability
---

# Security intrusion prevention

## Purpose and activation

Outcome: a log-driven detection and enforcement loop with known log sources, reviewed parsers and scenarios, a scoped bouncer, tested allowlists, a documented false-positive procedure and a proven way out if the tool bans an administrator. Detection without an enforcement path is only monitoring; enforcement without an escape path is an outage waiting to happen.

Activate when:

- SSH, a web login, a mail service or an exposed proxy is being brute-forced or scanned.
- You are adding CrowdSec or Fail2ban to a self-hosted host or container stack.
- Bans are hitting legitimate clients, carriers, health checks or your own office.
- You need to decide between firewall, reverse-proxy or CDN enforcement.
- Proxy logs are the input and you must establish which client address is trustworthy.
- You must review an existing jail, scenario, bouncer or allowlist configuration.

## When not to use

- **Request-level attack detection and virtual patching inside HTTP.** Use `security-web-security` and the AppSec/WAF documentation; an IPS that only bans IPs is coarser than a WAF.
- **Proxy TLS, header hygiene and trusted-proxy configuration as such.** Use `reverse-proxy-security`; this skill consumes its client-address decision.
- **Host firewall mechanics, nftables/iptables structure or Docker chain ordering in depth.** Use `linux-security` and `linux-networking`.
- **Log pipeline design, retention, shipping and querying.** Use `observability-logging`.
- **Application authentication, sessions or authorization.** Use `authentication` and `authentication-authorization`; banning an IP is not a login control.
- **Active incident containment or forensics after a compromise.** Use `reliability-incident-response`; preserve evidence and do not let a ban tool delete logs.
- **Writing exploit traffic or running an authorized red-team engagement.** Out of scope without written authorization and an isolated target.
- **A full threat model or security audit.** Use `security` or `security-auditing`.

## Project discovery

| Area | What to establish |
|---|---|
| Product and version | CrowdSec, Fail2ban, the bouncer/firewall backend, and the proxy; exact versions. Rule and parser behavior changes by release. |
| Log sources | Files, journald, Docker stdout, syslog, proxy access logs, application logs; rotation and permissions. |
| Time accuracy | NTP state and log timestamps; a skewed clock breaks correlation and `findtime` windows. |
| Client address | Whether the proxy overwrites `X-Forwarded-For`/`Forwarded`, which peers are trusted, and what the log actually records. |
| Detection content | Collections, parsers, scenarios, jails, filters, and which are enabled versus installed. |
| Enforcement point | Host firewall, nftables/iptables, `DOCKER-USER`, nginx/Apache/Traefik bouncer, CDN/Cloudflare, or blocklist mirror. |
| Allowlists | Admin networks, office, health checks, monitoring, partner ranges, IPv6 equivalents. |
| Access path | Your only SSH/RDP path, out-of-band console, alternate admin account, and who can unbind a ban. |
| Data handling | What IP data leaves the host (community blocklist, Console), retention, and privacy constraints. |
| Acceptance | A known-good client stays connected, a known-bad source is blocked, and an admin can be unbanned under pressure. |

Record the command or configuration file behind each fact. Never assume the log's source address is the real client.

## Workflow

1. **Establish the access path first.** Confirm an out-of-band console, a second admin network, or a second session before enabling any enforcement. Write the exact unban command on the incident note.
2. **Inventory log sources and permissions.** The engine must be able to read the file or journal. Log rotation must not silently detach it. For buffered logs, mark that timestamps come from the log, not read time, or correlation will be wrong.
3. **Fix client-address truth.** If a reverse proxy is in front, ensure it overwrites rather than appends untrusted forwarding headers, and that only the proxy peer is trusted. A spoofable `X-Forwarded-For` lets an attacker get an innocent IP banned or evade a ban.
4. **Start in detect-only.** Install the engine and content, but no enforcing bouncer or jail action, and watch alerts for a representative period. CrowdSec's architecture makes this natural: the Local API produces decisions and only a bouncer enforces them.
5. **Choose the narrowest enforcement point.** Firewall for SSH/database/mail; proxy bouncer for web apps that need the real client IP and HTTP-level decisions; CDN bouncer only when the origin is actually hidden behind it.
6. **Scope the bouncer.** Bind its API key to one job, protect the key file, and verify which chain it writes. Docker-published ports bypass the host `INPUT` chain; enforce in `DOCKER-USER` or at the proxy instead of assuming a host jail covers containers.
7. **Build allowlists before tuning thresholds.** Admin ranges, monitoring, health checks, and the IPv6 form of each. In CrowdSec, LAPI allowlists also bypass AppSec, so keep them narrow. Fail2ban `ignoreip` is per jail.
8. **Review detection content.** Read what each collection, scenario, filter or jail actually matches. Disable noisy ones rather than raising thresholds until everything is blind.
9. **Set conservative first values.** Short ban time, moderate retries, a find window that matches the attack. Observe ban volume and who is banned before lengthening bans.
10. **Test the loop.** From a disposable source, trigger the rule; confirm the alert, the decision, the bouncer's enforcement and the log evidence. Confirm an allowlisted client is never banned.
11. **Test recovery.** Unban an IP with the documented command, and confirm service returns. Do this before an incident.
12. **Operate.** Alert on engine/bouncer health, decision volume, parse failures and allowlist changes. Back up configuration and decisions. Review periodically.

### CrowdSec versus Fail2ban

| Need | CrowdSec | Fail2ban |
|---|---|---|
| Community reputation and blocklists | Yes, via Central API (opt-in sharing) | No |
| Modern proxy/WAF remediation | Yes, many bouncers including AppSec-capable proxies | Mostly firewall actions; log-based |
| Simple single-host SSH jail | Possible, more moving parts | Native, small, familiar |
| Rich parsing across many services | Collections and parsers from the Hub | Filters and jails, regex-based |
| Distributed engine + shared LAPI | Yes | Not its model |
| No outbound data sharing | Configure CAPI off | Yes, local only |
| Minimal dependencies | Go binary/packages | Python |

Both can run together, but do not let two systems ban the same source with different lifetimes and no shared record. Pick one primary and document the other as secondary.

## Correctness, security and operations

**Correctness**

- The log line must contain the real client address *and* the parser must extract it into the expected field. A ban on `127.0.0.1` or the proxy IP is a parsing/addressing bug, not a detection success.
- Time windows depend on correct clocks and on whether the timestamp comes from the log or from read time.
- Containers: the engine must read the container's logs, and the bouncer must act on the right network namespace or chain.
- Test rules against real sample lines from this host, including the success line, so a filter does not match normal logins.

**Security**

- IPS components run privileged and read security logs; treat their configuration, API keys and bouncer credentials as sensitive.
- A spoofable forwarding header turns the IPS into a weapon against arbitrary IPs. Establish trusted-proxy handling first.
- Allowlists are a bypass: protect them, review changes, and keep them IP-based and minimal. In CrowdSec they also bypass AppSec processing.
- Do not enable automatic blocklist sharing or Console enrollment without a privacy decision; IP data may leave the host.
- A ban is not authentication. Keep MFA, key-only SSH, least privilege and patching.
- Banning an entire carrier NAT or CDN range can cut off many innocent users. Prefer the narrowest decision and the right enforcement layer.

**Operations**

- Enable enforcement in stages: detect only, then short bans on one service, then longer bans and more jails.
- Keep the unban command, an alternate session and a console path ready. Test them.
- Monitor engine, bouncer and parse errors; a silently dead bouncer looks like protection but is not.
- Log rotation, disk space and database growth affect long-running engines. The decisions database grows with history.
- Back up configuration, allowlists and any local decision state before upgrades.
- Pin versions and read release notes; parsers and scenario behavior change between releases.

**Performance**

- Log volume, regex cost and the number of jails affect CPU. Proxy access logs at high request rates are the usual pressure point.
- Measure instead of guessing; a broad regex on a busy log can consume a core.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Self-lockout | Admin SSH or panel blocked after enabling a jail | Use console/alternate path; `fail2ban-client unban <IP>` or `set <JAIL> unbanip <IP>`; CrowdSec `cscli decisions list` then delete the decision |
| Spoofed client IP | Innocent third party banned, or attacker never banned | Fix proxy header overwrite/trusted peers; clear bad decisions; re-verify the logged address |
| Wrong parser/field | Bans on proxy IP, empty IP or all traffic | Correct the log source label and parser; test with a real line |
| Docker blind spot | Jail active but container port still brute-forced | Enforce in `DOCKER-USER` or at the proxy; verify the chain counter |
| Over-broad allowlist | Real attacks from an allowlisted range are ignored | Narrow the entry; confirm with a test decision |
| Missing allowlist | Monitoring, health check or carrier range banned | Add the narrow range; unban; document owner |
| Noisy scenario/filter | Constant bans of legitimate clients | Disable or tune that rule; do not blanket-raise thresholds |
| Bouncer down | Decisions exist, nothing is blocked | Restart/monitor bouncer; alert on its health |
| Log rotation detach | Detection stops after rotation | Use the backend that follows rotation; reload; monitor parse recency |
| Clock skew | Correlation misses or bans expire oddly | Fix NTP; re-check timestamps |
| Database growth | Disk fills; API slows | Set retention/purge; monitor size |
| Two IPS conflict | Same IP banned forever or unbanned early | Choose one owner per decision type; document |

When blocked, report which source, service or enforcement chain could not be inspected and what access would unblock it.

## Verification and completion criteria

Read-only or disposable checks, run only with permission:

- `fail2ban-client status` and `fail2ban-client status <JAIL>`; `fail2ban-client banned`; `fail2ban-client -t` for configuration syntax.
- `cscli alerts list`, `cscli decisions list`, `cscli bouncers list`, `cscli collections list`, `cscli allowlists inspect <name>` on the CrowdSec host.
- Engine and bouncer service logs and metrics, with client IPs handled per policy.
- A disposable-source trigger: alert → decision → enforcement → documented unban.
- An allowlisted client staying connected during the same test.
- A proxy test proving an attacker-supplied `X-Forwarded-For` cannot change the recorded client.

Complete when:

1. Versions, log sources, enforcement points and bouncer credentials are recorded.
2. Detect-only output was reviewed before enforcement was enabled.
3. Allowlists are minimal, owned and cover the admin path; the unban path is written and tested.
4. The client-address trust chain is verified, not assumed.
5. A positive detection test and a negative allowlist test both passed, or are marked unverified.
6. Container/host enforcement boundaries are explicit.
7. Data-sharing/privacy choices and retention are recorded.

## Related first-party skills

- `security` — family framing and risk proportionality.
- `linux-security` and `linux-networking` — firewall chains, `DOCKER-USER`, nftables and host hardening.
- `reverse-proxy-security` and `reverse-proxy-routing` — trusted client addresses and proxy logs.
- `security-web-security` and the AppSec documentation — HTTP-level detection and WAF rules.
- `observability-logging` and `security-auditing` — log pipeline, retention and evidence.
- `docker-security`, `docker-operations` and `docker-compose` — container privilege, log drivers and network exposure.
- `authentication-authorization` and `security-secrets` — the real login controls and credential custody.
- `reliability-incident-response` and `reliability-rollback` — lockout or ban-storm recovery.
- `networking-topology` and `networking-mesh-vpn` — where the source IP comes from across NAT and overlays.

If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None registered in `catalog/external-skills.yaml` for intrusion prevention. CrowdSec's own documentation and Hub content are the primary reference for the installed version. An upstream CrowdSec agent skill was observed during research, but it is not registered in this repository and has not been reviewed here; treat any external rule or skill as untrusted until its scope, recency and commands are checked. The first-party fallback is this skill and its references.

## Sources

Checked 2026-12-09. Versions are discovery targets.

- CrowdSec 1.8.3 (2026-12-07): https://github.com/crowdsecurity/crowdsec/releases
- Fail2ban 1.1.1 (2026-08-15): https://github.com/fail2ban/fail2ban/releases
- CrowdSec documentation, *Concepts*, *Acquisition datasources*, *AllowLists*, *Remediation Components (bouncers)*: https://docs.crowdsec.net/
- Fail2ban README and `fail2ban-client(1)` man page: https://github.com/fail2ban/fail2ban

## Reference map

| File | Load when |
|---|---|
| [Log-driven banning](references/log-driven-banning.md) | You are wiring log sources, parsers, scenarios or jails into decisions. |
| [Bouncers and allowlists](references/bouncers-and-allowlists.md) | You are choosing an enforcement point or designing exemptions. |
| [False positives](references/false-positives.md) | Bans are hitting legitimate clients, or you need a tuning and review method. |
| [Failure modes](references/failure-modes.md) | You are locked out, a bouncer is dead, or detection stopped. |
| [Sources](references/sources.md) | You need the dated source register behind a version or behavior claim. |

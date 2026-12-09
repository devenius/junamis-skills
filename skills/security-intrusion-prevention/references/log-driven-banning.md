# Log-driven banning

## The pipeline

Both tools follow the same shape:

```
log source -> read/acquire -> parse/extract -> correlate/match -> decision -> enforce
```

For CrowdSec the components are named:

| Stage | CrowdSec | Fail2ban |
|---|---|---|
| Acquire | DataSource in `/etc/crowdsec/acquis.d/*.yaml` or `acquis.yaml` | `logpath` / `backend` in a jail |
| Parse | Parsers, enrichers | `filter` with `failregex` / `ignoreregex` |
| Detect | Scenarios, AppSec rules | Jail `maxretry` within `findtime` |
| Decide | Local API profiles create decisions | Jail action |
| Enforce | Remediation component (bouncer) | `action` (iptables, nftables, etc.) |

CrowdSec's Security Engine is an IDS that produces alerts; the Local API turns alerts into decisions; bouncers enforce them. Fail2ban combines detection and action in one daemon per jail.

## Log sources

CrowdSec data sources include files (single file, glob, `.gz`), journald, Docker container logs, syslog server, HTTP, Kubernetes and Kubernetes audit, AWS CloudWatch/Kinesis/S3, Kafka, Loki, VictoriaLogs and Windows Event Log. Each acquisition needs a `labels.type` so the right parser is selected.

Patterns that matter:

- **Permissions.** The engine user must read the file or journal. Do not run it as root just to read one log if a group membership works.
- **Rotation.** A tailed inode disappears after rotation. Use the backend that follows rotation and monitor for stale reads.
- **Containers.** Reading Docker stdout is a different source than reading a file inside the container. Pick the one whose format the parser expects.
- **Buffered logs.** If the application writes events later, set the timestamp to come from the log (`use_time_machine` in CrowdSec acquisition) or correlation windows will be wrong.
- **Encoding and multiline.** A stack trace or JSON blob may need a transform or a specific parser.

Fail2ban reads files or systemd journal depending on the jail backend. Its default `jail.conf` is typically overridden by `jail.local` and `jail.d/*.conf`; never edit `jail.conf` directly because package upgrades overwrite it.

## Labels, parsers and scenarios

A raw line is not an event. The parser extracts fields such as source IP, user, status and service. If the source address field is empty or wrong, the scenario may match but ban the wrong thing.

Checklist for a new source:

1. Take a real sample line, including the success case and an IPv6 case.
2. Confirm the parser is for this product and version.
3. Confirm the extracted source IP equals the real client, not the proxy.
4. Confirm the scenario matches failures, not successful logins.
5. Confirm the collection bundles the parser and scenario you expect.
6. Run in detect-only mode and read the alert's context before enforcing.

CrowdSec collections bundle parsers and scenarios; install from the Hub with `cscli` and record the version. Fail2ban filters are regex files under `filter.d/`; jails bind a filter to an action and thresholds.

## Decisions and profiles

A CrowdSec profile maps alert conditions to a decision type and duration. Default profiles may ban for a fixed period; review them rather than assuming. Decisions can also come from blocklists and from manual `cscli` actions.

Difficulty of a decision: a ban is an IP-level action. It does not distinguish users, sessions or paths. If several customers share a carrier NAT or CDN egress IP, a long ban affects all of them. That is an argument for shorter bans, proxy-level enforcement with more context, or application-level rate limiting.

## Thresholds

| Knob | CrowdSec | Fail2ban | Guidance |
|---|---|---|---|
| Observation window | Scenario internals, profile | `findtime` | Match the attack rate, not an arbitrary hour |
| Failure count | Scenario | `maxretry` | Low enough to catch slow brute force, high enough for typo tolerance |
| Ban duration | Profile decision duration | `bantime` | Start short; grow only with evidence |
| Repeat offenders | Scenario/profile behavior | `bantime.increment` and related options | Longer bans amplify collateral damage on shared IPs |
| Allowlist | LAPI allowlist, parser whitelist | `ignoreip` | Narrow, owned and documented |

## Testing before enforcement

- Replay a real log line through the parser/filter and inspect the extracted fields.
- Confirm a successful login does not match.
- Confirm an IPv6 address is handled (Fail2ban supports IPv6 since v0.10).
- Trigger from a disposable source and watch the full chain: alert, decision, bouncer action, firewall/proxy evidence.
- Confirm the unban command restores service.

## Log retention and evidence

Keep the security log and the decision record long enough to investigate an incident. A ban without the triggering log is hard to justify or reverse. Do not let an aggressive rotation policy delete evidence within hours. Redact credentials and tokens; logs often contain session values.

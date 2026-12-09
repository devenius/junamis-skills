# Netdata failure modes, diagnosis and troubleshooting

## When to load this reference

Load this when a collector produces no charts, a Child is not streaming, retention or memory is wrong, an alert does not fire or route, or the dashboard is unexpectedly reachable. It assumes installation and configuration exist; see [implementation](implementation.md) and [security and Docker](security-and-docker.md).

Checked against Netdata Agent **v2.13.0** (2026-11-19) and the official daemon, collector and support-bundle documentation on 2026-12-09.

## 1. Diagnostic sequence

Work from the question outward, not from the plugin inward.

1. **State the question.** "Is PostgreSQL collected?", "Is the Child's data on the Parent?", "Did the disk alert fire?"
2. **Check the process.** `systemctl status netdata` or `docker ps`, then `netdata -W buildinfo` for version, plugins and features.
3. **Check the listener and access.** `ss -ltnp | grep 19999`; can you reach `/api/v1/info` from where you should and not from where you should not?
4. **Check the collector job.** Is it enabled in `go.d/<module>.conf`? Does the module log an error, an auth failure or a timeout?
5. **Check the data path.** Chart exists? Dimensions update? Database tier rotating?
6. **Check streaming.** `STREAM` lines on both Child and Parent, API key, `allow from`, TLS, buffer overflows.
7. **Check health.** Is the entity loaded, is the chart context present, is the lookup returning `nan`, is the notification role resolvable?
8. **Record the gap.** Missing evidence is a finding with an owner, not a reason to guess.

## 2. Common failures

| Failure | Likely cause | Recovery | Prevention |
|---|---|---|---|
| No charts for a target | Job disabled, wrong host/port, bad credential, missing grant, module not installed | Enable the job, fix the DSN or socket, grant `pg_monitor` or a Redis ACL, reload/restart | One job per target; verify a chart at setup |
| Collector crashes or restarts | Malformed YAML, unsupported option for the version, plugin bug | Validate YAML, compare with the module's stock config, check the log, pin a known version | Config review and version pin |
| Child not streaming | `enabled = no`, wrong `destination`, API key mismatch, firewall, TLS mismatch | Fix both `stream.conf` sections, open the port privately, match `:SSL` | Document the key owner and rotate together |
| Stream buffer overflow | High latency or volume, small buffer | Raise `buffer size bytes`, reduce charts with `send charts matching`, place the Parent closer | Capacity review before fleet growth |
| Replication gap | Outage longer than the replication window, or data older than the retention window | Accept and record the gap; extend `replication period` only with disk headroom | Alert on stream disconnects |
| Parent disk fills | Tier size soft caps overshoot, many Children, long retention | Lower per-tier size or time, add disk, split Parents | Headroom and retention review |
| Parent OOM or heavy swap | Millions of unique metrics, ML models, large cache | Count metrics, cap caches, reduce tiers or ML, split Parents, set memory protection | Size from measured unique metrics |
| Agent CPU high | Many collectors, apps plugin, eBPF, ML on a small host | Disable unused collectors, reduce ML or tiers, move the Parent elsewhere | Baseline CPU in buildinfo/host review |
| Alert never fires | Entity not loaded, chart context renamed, `lookup` returns `nan`, threshold wrong | Check `http://localhost:19999/api/v1/alarms`, test the expression, reload health | Review stock alert changes after upgrade |
| Alert fires but no notification | `to:` role has no recipient, integration misconfigured, `to: silent` | Fix the role map or integration, test one alert end to end | Own every role |
| Alert storm after upgrade | Stock alert changes, new templates | Disable by pattern, retune, route deliberately, reload | Stage upgrades and review health diffs |
| Config edit ignored | Edited the wrong copy, wrong section, no restart/reload | Find the active config path, reload health or restart the Agent | Use `edit-config`; record the restart |
| Dashboard unexpectedly public | Permissive default ACL, bind on all interfaces, firewall open | Restrict `[web]`, add TLS/auth, firewall, re-run the negative test | Exposure test at install and after change |
| Docker Agent compromised | Host PID/network, `SYS_ADMIN`, `/` mount, Docker socket | Treat the host as compromised; isolate, rotate, rebuild from a native or least-privilege deployment | No direct socket; minimum caps/mounts |

## 3. Commands

```bash
# Version, plugins, libraries, enabled features
netdata -W buildinfo

# Service state (native)
systemctl status netdata
journalctl --namespace netdata -n 200

# Logs
tail -n 200 /var/log/netdata/error.log
grep -E 'STREAM|go.d|plugin' /var/log/netdata/error.log

# Listener and reachability
ss -ltnp | grep 19999
curl -s http://localhost:19999/api/v1/info | head

# Active alerts and variables
curl -s 'http://localhost:19999/api/v1/alarms?all' | head
curl -s 'http://localhost:19999/api/v1/alarm_variables?chart=system.cpu'

# Unique metrics (RAM sizing)
curl -s http://localhost:19999/api/v3/info | jq '.agents[0].metrics.collected'

# Collector debug (module, optional job)
cd /usr/libexec/netdata/plugins.d   # path varies by install
sudo ./go.d.plugin -d -m postgres -j local

# Support bundle
sudo netdata-support-bundle
```

Paths differ between native, static and Docker installs; locate the plugin directory with `netdata -W buildinfo` rather than copying a path blindly.

## 4. Debug logging

Raise the log level in the `[logs]` section of `netdata.conf`, reproduce, then lower it again. Debug logging on a busy host is expensive and can fill the disk. For collector-only detail, prefer the `go.d.plugin -d -m <module>` command over daemon-wide debug.

## 5. Support bundle and reporting

`netdata-support-bundle` collects configuration, logs, process state and runtime information into one archive. Review it before sharing: it can contain hostnames, IP addresses, container names, database names and config paths. Redact secrets and personal data, and attach it to the vendor issue only with the owner's approval.

Report blocked work explicitly: what was tried, the exact error, the version, what was not verified, and what access or decision is needed. Never state that a collector, stream or alert works because a service is running.

# Netdata operations: retention, memory and alerting

## When to load this reference

Load this when you are sizing `dbengine` retention or RAM, or when you are designing, tuning or routing Netdata health alerts. It assumes the Agent is installed and collectors are configured; see [implementation](implementation.md).

Checked against Netdata Agent **v2.13.0** (2026-11-19) and the official database, RAM and alert documentation on 2026-12-09.

## 1. Retention model

`dbengine` is the default and recommended mode for anything that keeps history. `ram` keeps data only in memory (IoT devices or Children that stream to a Parent); `none` stores nothing and is only useful for pure streaming.

The default is **three tiers**, about **1 GiB each** (roughly 4 GiB total with metadata):

| Tier | Resolution | Default time limit | Default size limit |
|---|---|---|---|
| 0 | per second | 14 days | 1 GiB |
| 1 | per minute | 3 months | 1 GiB |
| 2 | per hour | 2 years | 1 GiB |

Configure in `netdata.conf`:

```text
[db]
    db = dbengine
    storage tiers = 3

    # Set a limit to 0 to disable it.
    dbengine tier 0 retention size = 1GiB
    dbengine tier 0 retention time = 14d
    dbengine tier 1 retention size = 1GiB
    dbengine tier 1 retention time = 3mo
    dbengine tier 2 retention size = 1GiB
    dbengine tier 2 retention time = 2y
```

Key facts:

- **Size limits are soft caps.** Netdata writes unconditionally and deletes whole old datafiles afterwards, so actual disk use can overshoot, especially on tier 0. Provision headroom; there is no hard disk cap.
- Size and time limits combine: with both set, data is dropped when either is reached. A size of 0 means time-only; a time of 0 means size-only.
- The minimum tier size is 256 MB; smaller values are raised to 256 MB.
- `[db].update every` sets the base collection interval (1–3600 s). Higher tiers multiply from the tier below (`dbengine tier X update every iterations`, 60 by default). Changing it does not automatically change wall-clock retention time limits.
- Legacy keys from v1.99 and earlier (`mode`, `memory mode`, `dbengine multihost disk space MB`, `dbengine tier N disk space MB`, `dbengine tier N retention days`) still appear in old configs. In v2 use `db`, `dbengine tier N retention size` and `dbengine tier N retention time`.

Monitoring: the dashboard's **dbengine retention** charts show space and time utilization per tier. A tier at 100% is rotating data out.

## 2. RAM model

Approximate figures from Netdata's RAM documentation:

- About **16 KiB per unique metric** collected with the default tier configuration, independent of collection frequency, plus configured caches (default **32 MiB**).
- A Child typically needs **100–200 MB**, depending on metric count. Fewer tiers or `ram`/`none` modes lower it.
- On a Parent, per collected metric allow about 20 KiB (16 KiB db + 4 KiB collection) + 5 KiB ML; per node about 512 KiB receive + 512 KiB dispatch. Archived metrics and nodes are cheaper (about 1 KiB and 10 KiB).

Formula with default tiers:

```text
memory = UNIQUE_METRICS x 16KiB + CONFIGURED_CACHES
```

Count unique metrics from the running Agent:

```bash
curl -s http://localhost:19999/api/v3/info | jq '.agents[0].metrics.collected'
```

Useful settings:

- `[db].dbengine page cache size` and `[db].dbengine extent cache size` add cache beyond the automatic sizing.
- `[db].dbengine use all ram for caches = yes` lets Netdata use available memory for caches.
- `[db].dbengine out of memory protection` defaults to 10% of system RAM (max 5 GiB) and releases caches when free memory drops. On a Parent that also centralizes `systemd-journal` logs, set it to the journal's share and keep metrics and logs on separate disks where possible.

Do not size a Parent by adding up Child defaults. Measure unique metrics under real load, then add headroom.

## 3. Alerting

Netdata's health engine evaluates stock and custom entities. Stock alerts ship in `health.d/`; user overrides live in the agent config directory.

### Templates versus alarms

- `template:` attaches to every chart of a **context** (for example all `system.cpu` charts).
- `alarm:` attaches to one specific **chart**.
- Alarms are processed before templates; if both match, the alarm wins.

A minimal custom entity:

```text
 alarm: ram_usage
    on: system.ram
lookup: average -1m percentage of used
 units: %
 every: 1m
  warn: $this > 80
  crit: $this > 90
  info: The percentage of RAM being used by the system.
    to: sysadmin
```

Required: `alarm`/`template` first, `on`, and `every` unless `lookup` is used; at least one of `lookup`, `calc`, `warn` or `crit`, and at least one `warn`/`crit` to ever leave UNDEFINED. Use hysteresis through the conditional operator to stop flapping, `delay` to damp notifications, and `repeat` to control repeats. `class`, `type` and `component` are optional classification fields that default to `Unknown` when omitted.

### Enabling, disabling and reloading

```text
[health]
    enabled = yes
    enabled alarms = !oom_kill !disk_space_usage *
```

- Put all `!` exclusions first, then a single trailing `*`.
- Without a trailing `*`, the list is a whitelist and future stock alerts stay disabled.
- `netdatacli reload-health` reloads health files; restart for `netdata.conf` changes. `killall -USR2 netdata` is the documented fallback.
- `to: silent` keeps evaluation but stops notifications.

### Routing and ownership

`to:` names roles, which `alarm-notify.sh` resolves to recipients for the configured notification method. Agent integrations include email, Slack, PagerDuty, Telegram and Opsgenie; Cloud adds centralized integrations and configuration.

Netdata has no native on-call rotation, escalation or inhibition engine. If those are required, route to the team's pager or Alertmanager and keep the alert's symptom, owner and runbook in `observability-reliability`. Prefer symptom alerts with a runbook over cause alerts, and delete rules nobody acts on.

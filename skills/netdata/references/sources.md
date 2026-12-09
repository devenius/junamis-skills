# Netdata sources

## Check date

All sources were checked on **2026-12-09**. Versions are the vendor's latest stable at that date. No Netdata instance was installed or run while authoring this skill; behaviour comes from the official documentation, not from experiment.

## Version and licensing anchors

| Item | Value | Source |
|---|---|---|
| Netdata Agent | **v2.13.0**, released 2026-11-19 (previous v2.12.3, 2026-11-04) | <https://github.com/netdata/netdata/releases> |
| Agent license | GPL-3.0-or-later (GPLv3+) | <https://github.com/netdata/netdata> |
| Dashboard UI | NCUL1 (Netdata Cloud UI License, free to use, closed source) | <https://www.netdata.cloud/open-source> |
| Netdata Cloud | Proprietary, free and paid tiers; some UI features and Functions are plan-gated | <https://www.netdata.cloud/pricing> |

Do not describe the whole product as open source: the Agent is GPLv3+, the dashboard UI is NCUL1 and Cloud is proprietary.

## Official documentation

| Topic | URL | What it supports |
|---|---|---|
| Linux installation | <https://learn.netdata.cloud/docs/netdata-agent/installation/linux> | `kickstart.sh`, native/static/source fallback, install flags |
| Docker installation | <https://learn.netdata.cloud/docs/netdata-agent/installation/docker> | Privileged flags, mounts, tags, rootless gaps, socket proxy, environment variables |
| Collectors | <https://learn.netdata.cloud/docs/collecting-metrics/collectors> | System, cgroup/container, apps and eBPF collector catalogue |
| StatsD | <https://learn.netdata.cloud/docs/collecting-metrics/statsd> | Port 8125, metric types |
| PostgreSQL collector | <https://learn.netdata.cloud/docs/collecting-metrics/collectors/databases/postgresql> | `go.d/postgres`, `pg_monitor`, `pg_stat_statements`, Cloud functions |
| Redis collector | <https://learn.netdata.cloud/docs/collecting-metrics/collectors/databases/redis> | `go.d/redis`, `INFO ALL`, TLS options, compatible servers |
| Database overview | <https://learn.netdata.cloud/docs/netdata-agent/database> | Modes, tiers, defaults, soft size caps, cache sizes |
| Database configuration | <https://learn.netdata.cloud/docs/netdata-agent/configuration/database> | `[db]` keys, legacy v1.99 keys, `update every` |
| Disk and retention | <https://learn.netdata.cloud/docs/netdata-agent/resource-utilization/disk-&-retention> | Default footprint and Parent sizing |
| RAM utilization | <https://learn.netdata.cloud/docs/netdata-agent/resource-utilization/ram> | 16 KiB per metric, 100–200 MB Child, Parent per-node model |
| CPU utilization | <https://learn.netdata.cloud/docs/netdata-agent/resource-utilization/cpu> | Child and Parent CPU overhead |
| Parent/Child configuration | <https://learn.netdata.cloud/docs/netdata-parents/parent-child-configuration-reference> | `stream.conf` `[stream]`, `[API_KEY]`, `[MACHINE_GUID]`, TLS, failover |
| Metrics centralization | <https://learn.netdata.cloud/docs/netdata-parents/metrics-centralization-points> | Parent hierarchy and shared retention |
| Replication of past samples | <https://learn.netdata.cloud/docs/netdata-parents/metrics-centralization-points/replication-of-past-samples> | Tier-0-only, append-only, recent-window backfill |
| Parent clustering / HA | <https://learn.netdata.cloud/docs/netdata-parents/metrics-centralization-points/clustering-and-high-availability-of-netdata-parents> | Active-active Parent clusters |
| Securing agents | <https://learn.netdata.cloud/docs/netdata-agent/configuration/securing-agents> | Default exposure warning, bind and access control |
| Web server reference | <https://learn.netdata.cloud/docs/netdata-agent/configuration/securing-agents/web-server-reference> | `[web] bind to`, `allow … from`, `mode`, TLS keys, `default port` |
| Bearer token protection | <https://learn.netdata.cloud/docs/netdata-agent/configuration/securing-agents/bearer-token-protection> | Data-API protection, claimed Agent requirement, public assets |
| Reverse proxy | <https://learn.netdata.cloud/docs/netdata-agent/configuration/securing-agents/running-the-agent-behind-a-reverse-proxy> | Proxy deployment and basic auth |
| Alerts and notifications | <https://learn.netdata.cloud/docs/alerts-&-notifications> | Alert concepts, integrations |
| Alert configuration reference | <https://learn.netdata.cloud/docs/alerts-&-notifications/alert-configuration-reference> | `alarm`/`template`, `on`, `lookup`, `warn`/`crit`, `to`, `delay`, `repeat`, reload |
| Daemon | <https://learn.netdata.cloud/docs/netdata-agent/daemon> | `netdata -W buildinfo`, logs, `[logs]` debug |
| Support bundle | <https://learn.netdata.cloud/docs/developer-and-contributor-corner/netdata-support-bundle> | `netdata-support-bundle` contents and use |

## Version-dependent notes

- Configuration syntax changed between v1.99 and v2. Legacy keys such as `mode`, `memory mode`, `dbengine multihost disk space MB` and `dbengine tier N retention days` may still load but should not be used for new work.
- Access-control behaviour, bearer-token coverage, Cloud plan gating and collector options change between releases. Re-check the installed version's pages before making a compatibility claim.
- Pricing figures are deliberately omitted; the official pricing page is authoritative and changes.
- Treat any third-party dashboard, alert bundle, installer flag or container image as untrusted until reviewed.

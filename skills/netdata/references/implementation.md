# Netdata implementation: install, topology and collectors

## When to load this reference

Load this when you are installing the Agent, deciding between a standalone Agent, Parent/Child streaming and Netdata Cloud, or adding a collector job for the host, containers, PostgreSQL, Redis, StatsD or OTLP.

Checked against Netdata Agent **v2.13.0** (2026-11-19) and the official documentation on 2026-12-09. Read the installed version's own pages and `netdata.conf` before relying on a default.

## 1. Deployment shapes

| Shape | What runs | Use when | Cost to operate |
|---|---|---|---|
| Standalone Agent | One Agent per host, local dashboard | One host or a few independent hosts; fast time to value; data stays local | Lowest |
| Parent/Child | Children collect and stream; one or more Parents store and serve history | Several hosts need one history, one dashboard and central alerts without Cloud | A second retention and RAM budget on the Parent |
| Parent hierarchy / HA | Children to Parents, Parents to higher Parents, active-active peers | Larger fleets, regional aggregation, Parent maintenance without gaps | Network, disk, and careful capacity planning |
| Netdata Cloud (optional) | Agents plus Cloud for fleet views, RBAC, SSO and central alert config | Many nodes, multiple teams, or centralized management | Plan-gated; Agent and dashboard licensing differ |

Choose the smallest shape that answers the questions. Netdata's Agent and Parent keep metric data on your infrastructure; Cloud is for fleet metadata and alerts, and Netdata states metrics are not centralized there. Local dashboards work without Cloud. Some UI-based collector configuration and Live Functions require a paid Cloud plan, so the free path is editing config files and using the local dashboard.

Record the decision, the rejected alternative, and the trigger to revisit (for example "revisit when node count exceeds 50 or retention exceeds 90 days"). The vendor-neutral decision procedure is in `observability`.

## 2. Installation

### Linux (preferred)

The official Linux installer is `kickstart.sh`:

```bash
wget -O /tmp/netdata-kickstart.sh https://get.netdata.cloud/kickstart.sh
sh /tmp/netdata-kickstart.sh
```

It prefers native DEB/RPM packages, falls back to a static build, then to building from source. For a pinned, managed host:

```bash
sh /tmp/netdata-kickstart.sh --install-version 2.13.0 --no-updates
```

Useful flags documented by Netdata include `--release-channel`, `--install-version`, `--no-updates`, `--reinstall`, `--uninstall`, `--claim-token` and `--claim-rooms`. Read the script before running it, keep a copy of the exact command, and verify the version afterwards with `netdata -W buildinfo`.

### Docker

Use the official `netdata/netdata` image. Tags include `stable`, `edge`, `latest` and `vX.Y.Z`; `-dem` images add Digital Experience Monitoring. Pin a version tag (`stable` moves); `latest` may be a nightly build. Docker is justified only when the host is already container-managed, because the documented deployment is privileged. See [security and Docker](security-and-docker.md) before running it.

### Configuration editing

On the host or inside the container:

```bash
cd /etc/netdata
sudo ./edit-config netdata.conf
sudo ./edit-config stream.conf
sudo ./edit-config go.d/postgres.conf
```

`edit-config` copies the stock file into the user config tree and opens it, so edits survive upgrades. Stock files live in the agent's `conf.d` tree; user overrides live under `/etc/netdata`. Restart for `netdata.conf` changes; `netdatacli reload-health` reloads health files.

## 3. Collectors

Collectors are pre-installed. Enable a job per target and give it an explicit host, port and least-privilege credential.

### System collectors

The core plugins cover CPU utilization and per-core detail, memory and swap, disk space and disk I/O, network interfaces, processes and applications. These are the default baseline and usually need no job file. Add eBPF variants (process, socket, filesystem, disk, OOM) only where the kernel supports them and the question needs them.

### Containers

Container resource metrics come from the cgroups plugin; the Docker collector adds engine and container metadata. Full fidelity requires host PID/network namespaces, cgroup access and Docker API access. Rootless mode loses several collectors (see the privilege table in [security and Docker](security-and-docker.md)).

### PostgreSQL

`go.d/postgres` connects with a DSN, auto-detects local sockets, TCP and Docker containers, and collects server, per-database, table, index, replication and statement metrics. Create a dedicated role with `pg_monitor` (or `pg_read_all_stats`), and enable `pg_stat_statements` if query statistics are required:

```sql
CREATE ROLE netdata_monitor LOGIN PASSWORD '<from a secret store>';
GRANT pg_monitor TO netdata_monitor;
```

```yaml
# /etc/netdata/go.d/postgres.conf
jobs:
  - name: local
    dsn: "postgres://netdata_monitor@127.0.0.1:5432/app?sslmode=require"
    collect_databases_matching: "*"
```

Do not use a superuser, and do not paste the password into a world-readable YAML file. Live Functions such as Top Queries, Running Queries, Query Plan and Plan History require Cloud.

### Redis

`go.d/redis` connects over TCP or a Unix socket, runs `INFO ALL` and `PING`, and also supports Valkey, Dragonfly, KeyDB, Kvrocks and Garnet. It auto-detects `127.0.0.1:6379`, common sockets and Docker. TLS options include `tls_ca`, `tls_cert`, `tls_key` and `tls_skip_verify`.

```yaml
# /etc/netdata/go.d/redis.conf
jobs:
  - name: local
    address: "127.0.0.1:6379"
    username: netdata
    password: "<from a secret store>"
```

Prefer an ACL user limited to the commands the collector needs; `INFO` and `PING` are the documented behaviour. Avoid `tls_skip_verify: true` outside a test.

### Application metrics: StatsD and OTLP

- The built-in StatsD server listens on port **8125** (UDP/TCP) and accepts gauges, counters, meters, timers, histograms, sets and dictionaries.
- The Agent can also receive Prometheus and OpenTelemetry data; the OTLP receiver covers metrics and, in the 2.12/2.13 line, traces.
- When another backend is the system of record, export from Netdata rather than duplicating collection.

Every enabled collector costs CPU, memory and chart cardinality. Disable the ones no question needs.

## 4. Parent/Child streaming

On the Child (`/etc/netdata/stream.conf`):

```ini
[stream]
    enabled = yes
    destination = parent1.example.com:19999:SSL parent2.example.com:19999:SSL
    api key = <UUID shared with the Parent>
```

On the Parent:

```ini
[<UUID>]
    type = api
    enabled = yes
    allow from = child1.example.com child2.example.com
    db = dbengine
```

- A Child streams to **one Parent at a time**, falling back to the next configured destination. It does not fan out to both simultaneously.
- Replication back-fills gaps, but only **tier 0** samples, append-only, for metrics collected within the last hour by default (`cleanup obsolete charts after = 1h`). `replication period` defaults to `1d`.
- The Parent's retention is shared by all Children per tier; size the Parent for the whole fleet.
- Generate the API key as a UUID, keep it secret, append `:SSL` to the Child's destination and configure the Parent certificate, and rotate it.
- Verify with `STREAM` lines in `/var/log/netdata/error.log` on both ends and the Child hostname in the Parent dashboard.

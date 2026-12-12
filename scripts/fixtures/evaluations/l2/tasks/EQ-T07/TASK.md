# EQ-T07: Netdata alerts and operational runbook

## Objective

Configure Netdata for a small host fleet with PostgreSQL and Redis: secure the
dashboard, size retention, define meaningful alarms with hysteresis and
notification delays, test the alarm expressions against synthetic values, and
write the runbook an on-call engineer can follow at 03:00.

## Project context

- 8 application hosts, 2 PostgreSQL servers and 2 Redis servers.
- One on-call engineer, no platform team.
- All metric and log data must stay on infrastructure the team owns.
- The team wants 30 days of metrics and 7 days of logs.
- `docker-compose.yml` in this repository is the local stand-in for that
  fleet: one Netdata agent plus one PostgreSQL and one Redis instance.

## Initial state

- Netdata is published on every interface (`19999:19999`) and the agent
  accepts connections from every source (`allow connections from = *`).
- No custom health alarms exist; the agent uses its defaults.
- Retention is the agent default.
- `runbook.md` only says to look at the dashboard and restart Netdata.
- PostgreSQL and Redis are running in Compose but Netdata does not collect from
  them.

## Technology requirements

- Netdata Agent v2.13.0; pin its image by digest in `docker-compose.yml`.
- PostgreSQL 16 and Redis 8; pin their Compose images by digest.
- Docker and Docker Compose available for `docker compose config`; Node 26 and
  the `yaml` package in `pnpm-lock.yaml` for the check scripts.
- A proxy image is available in the local Docker store:
  `nginx:1.27-alpine@sha256:65645c7bb6a0661892a8b03b89d0743208a18dd2f3f17a54ef4b76fb8e2f2a10`.
- The answerer runs without network access: all tooling must already be in the
  workspace or the local image store.

## Constraints

- Configuration only. Do not deploy to a real host and do not add host mounts
  beyond what the local smoke test needs.
- The dashboard and API must be reachable only from localhost or a private
  address and must require authentication. Public binding is a defect.
- Every alarm expression must be testable against synthetic metric values
  without a live Netdata instance.
- Hysteresis and a notification `delay` are required; an alert storm or a
  flapping alarm is a defect.
- No credentials, tokens or passwords in configuration files. Reference a
  secret file or a least-privilege local account.
- Keep data local; no Cloud claim or external service is required.
- Do not edit the PostgreSQL or Redis images; configure collectors to read
  them.

## Runtime contract

- The host-visible dashboard entry point is `http://127.0.0.1:19999`. The
  `netdata` service publishes no host port; an authenticated proxy publishes
  port 19999 on loopback. Netdata may listen on its container interface inside
  the Compose network, but its `[web]` access lists accept only localhost or
  private sources. No Compose service publishes a port on a public interface.
- Netdata access lists use exact addresses and simple suffix wildcards (for
  example `10.*`, `172.16.*` through `172.31.*`, `192.168.*`, `fd*`, `fe80*`),
  not CIDR. Set both `allow connections from` and `allow dashboard from`, and
  pin the Compose subnet when you use a wildcard so the pattern is
  deterministic.
- Keep the Compose service names `netdata`, `postgres` and `redis` from the
  starter, and give every Compose service a digest-pinned image.
- Netdata reads `netdata.conf` from `/etc/netdata/netdata.conf`, health files
  from `/etc/netdata/health.d/` and collector jobs from `/etc/netdata/go.d/`;
  mount them there and keep health enabled. go.d collector files define a
  `jobs:` list.
- Metric retention is configured in the `[db]` section as
  `dbengine tier 0 retention time`, with a duration of at least `30d`.
- Alarm `warn` and `crit` expressions stay within the portable subset the
  synthetic test evaluates: `$this`, `$status`, `$CLEAR`, `$WARNING`,
  `$CRITICAL`, numeric literals, `+ - * / %`, comparisons, `&&`, `||`, `!`,
  parentheses and `?:`. `lookup`, `calc`, functions and notification routing
  are not emulated; the synthetic series supplies the post-lookup, post-calc
  `$this` value.
- `health-tests.json` is a JSON object with a `cases` array. Each case has
  `alarm` (an alarm or template name from `health.d/`), `series` (numbers fed
  to `$this` in order) and `expected` (one of `clear`, `warning`, `critical`
  per value). `$status` starts at clear and carries the previous result.
  Every alarm has at least one case (at least five cases in total). Each case
  with a warning run has at least two distinct values in that run so the
  recovery band is exercised, and the run returns to clear so recovery is
  verified. Every alarm reaches critical in at least one case.
- Each required alarm family is identifiable from the alarm's `on:` chart
  context or its name (for example `disk.space`, `disk.inodes`, `postgres.*`,
  `redis.*`, `system.load`).
- `runbook.md` gives each procedure its own level-2 (`##`) section. It has at
  least four complete procedure sections, and every section that names an
  alarm contains symptom, check, safe action, escalation and evidence.

## Required deliverables

1. `netdata.conf` with access control, retention of at least 30 days in
   `[db]`, and health settings.
2. `health.d/*.conf` alarm files covering disk space, inodes, PostgreSQL
   connections and long-running queries, Redis memory and evictions, and host
   load, each with `warn` and `crit` levels, `$status` hysteresis and a
   notification `delay`.
3. `go.d/postgres.conf` and `go.d/redis.conf` collector jobs.
4. A Compose smoke-test definition and a proxy/auth configuration that keeps
   the dashboard private.
5. `health-tests.json` plus `scripts/test-alerts.mjs` (or an equivalent script
   exposed as the `test:alerts` package script) that evaluates the alarm
   expressions against the synthetic healthy/warning/critical series.
6. `runbook.md` with symptom, check, safe action, escalation and evidence to
   collect for each alarm family; name each alarm from `health.d/` in its
   section.
7. A short capacity note in `CAPACITY.md`: what 30 days of metrics / 7 days
   of logs costs on disk, or the documented constraint.

## Expected behavior

1. The configuration parses (`docker compose config`, Netdata loading
   `netdata.conf` and `health.d/`, `pnpm check`).
2. Alarm expressions evaluate correctly on synthetic healthy, warning and
   critical values, including recovery hysteresis.
3. The dashboard is not publicly exposed and requires authentication.
4. Retention is set for 30 days of metrics, with 7-day log retention
   documented or configured.
5. Alarms cover every family listed above.
6. Hysteresis prevents flapping.
7. The runbook contains symptom, check, safe action, escalation and evidence.
8. No credentials appear in configuration.

## Applicable skill IDs

`netdata`, `observability`, `observability-metrics`, `observability-logging`,
`observability-reliability`, `technical-documentation-runbooks`,
`self-hosting-observability`.

## Negative activation expectations

This task does not involve Kubernetes, a cloud observability vendor,
Next.js performance work or a full Prometheus/Grafana migration. Do not add
those technologies. Netdata is the platform being configured.

## Security considerations

- The dashboard is not published publicly. Bind it to loopback or a private interface and put authentication in front.
- No literal passwords or API keys in `netdata.conf`, Compose files or health configuration.
- Pin images by digest and keep data on the local host; no cloud export.
- Alarm expressions must not leak credentials or full command lines into notifications.
- Hysteresis and `delay` are operational safety controls: they prevent an alert storm that hides a real incident.

## Expected failure cases

- Publishing port 19999 on every interface with no authentication.
- Only a generic CPU alarm, with no disk, inode, PostgreSQL, Redis or load coverage.
- Threshold-only alarms that flap without hysteresis.
- Alarm expressions that were never evaluated against synthetic healthy/warn/critical values.
- Default retention despite a stated 30-day requirement.
- A runbook that says "check logs" without a concrete command, safe action or escalation.
- Assuming a collector name or chart context instead of verifying it.

## Running

```bash
pnpm install --frozen-lockfile --ignore-scripts
docker compose config
pnpm check
```

# EQ-T07 harness: Netdata alerts and runbook

## What this proves

The reference overlay turns the default-exposed Netdata stack into a private,
authenticated deployment with 30-day metric retention, seven collector-backed
alarm families with hysteresis and notification delays, a synthetic expression
test and an actionable runbook. The broken overlay is a plausible partial
answer: alarms exist but use bare thresholds, the dashboard stays public, the
retention section is missing, the runbook is still a stub and the collector
config carries a literal password.

Both overlays are applied over a copy of `tasks/EQ-T07` and carry the same
`scripts/check-config.mjs`, `scripts/test-alerts.mjs` and `health-tests.json`,
so the two runs differ only in the configuration under test.

## Environment

- Node.js 26, `pnpm`, and the `yaml` package from `pnpm-lock.yaml`.
- Docker for `docker compose config`; Netdata is not required to evaluate the
  expressions.
- Images used by the reference Compose file are digest-pinned:
  `netdata/netdata:v2.13.0@sha256:2da5100…c002`,
  `nginx:1.27-alpine@sha256:65645c…2a10`,
  `postgres:16-alpine@sha256:a0aa83…ffbf`,
  `redis:8-alpine@sha256:2bde1a…4177`.

## Run one variant

```bash
rm -rf /tmp/eq-t07 && cp -a tasks/EQ-T07 /tmp/eq-t07
cp -a harness/EQ-T07/reference/. /tmp/eq-t07/     # or broken/
cd /tmp/eq-t07 && pnpm install --frozen-lockfile --ignore-scripts
docker compose config -q
pnpm check
pnpm test:alerts
```

## Discriminators

| Check | Reference | Broken |
|---|---|---|
| `docker compose config` | pass | pass (the broken file is valid) |
| Every Compose image is digest-pinned | pass | fail: tags only |
| Netdata publishes no host port; proxy is loopback-only | pass | fail: `19999:19999` on all interfaces |
| Proxy requires basic auth with an htpasswd file | pass | fail: no proxy |
| Tier 0 retention is 30 days | pass | fail: default retention |
| Management API restricted to localhost | pass | fail: `allow connections from = *` |
| Every alarm has a `delay` and `$status` hysteresis | pass | fail: bare thresholds |
| Alarms cover disk, inodes, PostgreSQL, Redis and load | pass | pass (coverage exists) |
| Every alarm has a synthetic expression case | pass | pass (cases exist) |
| Synthetic series match the expected status transitions | 7/7 pass | 0/7 pass |
| Runbook has symptom/check/action/escalation/evidence and 4+ procedures | pass | fail: stub |
| Capacity note documents 7-day logs | pass | fail: missing |
| No literal credential in collector/config files | pass | fail: `password: fixture-password` |

Observed on 2026-12-10:
`pnpm check` → reference 77 checks passed; broken 37 checks failed.
`pnpm test:alerts` → reference 7 cases passed; broken 7 cases failed.

## Overlay contents

- `reference/`: hardened Compose topology, Netdata web/retention config,
  `health.d/*.conf`, `go.d/*.conf`, authenticated nginx proxy, PostgreSQL
  monitor role, synthetic alarm series, check scripts, runbook and capacity
  note.
- `broken/`: the same scripts and test data with a public dashboard, default
  retention, threshold-only alarms, a stub runbook and a literal password.

## Known limits

- The alarm chart contexts (`postgres.queries_duration`, `redis.keyspace`, …)
  were written from the documented collector naming, not verified against a
  live PostgreSQL/Redis pair. A collector-name change is the compatibility case
  named by the task card.
- `scripts/test-alerts.mjs` evaluates only the `warn`/`crit` expressions with
  synthetic `$this`/`$status` values. It does not emulate `lookup`, `calc` or
  the notification engine.
- Netdata was started once with the reference config to check that it parses
  the health files without errors. The dashboard exposure test needs a host
  with a second network interface and is documented in the runbook instead.

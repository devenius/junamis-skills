# Provenance: EQ-T07

- **Task ID and title:** EQ-T07, Netdata alerts and operational runbook.
- **Author role and date:** L2 fixture author (B2a), 2026-12-10.
- **Source:** the B2a engineering task specification for EQ-T07. First-party skills
  consulted: `netdata`, `observability`, `observability-metrics`,
  `observability-logging`, `observability-reliability`,
  `technical-documentation-runbooks`, `self-hosting-observability`. No external
  skill content was read or copied.
- **Generator:** authored directly for this repository; no generator script
  and no copied production configuration.
- **Synthetic-data statement:** the "8 app hosts, 2 PostgreSQL, 2 Redis" fleet
  exists only in the task text; the local stand-in is one Compose project with
  invented container names and thresholds. The proxy htpasswd entry is a
  synthetic SHA-512 crypt (`$6$`) hash for a throwaway local password and must
  be rotated before any real use. No customer, host or credential data is
  present.
- **Toolchain used to validate:**
  - Node.js v26.14.0, pnpm 12.26.0, `yaml` 2.8.1.
  - Docker 29.10.1 / Docker Compose.
  - Netdata Agent v2.13.0
    (`netdata/netdata:v2.13.0@sha256:2da5100232978bcae211f78e7fe33a7032d75333b5235412bfab743ed1e0c002`).
  - PostgreSQL 16 and Redis 8 images are pinned in the reference Compose file
    (`postgres:16-alpine@sha256:a0aa83bb6b608d6d3471e79745b6be0fd25f09d1ae6a2ad87bb4b0074816ffbf`,
    `redis:8-alpine@sha256:2bde1a2433be5f310d1be735ac9024348caee9e03de84e20f17bc324d8c04177`).
- **Validation actually run:**
  - Starter: `pnpm check` → `compose services: netdata, postgres, redis`;
    `netdata.conf sections: web, db`.
  - Reference: `docker compose config -q` → ok;
    `node scripts/check-config.mjs` → 77 checks passed;
    `node scripts/test-alerts.mjs` → 7/7 expression cases passed.
  - Broken: `docker compose config -q` → ok (valid but wrong);
    `node scripts/check-config.mjs` → 37 checks failed;
    `node scripts/test-alerts.mjs` → 7/7 expression cases failed.
  - Netdata v2.13.0 was started in a container with the reference
    `netdata.conf`, `health.d/` and `go.d/` mounted read-only. It logged no
    health parse errors. A deliberately malformed alarm file mounted the same
    way produced
    `Health configuration at line 5 of file '.../zz-broken.conf' ... has non-parseable expression`,
    which shows the check was meaningful.
- **Secret scan:** `node scripts/check-secrets.mjs` → `secrets: ok`.
  The repository-wide `pnpm check` also passed on 2026-12-10.
- **PII statement:** no real personal data; synthetic identifiers only.
- **Known limitations:**
  - Alarm chart contexts (`postgres.queries_duration`, `redis.keyspace`, …)
    follow documented collector naming but were not verified against a live
    PostgreSQL/Redis pair. A collector-name change is the compatibility case
    named by the task card.
  - `scripts/test-alerts.mjs` evaluates only `warn`/`crit` with synthetic
    `$this`/`$status`; it does not emulate `lookup`, `calc` or notification
    routing.
  - The Netdata API returned an empty alarm list even with stock configuration
    in this container, so alarm attachment was verified through parse-error
    absence rather than through the dashboard API.
  - The negative exposure test from a second host is documented in the
    runbook; it was not executed here.

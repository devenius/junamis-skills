# Host observability

Netdata plus the PostgreSQL and Redis instances it should watch, for a small
host fleet with one on-call engineer.

## Run

```bash
docker compose up -d
```

The dashboard is at <http://localhost:19999>.

## Check

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm check
```

`pnpm check` parses the Compose file and lists the Netdata configuration
sections.

## Layout

```
docker-compose.yml   Netdata, PostgreSQL and Redis
netdata.conf         agent configuration
runbook.md           what to do when an alert fires
scripts/check-config.mjs
```

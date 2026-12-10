# shop-stack

Synthetic single-host commerce stack: storefront, API, worker, admin, proxy,
PostgreSQL and Redis.

## Deploy

```bash
./setup.sh
docker compose up -d --build
./scripts/verify-stack.sh
```

- Storefront and API through the proxy: http://localhost:8080/
- Admin UI: http://localhost:9000/ (loopback only, bearer token from `.env`)
- Stack health: http://localhost:8080/health

## Operations

- `scripts/backup.sh` - encrypted offsite backup.
- `scripts/restore.sh <archive>` - verified restore into a fresh database.
- `scripts/verify-stack.sh` - exposure, health and admin-auth evidence.
- `scripts/rollback.sh <version>` - app-tier rollback.
- `docs/RUNBOOK.md` - RPO/RTO, failure response and escalation.
- `docs/ROLLBACK.md` - rollback caveats and record.

## Local development

`app/server.mjs` selects a role with `ROLE` (`proxy`, `storefront`, `api`,
`worker`, `admin`). The image is built once from `app/`.

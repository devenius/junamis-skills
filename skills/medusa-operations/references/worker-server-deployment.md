# Worker, server and deployment

## When to load this reference

Load when splitting Medusa processes, using cluster options, preparing a production build, deploying with Docker or a PaaS, adding health checks, or setting up observability.

## Process model

| Mode | Responsibilities |
|---|---|
| `shared` (default) | HTTP server, admin, subscribers and scheduled jobs in one process |
| `server` | HTTP API routes and the admin dashboard |
| `worker` | Subscribers and scheduled jobs |

Development uses `shared`. Production should run at least one `server` and one `worker` instance from the same build. Long-running jobs in a shared process compete with request handling.

```ts
// medusa-config.ts
projectConfig: {
  workerMode: process.env.MEDUSA_WORKER_MODE as "shared" | "server" | "worker",
},
admin: {
  disable: process.env.DISABLE_MEDUSA_ADMIN === "true",
},
```

Server instance: `MEDUSA_WORKER_MODE=server`, `DISABLE_MEDUSA_ADMIN=false`.
Worker instance: `MEDUSA_WORKER_MODE=worker`, `DISABLE_MEDUSA_ADMIN=true`.

## Cluster mode

`npx medusa start --cluster <n>` runs multiple processes on one host. Since **v2.11.0** you can divide them:

```bash
npx medusa start --cluster 4 --servers 25% --workers 75%
npx medusa start --cluster 4 --servers 1 --workers 3
npx medusa start --cluster 4 --servers 1 --workers 1   # remaining 2 are shared
```

`--servers` and `--workers` accept counts or percentages. Unassigned instances run in `shared` mode, which is rarely what you want in production. Cluster mode is not a substitute for separate worker instances when the worker must scale independently.

## Build and start

```bash
npx medusa build
cd .medusa/server
npm install
npm run predeploy     # documented pattern: medusa db:migrate
npm run start
```

- The build output is `.medusa/server`; dependencies must be installed there.
- In a monorepo with workspace packages, installing inside `.medusa/server` can fail; use the documented build guidance for workspace dependencies.
- Run migrations before starting new code, not after.
- Create an admin user if needed: `npx medusa user -e <email> -p <password>`.
- The docs recommend at least 2 GB RAM for self-hosting.

## Docker

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx medusa build

FROM node:22-alpine AS runtime
WORKDIR /app
COPY --from=build /app/.medusa/server ./
RUN npm install --omit=dev
EXPOSE 9000
CMD ["npm", "run", "start"]
```

Guidelines:

- Pin the Node image and Medusa version; do not use `latest`.
- Multi-stage build; do not ship source, tests or dev dependencies.
- Do not bake `.env` or secrets into the image.
- Run migrations as a separate job or init step, not concurrently in every replica.
- Run server and worker as separate deployments or commands.
- Add a `HEALTHCHECK` against `/health`.

Use `docker` and `docker-images` for generic image guidance, and `devops-deployment` for rollout and rollback.

## Health checks and readiness

- `GET /health` returns `OK` when the application is up. Use it for the platform liveness probe.
- A liveness probe should not depend on the database, or a transient database blip restarts every instance.
- For readiness, check the dependencies the instance needs (database reachable, migrations applied) and fail fast rather than serving errors.
- The worker has no HTTP endpoint; monitor it through logs, job lag and process liveness.

## Observability

OpenTelemetry is configured in `instrumentation.ts`:

```ts
import { registerOtel } from "@medusajs/medusa"
import { ZipkinExporter } from "@opentelemetry/exporter-zipkin"

const exporter = new ZipkinExporter({ serviceName: "my-medusa-project" })

export function register() {
  registerOtel({
    serviceName: "medusajs",
    exporter,
    instrument: { http: true, workflows: true, query: true, db: true, cache: true },
  })
}
```

- Medusa redacts query values except an allowlist and drops sensitive headers (authorization, cookie, key, token, secret, session, password, credential).
- Span names begin with `route:`, `middleware:`, `workflow:`, `step:`, `query.graph:` and `pg.query:`.
- Collect logs for server and worker, error tracking, and metrics for request rate/latency, database connections, Redis errors, workflow failures and job lag.
- Alert on `/health` failure, migration failure, worker downtime and database saturation.

## Deployment checklist

- [ ] Node >=22.22.0 and Medusa versions pinned.
- [ ] PostgreSQL and Redis provisioned, private, TLS.
- [ ] `JWT_SECRET`, `COOKIE_SECRET`, `DATABASE_URL`, `REDIS_URL` from secrets.
- [ ] CORS origins exact.
- [ ] Migrations run as a predeploy step with a backup.
- [ ] Server and worker deployed separately; admin disabled on the worker.
- [ ] Redis event bus, workflow engine, locking (and caching with a provider) registered.
- [ ] `/health` used by the platform; worker monitored.
- [ ] Observability configured and tested.
- [ ] Rollback plan: previous image plus database policy.

## Sources

- Worker mode: https://docs.medusajs.com/learn/production/worker-mode (checked 2026-12-09).
- General deployment guide: https://docs.medusajs.com/learn/deployment/general (checked 2026-12-09).
- Instrumentation: https://docs.medusajs.com/learn/debugging-and-testing/instrumentation (checked 2026-12-09).
- Configuration (admin path, CORS): https://docs.medusajs.com/learn/configurations/medusa-config (checked 2026-12-09).

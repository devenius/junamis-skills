# Containers and release ordering

## When to load this reference

Load when building or reviewing the runtime image, deciding how migrations run, or sequencing a rollout with readiness and rollback. Load it before changing a Dockerfile, a Kubernetes Deployment or a release job.

## 1. Build once, promote the artifact

Build one image per commit, tag it with the commit or digest, and promote that digest through environments. Rebuilding per environment makes "the same code passed staging" false. Environment-specific values belong in runtime configuration, not in image layers.

| Input | Rule |
|---|---|
| Base image | Pin the Node major and prefer a digest; rebuild deliberately for patches |
| Package manager | Use the version in `packageManager`; install from the frozen lockfile |
| Build stage | Full dependencies and source; compile TypeScript |
| Runtime stage | Production dependencies, compiled output and required assets only |
| User | Non-root, fixed UID/GID |
| Filesystem | Read-only root where possible; writable temp/cache only |
| Port | One documented port; bind all interfaces in the container |
| Signal | `SIGTERM`; run with an init or install handlers |
| Metadata | Version, commit and build date as labels or env, no secrets |

## 2. Multi-stage example

```dockerfile
# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build && pnpm prune --prod

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/package.json ./
USER node
EXPOSE 3000
STOPSIGNAL SIGTERM
CMD ["node", "dist/main.js"]
```

Adapt the Node major to the project. In a pnpm workspace, `pnpm deploy --prod` (or the project's equivalent) is usually safer than copying the root `node_modules`; verify the output contains every runtime dependency. Do not run `pnpm install` in the runtime stage unless the build is intentionally split there.

Build-time secrets:

- Never pass secrets with `ARG`/`ENV`; they persist in image history and layers.
- Use BuildKit secret mounts for a private registry token, then remove the mount.
- Keep `.env*`, test fixtures, coverage and `.git` out of the build context with `.dockerignore`.
- A `NEXT_PUBLIC`-style value is not the only build-time leak; any copied `.env` file ships with the artifact.

## 3. Runtime hardening

| Control | Implementation | Check |
|---|---|---|
| Non-root | `USER` with a fixed UID | `docker inspect` and `id` inside the container |
| Read-only root | `--read-only` plus `--tmpfs /tmp` where needed | App starts and uploads/caches do not write to `/` |
| No privilege escalation | Drop capabilities, no `privileged`, no host mounts | Manifest review |
| Resource limits | Memory above measured RSS; CPU appropriate for Node | Load test and OOM history |
| Init/signals | `docker run --init` or an init in the pod | SIGTERM reaches Node and drain runs |
| Health | Orchestrator probes; `HEALTHCHECK` only for local/standalone | Probe path and timeout |
| Logs | stdout/stderr only | No log files inside the container |
| Time | UTC in logs; NTP on the node | Correlation across services |

A read-only filesystem exposes accidental writes to the working directory, uploads to local disk and cache directories. That is useful: fix them rather than mounting the whole filesystem writable.

## 4. Run and stop semantics

```bash
docker build -t app:test .
docker run --rm --init --read-only --tmpfs /tmp -p 3000:3000 \
  -e NODE_ENV=production -e PORT=3000 app:test
curl -fsS http://localhost:3000/health/ready
docker stop --time 20 app:test   # sends SIGTERM, then SIGKILL after 20s
```

`docker stop` is a useful local approximation of `SIGTERM`, but it does not reproduce load-balancer endpoint removal, preStop hooks or the orchestrator's grace period. Verify the real platform separately.

If the process runs as PID 1 without an init, default signal dispositions differ and orphaned children may not be reaped. An init is cheap insurance for a Node service that spawns nothing, and necessary for one that does.

## 5. Migration ordering

Migrations are a release step, not application startup.

| Step | Action | Gate |
|---|---|---|
| 1 | Build and scan the image | Image digest recorded |
| 2 | Run the expand migration as one Job | Job succeeds; no second runner |
| 3 | Start/replace application instances | Readiness passes only with a compatible schema |
| 4 | Verify the new version | Health, smoke and error rate |
| 5 | Backfill/switch reads if the change needs it | Verification query |
| 6 | Contract in a later release | One clean deploy cycle |

A minimal Kubernetes Job shape:

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: app-migrate-<release>
spec:
  backoffLimit: 1
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: migrate
          image: <app-image-digest>
          command: ["<migration-command>"]
          envFrom:
            - secretRef:
                name: <app-secrets>
```

Do not use an init container in every replica as a substitute for a Job: it still runs once per replica. If the migration tool takes an advisory lock, the Job can retry safely; otherwise serialize it in the release system.

## 6. Rollout and rollback

- Use a rolling or canary strategy with readiness gating. A canary is only meaningful if it receives real traffic and its errors/latency are compared.
- Keep the previous image available for the rollback window. Record the exact digest, not just a tag.
- Roll back code only if it works with the migrated schema. Expand/contract is what makes this possible.
- A destructive migration may make rollback impossible; state that before the release and require explicit approval.
- Feature flags can decouple deploy from release, but they do not fix schema incompatibility.
- Do not run a rollback and a migration concurrently without a plan; the older code may not understand the newer schema.

## 7. Verification checklist

- Image runs as non-root, with a read-only root and no dev dependencies.
- Build is reproducible from the lockfile; the same digest is promoted.
- `NODE_ENV=production`; configuration is injected at runtime.
- SIGTERM starts the drain and the process exits within the grace period.
- Readiness fails before shutdown and recovers after dependencies return.
- Migration Job runs once, succeeds, and is observable.
- New instances do not receive traffic before the schema is compatible.
- Previous digest and rollback constraints are recorded.
- No secret appears in `docker history`, labels, logs or the repository.

## Sources

- Docker, *Multi-stage builds* (accessed 2026-12-07): https://docs.docker.com/build/building/multi-stage/
- Docker, *Build secrets* (accessed 2026-12-07): https://docs.docker.com/build/building/secrets/
- Docker, *Run containers* — init and signals (accessed 2026-12-07): https://docs.docker.com/reference/cli/docker/container/run/
- Kubernetes, *Jobs* (accessed 2026-12-07): https://kubernetes.io/docs/concepts/workloads/controllers/job/
- Kubernetes, *Pod lifecycle* — termination (accessed 2026-12-07): https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
- Kubernetes, *Deployments* — rolling update (accessed 2026-12-07): https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
- NestJS, *Deployment* (accessed 2026-12-07): https://docs.nestjs.com/deployment
- NestJS, *TypeORM* — migrations as a deployment step (accessed 2026-12-07): https://docs.nestjs.com/data/typeorm
- NestJS, *Drizzle* — multi-instance migration warning (accessed 2026-12-07): https://docs.nestjs.com/data/drizzle
- Node.js, *Process signal events* (accessed 2026-12-07): https://nodejs.org/api/process.html#signal-events

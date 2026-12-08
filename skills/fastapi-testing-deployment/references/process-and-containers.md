# Process model, containers, health and shutdown

## When to load this reference

Load when choosing Uvicorn workers, writing a container image and command, designing liveness and readiness, or diagnosing a deploy that drops requests, ignores `SIGTERM` or never exits.

## Process model

| Model | When | Constraints |
|---|---|---|
| One Uvicorn process per container, many replicas | Kubernetes, Nomad, ECS and similar | Platform owns replication and load balancing; memory per container is predictable |
| One container with `--workers N` | Single host, Docker Compose, no external replica manager | Pools multiply by N; shutdown must fan out to workers |
| Gunicorn with Uvicorn workers | Legacy or a specific process-management requirement | Extra layer; FastAPI no longer recommends the old base image pattern |
| Serverless handler | Managed platform | Lifespan and shutdown semantics may not exist; verify |

Rules:

- State the worker count and the per-worker pool budget. `workers * (pool_size + overflow)` must fit the database connection budget.
- Do not combine an orchestrator's replica count with `--workers` unless you have a measured reason; it doubles process management and multiplies connections.
- One process per container makes CPU and memory limits meaningful.
- Use `--proxy-headers` only behind a trusted proxy, and restrict trusted addresses; otherwise client IP and scheme can be spoofed.

## Container checklist

- Pinned base image, not a floating tag.
- Dependencies installed before application code is copied, so the layer cache works.
- Non-root `USER`; no build secrets in layers or environment history.
- Exec-form `CMD` or `ENTRYPOINT`: `["fastapi", "run", "app/main.py", "--port", "80"]`.
- The server is PID 1 or an init process reaps children and forwards signals.
- A `HEALTHCHECK` or platform probe points at a cheap endpoint, not a dependency-heavy one.
- `--timeout-graceful-shutdown` is set and is shorter than the platform's termination grace period.
- The application does not write to the container filesystem for durable state.

Shell form (`CMD fastapi run app/main.py`) starts a shell that may not forward `SIGTERM`, so the process is killed after the grace period and lifespan cleanup does not run. FastAPI's container documentation explicitly calls out exec form for this reason.

## Health and readiness

| Probe | Question | Should check | Should not check |
|---|---|---|---|
| Liveness | Is the process alive and not deadlocked? | Event loop responsive; a trivial handler | Database, provider, migrations |
| Readiness | Should this instance receive traffic? | Required dependencies reachable; startup complete | Deep business logic |
| Startup | Has initialization finished within the budget? | Migrations or model load complete | Per-request dependencies |

A liveness probe that checks the database restarts healthy pods during a database incident. A readiness probe that only returns 200 lets traffic reach an instance whose pool is unusable. Keep probes cheap and bounded; a probe that blocks on the event loop can cascade.

Return a stable body and status. Do not expose versions, connection strings or internal hostnames. If readiness depends on a provider, define the failure threshold and recovery behavior.

## Graceful shutdown sequence

1. Platform sends `SIGTERM`.
2. Server stops accepting new connections.
3. In-flight requests finish within `--timeout-graceful-shutdown`.
4. Lifespan cleanup runs after the yield: close HTTP clients, dispose engines, flush telemetry.
5. Process exits `0`. After the platform grace period, `SIGKILL` ends anything left.

Set the platform grace period above the server shutdown timeout plus cleanup. For Kubernetes, `terminationGracePeriodSeconds` must exceed the server timeout, and a `preStop` sleep or endpoint removal delay may be needed if the load balancer is slow to stop routing.

`SIGKILL` cannot be caught: anything not durable is lost. Background tasks are not drained by default; either accept the loss or move the work to a durable queue.

## Deployment verification (read-only)

The user performs the deploy. These are checks the user can run and report:

```bash
# Artifact identity (example; use the platform's command)
docker image inspect <image> --format '{{.Id}} {{.Config.Cmd}} {{.Config.User}}'

# Container health and readiness (read-only GETs)
curl -sS -o /dev/null -w '%{http_code} %{time_total}\n' <base>/health
curl -sS -o /dev/null -w '%{http_code} %{time_total}\n' <base>/ready

# Signal behavior on a disposable local container
docker run --rm --name fastapi-check -p 8000:80 <image>
# then, from another terminal:
docker stop --time 30 fastapi-check
```

Record: image digest, command, user, environment, each check with timestamp and status, the shutdown duration and the exit code. Do not send write requests during verification, and do not test against production without authorization.

## Failure signatures

| Signature | Likely cause | Next check |
|---|---|---|
| Container stops after ~10s every deploy | Shell-form `CMD`; SIGTERM not forwarded | Image command and PID 1 |
| 502s during rollout | Endpoint removed late or readiness too loose | Probe timing and preStop |
| Pod restarts during a database incident | Liveness checks the database | Separate liveness and readiness |
| New version serves partial features | Startup not complete before ready | Startup probe and readiness gate |
| DB connection exhaustion after scaling | Pools multiplied by workers/replicas | Connection budget |
| Shutdown logs missing | Process killed before cleanup | Grace period and server timeout |
| Requests fail on one replica | Per-instance state or local disk | Statelessness and shared storage |

## Sources

- FastAPI 0.165.2, *FastAPI in Containers — Docker* (exec form, proxy headers, one process per container; accessed 2026-12-08): https://fastapi.tiangolo.com/deployment/docker/
- FastAPI 0.165.2, *Server Workers — Uvicorn with Workers* (`--workers`; accessed 2026-12-08): https://fastapi.tiangolo.com/deployment/server-workers/
- Uvicorn settings documentation (current at access; verify the installed 0.56.0) (`--workers`, `--proxy-headers`, `--timeout-graceful-shutdown`, `--limit-concurrency`; accessed 2026-12-08): https://github.com/encode/uvicorn/blob/master/docs/settings.md
- Kubernetes documentation, *Configure Liveness, Readiness and Startup Probes* (accessed 2026-12-08): https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
- Docker documentation, *Dockerfile reference* (`CMD` shell and exec form; accessed 2026-12-08): https://docs.docker.com/reference/dockerfile/

Checked 2026-12-08. Probe fields, grace-period names and server flags are platform- and version-specific.

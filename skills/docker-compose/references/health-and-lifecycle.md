# Compose health and lifecycle

## When to load this reference

Load when startup order, readiness, restart behaviour, stop signals or health-check design is the task. It distinguishes "container started" from "dependency ready", and it keeps Compose lifecycle policy separate from a real supervisor or orchestrator.

## Startup versus readiness

Compose starts and stops containers in dependency order, based on `depends_on`, `links`, `volumes_from` and shared network mode. By default it waits only until a dependency container is running, not until the application inside it accepts work.

| Setting | Waits for | Guarantee |
|---|---|---|
| No dependency | Nothing | None |
| `depends_on: [db]` | Container start | No readiness |
| `condition: service_started` | Container start | No readiness |
| `condition: service_healthy` | Health check passes | Dependency reported healthy, not necessarily fully warm |
| `condition: service_completed_successfully` | Dependency exits zero | One-shot task finished successfully |

A health condition is a starting gate, not a substitute for application retries. Keep bounded retries and a clear failure message in the dependent service.

`restart: true` on a dependency relation means a dependent is restarted when the dependency is updated or restarted by a Compose operation. It does not make the dependency ready and does not replace reconnect logic.

## Health-check design

| Parameter | Meaning | Guidance |
|---|---|---|
| `test` | Command or exec array | Test the real dependency path, not process existence |
| `interval` | Time between checks | Long enough not to load the service, short enough to gate startup |
| `timeout` | Per-check limit | Shorter than the interval |
| `retries` | Consecutive failures before unhealthy | Match startup variance, not a guess |
| `start_period` | Initialization grace | Failures during it do not count toward retries |
| `start_interval` | Faster checks during start | Available only on newer engine versions; verify |

Design rules:

- Use an exec-form probe when possible. A shell-form probe needs a shell in the image; a distroless image may not have one.
- Probe the port and path the application actually serves, with the credentials or headers it needs.
- A database probe should confirm the database accepts connections, not merely that the process exists.
- A migration or init container should be a one-shot service with `service_completed_successfully`, not a long-running service with a sleep.
- A probe that always exits zero is worse than no probe because it creates false confidence.
- Keep probe output short; the runtime stores only a bounded amount of it.

## Restart policy

| Policy | Behaviour | Use |
|---|---|---|
| `no` | Never restart automatically | One-shot jobs, debugging, deliberate manual control |
| `always` | Restart on exit and on daemon start | Long-running services that should return |
| `on-failure` | Restart only on nonzero exit | Services where a clean exit is final |
| `unless-stopped` | Restart except when explicitly stopped | Common for a service the operator may pause |

A restart policy does not fix a crash loop, a missing dependency or a bad configuration. It can amplify load and fill logs. Check events, exit codes and health before increasing restarts.

## Signals and stop

| Control | Effect | Verify |
|---|---|---|
| Runtime default stop signal | Usually SIGTERM, then a grace period, then SIGKILL | Confirm the application handles it |
| `stop_signal` | Overrides the signal | Only when the application expects another signal |
| `stop_grace_period` | Time between signal and kill | Match the real flush and connection drain time |
| `init` | Runs a minimal init as PID 1 | Child reaping and signal forwarding |
| Exec-form `entrypoint`/`command` | Process receives signals directly | Process tree and stop timing |
| Shell-form command | A shell may be PID 1 | Signals may not reach the application |

After sending stop, the runtime waits for the grace period. If the process has not exited, it is killed. Data loss at this point is a shutdown-contract failure, not a Compose bug.

Measure the stop path: send the signal, watch logs, and record whether the process exited before the grace period and whether buffered data was flushed.

## Exit codes and events

- Exit code meaning is application-defined unless the runtime or orchestrator assigns one.
- A nonzero exit may be a crash, a failed health check, an OOM kill or an explicit application decision.
- Check `docker compose ps`, `docker compose logs`, `docker compose events` and `docker inspect` for state and health transitions.
- OOM is a kernel action; confirm it in cgroup memory events or kernel logs rather than inferring from the code alone.
- `depends_on` does not propagate exit status except for the completed-successfully condition.

## Resource settings and lifecycle

- `cpus`, `mem_limit`, `pids_limit` and `ulimits` are applied by the Compose implementation where supported; some `deploy` keys are Swarm-oriented and may be ignored or handled differently outside Swarm.
- Verify effective values with `docker inspect` or the host cgroup. A documented limit that is not enforced gives false assurance.
- A memory limit below the application's real working set causes OOM kills; a limit far above it lets one service starve others.
- A read-only root filesystem requires tmpfs or writable mounts for `/tmp`, caches and runtime sockets.
- Health checks and restart policies consume CPU and I/O; keep intervals reasonable.

## Lifecycle test plan

1. Start the stack with a clean project name.
2. Observe dependency creation order and health transitions.
3. Confirm the dependent waits for health and then succeeds.
4. Stop the dependency and confirm the dependent fails or retries as designed.
5. Restart the dependency and confirm recovery.
6. Recreate a stateful service and confirm the volume persists.
7. Send stop and measure graceful exit before the grace period.
8. Record startup time, health latency and stop time.

## Sources

- Docker, *Control startup and shutdown order* — dependency order, conditions, health checks and `restart: true`. https://docs.docker.com/compose/how-tos/startup-order/ — opened 2026-12-08.
- Docker, *Dockerfile reference* — `HEALTHCHECK` defaults, exit codes and start interval. https://docs.docker.com/reference/dockerfile/ — opened 2026-12-08.
- Docker, *Compose file reference* — service lifecycle and resource keys. https://docs.docker.com/reference/compose-file/ — opened 2026-12-08.
- Docker, *Resource constraints* — memory, CPU, swap and OOM semantics. https://docs.docker.com/engine/containers/resource_constraints/ — opened 2026-12-08.

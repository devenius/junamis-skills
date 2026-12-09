# Source selection for Docker operations

## When to load this reference

Load when you need the provenance behind a limit, logging default or recovery claim, when cgroup v1 and v2 appear to disagree, or when you must state which behaviour was measured locally and which came from documentation.

## Authority order

| Rank | Source | Use for | Do not use for |
|---|---|---|---|
| 1 | The running Engine, cgroup files and application metrics | Effective limits, actual usage, OOM and throttling evidence | A general statement about another version |
| 2 | Official Docker documentation for the installed release | Flags, defaults, restart, logging, health-check and volume behaviour | Host kernel or distribution policy |
| 3 | Linux kernel cgroup v2 documentation for the installed kernel | Controller files and semantics | Docker CLI syntax or Compose fields |
| 4 | OCI runtime specification | Neutral process, rlimit and mount fields | Docker defaults or Compose precedence |
| 5 | Distribution and storage documentation | Filesystem, volume driver, systemd and journal behaviour | Docker flag semantics |
| 6 | Project runbook and incident record | Ownership, approvals, retention and accepted risk | Public technical facts |

Measurements outrank documentation for "what happens here". Documentation outranks memory for defaults. When they conflict, record the version and the discrepancy.

## Dated register

| Topic | Source | Retrieved | Version note |
|---|---|---|---|
| Resource constraints | <https://docs.docker.com/engine/containers/resource_constraints/> | 2026-12-08 | Memory, swap and OOM behaviour; confirm the Engine |
| Logging drivers | <https://docs.docker.com/engine/logging/configure/> | 2026-12-08 | Default driver, rotation, non-blocking delivery |
| Restart policies | <https://docs.docker.com/engine/containers/start-containers-automatically/> | 2026-12-08 | Manual stop and daemon-restart nuances |
| Health check and stop signal | <https://docs.docker.com/reference/dockerfile/> | 2026-12-08 | `HEALTHCHECK` defaults; `--start-interval` requires Engine 25.0+ |
| Volume lifecycle and backup | <https://docs.docker.com/engine/storage/volumes/> | 2026-12-08 | Helper-container pattern; prune distinction |
| Prune scope | <https://docs.docker.com/reference/cli/docker/system/prune/> | 2026-12-08 | Exactly what `-a`, `--volumes` and filters remove |
| Events and retention | <https://docs.docker.com/reference/cli/docker/system/events/> | 2026-12-08 | 256-event retention; event names |
| Runtime flags | <https://docs.docker.com/reference/cli/docker/container/run/> | 2026-12-08 | API-gated options; confirm the API version |
| cgroup v2 interfaces | <https://docs.kernel.org/admin-guide/cgroup-v2.html> | 2026-12-08 | Kernel documentation; confirm the running kernel |
| Runtime configuration | <https://github.com/opencontainers/runtime-spec/blob/main/config.md> | 2026-12-08 | Specification `main`; pin a release for formal claims |
| Watchtower releases | <https://github.com/containrrr/watchtower/releases> | 2026-12-09 | Last release v1.7.1 on 2023-11-11; treat as stale |
| Diun releases | <https://github.com/crazy-max/diun/releases> | 2026-12-09 | 4.34.0 released 2026-11-19; notifier only |

## Version gating

Check and record:

- `docker version` for client, Engine and API.
- `docker info` for cgroup version, logging driver, storage driver and security options.
- Kernel release for cgroup v2 controller availability and interface files.
- Compose version, because resource, logging and stop keys differ across v2 and v5 lines.
- Init system and container runtime, because cgroup paths and process supervision differ.
- The deployment mechanism, because a Compose file, systemd unit or orchestrator may override the flag you inspected.

Reference anchors checked 2026-12-08 — Engine 29.10.1, Compose 5.8.1, kernel 7.3.8/6.18.67 — are orientation for this revision, not facts about the target host.

## Claims not to make

- Do not call a container "stable" from one `docker stats` sample.
- Do not claim an OOM kill from exit 137 alone; require the event or cgroup counter.
- Do not claim a log configuration is active because `daemon.json` changed; existing containers keep their original settings.
- Do not claim a backup is valid because the job exited 0; require a restore and an application check.
- Do not claim a stop is graceful because the exit code is 0; show the signal, drain, flush and timing.
- Do not assert a cgroup file, flag or default that was not confirmed on the installed version.
- Do not claim a production restart, prune or restore was executed when it was not.

## Sources

- Docker, *Resource constraints* — <https://docs.docker.com/engine/containers/resource_constraints/> — accessed 2026-12-08.
- Docker, *Configure logging drivers* — <https://docs.docker.com/engine/logging/configure/> — accessed 2026-12-08.
- Docker, *Start containers automatically* — <https://docs.docker.com/engine/containers/start-containers-automatically/> — accessed 2026-12-08.
- Docker, *Dockerfile reference* — <https://docs.docker.com/reference/dockerfile/> — accessed 2026-12-08.
- Docker, *Volumes* — <https://docs.docker.com/engine/storage/volumes/> — accessed 2026-12-08.
- Docker, *docker system prune* — <https://docs.docker.com/reference/cli/docker/system/prune/> — accessed 2026-12-08.
- Docker, *docker system events* — <https://docs.docker.com/reference/cli/docker/system/events/> — accessed 2026-12-08.
- Docker, *docker container run* — <https://docs.docker.com/reference/cli/docker/container/run/> — accessed 2026-12-08.
- Linux kernel, *Control Group v2* — <https://docs.kernel.org/admin-guide/cgroup-v2.html> — accessed 2026-12-08.
- Open Container Initiative, *Runtime specification — configuration* — <https://github.com/opencontainers/runtime-spec/blob/main/config.md> — accessed 2026-12-08.
- Watchtower releases — <https://github.com/containrrr/watchtower/releases> — accessed 2026-12-09; last release v1.7.1 (2023-11-11).
- Diun releases — <https://github.com/crazy-max/diun/releases> — accessed 2026-12-09; 4.34.0 (2026-11-19) is a notifier, not an updater.

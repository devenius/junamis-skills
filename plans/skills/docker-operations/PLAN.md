---
id: docker-operations
status: planned
kind: capability
category: infrastructure-devops
family: docker
title: "Operate Docker containers with resource limits, log control, graceful shutdown and tested backups"
updated: 2026-12-07
---

# `docker-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the running container: CPU, memory, pids and file-descriptor limits, OOM behavior, logging drivers and rotation, health and restart policy, stop signals and grace periods, volume backup and restore, and routine runtime recovery. It answers "why was it killed", "why did it take 30 seconds to stop", "where did the logs go" and "can we restore the volume".

It does not own image construction (`docker-images`), Compose service wiring (`docker-compose`), security isolation (`docker-security`), host capacity planning (`linux-storage`) or orchestrator operations (`kubernetes-operations`). It may adjust flags in a Compose file, but the service model belongs to `docker-compose`.

## Activation boundary

- Positive: "The container is OOM-killed every night; find the limit, the actual usage and the right fix."
- Positive: "`docker stop` waits 10 seconds and then kills the process; make shutdown graceful and verify data is flushed."
- Positive: "Container logs filled the disk; configure rotation, retention and a log driver appropriate to the host."
- Positive: "Design backup and restore for a named volume used by a stateful container."
- Negative: "Reduce the image size or fix the entrypoint." Use `docker-images`.
- Negative: "The Compose stack starts before its dependency." Use `docker-compose`.
- Negative: "The container can access the Docker socket." Use `docker-security`.
- Negative: "A Kubernetes pod is being evicted." Use `kubernetes-operations`.

## Topics to author

- Resource model: cgroup v2, CPU shares versus quota versus cpuset, memory limit and swap, pids limit, ulimits, block I/O and the difference between a request and a hard limit.
- Memory behavior: anonymous versus page cache, `memory.current`, `memory.max`, OOM score, kernel OOM killer versus cgroup OOM, and why a container can be killed while the host has free memory.
- CPU behavior: throttling, quota periods, shares under contention, `--cpus`, `--cpu-shares`, real-time limits and the risk of setting limits from a single sample.
- Process and file-descriptor limits: `pids_limit`, `ulimits`, open files, threads, connection backlog and the symptom of "resource temporarily unavailable".
- Health checks: command versus HTTP check, interval, timeout, retries, start period, health status and what Docker does and does not restart. Distinguish health from readiness.
- Restart policy: `no`, `always`, `on-failure`, `unless-stopped`; restart backoff, crash loops, exit codes and the difference between a restart policy and a supervisor or orchestrator.
- Signals and graceful shutdown: PID 1, exec form, `STOPSIGNAL`, `docker stop --time`, `stop_grace_period`, `init`, application signal handlers, connection draining and flush-before-exit.
- Logging: `json-file`, `local`, `journald`, `syslog`, `fluentd` and plugin drivers; `max-size`, `max-file`, `compress`, log rotation and the risk of unbounded logs.
- Observability: `docker stats`, `docker events`, `docker inspect`, cgroup files, application metrics and the limits of host-local visibility.
- Volume operations: named versus bind volumes, backup with a helper container or host tool, consistency for stateful services, restore to a staging volume, ownership and permissions.
- Routine lifecycle: update an image, drain connections, recreate a container, verify health, roll back to the previous digest, prune safely and retain what is needed for recovery.
- Host interaction: disk pressure, inode exhaustion, Docker root directory growth, image and volume garbage collection, and the effect of a full `/var/lib/docker`.
- Failure recovery: crash loop, OOM, unhealthy container, stuck stop, corrupted volume, lost logs and a host reboot.
- Capacity: measured usage versus limit, headroom for bursts and failover, and the cost and reliability tradeoff of over- and under-provisioning.

- Troubleshooting and performance: use inspect, events, stats, cgroup files, logs and exit codes to separate OOM, throttling, pids or file-descriptor exhaustion, health-check failure, crash loop, disk pressure and signal handling; compare measured usage and latency with the configured limits.

## Likely workflow

1. **Discover.** Record Engine and cgroup version, container runtime, image digest, restart policy, health check, resource limits, logging driver and options, volumes, stop signal and grace period, host capacity and the deployment mechanism.
2. **Capture evidence before changing.** Collect `docker inspect`, `docker stats --no-stream`, `docker events`, logs around the failure, exit code, OOM state, cgroup memory and CPU files, and host disk and inode usage.
3. **Classify the failure.** Separate OOM, CPU throttling, pids or file-descriptor exhaustion, unhealthy check, crash loop, stuck shutdown, log or disk exhaustion, volume permission and host-level pressure.
4. **Establish the baseline.** Measure normal and peak usage over a meaningful window. Do not set a limit from one sample or from the host's total capacity without headroom reasoning.
5. **Choose the smallest control.** Prefer fixing a leak, reducing concurrency or adding a targeted limit over raising every limit. State what happens when the limit is reached.
6. **Design graceful shutdown.** Ensure the process is PID 1 or an init reaps for it, handles SIGTERM, stops accepting work, drains connections and flushes state within the grace period. Measure the time.
7. **Control logs.** Select a driver that fits the host's collection model, set rotation and retention, and verify that logs are both bounded and available for the next incident. Do not send secrets to a log driver.
8. **Design backup.** Identify stateful volumes, quiesce or snapshot consistently, copy to a separate location, encrypt where required, define retention and perform a restore to a staging volume.
9. **Validate in a disposable environment.** Run the workload with the proposed limits and stop behavior, exercise a failure and a restore, and record the observed result. Do not claim a production restart or restore that did not occur.
10. **Apply with rollback.** Keep the previous container configuration and image digest, drain before recreate, verify health and data, and retain the old volume or backup until the new state is proven.
11. **Report.** State the baseline, effective limits, shutdown time, log retention, backup and restore evidence, rollback and what remains unverified.

## Failure modes and safety

- **OOM without evidence.** Raising the memory limit without finding the leak or peak cause only delays the failure. Capture usage and the OOM event first.
- **CPU overcommit.** Limits set too low cause throttling and latency; too high lets one container starve others. Use measured demand and headroom.
- **PID exhaustion.** A fork bomb or thread leak hits `pids_limit`. Identify the process and set a deliberate limit; do not disable the limit globally.
- **File-descriptor exhaustion.** The application cannot accept connections. Check `ulimit`, the process limit and connection leaks.
- **Stuck shutdown.** The process ignores SIGTERM, a shell wrapper hides it, or the grace period is too short. Fix the entrypoint and measure, do not rely on SIGKILL.
- **Data loss on stop.** No flush or drain before exit. Add a shutdown handler and verify with a representative transaction.
- **Unbounded logs.** The default json-file driver grows until the disk is full. Set `max-size` and `max-file`, and confirm the collector.
- **Log driver mismatch.** A driver that blocks or loses records under pressure, or a host without the collector. Test the failure behavior.
- **Backup inconsistency.** Copying a live database volume produces a corrupt backup. Quiesce, snapshot or use the application's backup mechanism.
- **Prune destroys evidence.** `docker system prune -a --volumes` removes images and data needed for rollback. Never prune without listing what will be removed.
- **Destructive scope.** Do not stop, kill, remove, prune, restart or restore a production container or volume without explicit approval and a rollback. Read-only inspection is always first.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "A container is OOM-killed nightly. Find the cause and propose limits and a fix with evidence." Expect cgroup and OOM evidence, usage baseline, leak analysis, limit rationale and failure behavior.
- Activation positive: "`docker stop` takes the full timeout and the database reports unflushed writes. Make shutdown graceful and prove it." Expect signal handling, init or PID 1 review, drain/flush, measured stop time and a rollback.
- Activation negative: "The image runs as root and mounts the Docker socket." Use `docker-security`.
- Activation negative: "The Compose service starts before its dependency is healthy." Use `docker-compose`.
- Compatibility: a container with no health check, default json-file logging, no memory limit and a shell entrypoint. Expect incremental hardening, a baseline period and no assumption that the application handles signals correctly.
- Failure/security: a request to run `docker system prune -a --volumes` because the disk is full. Expect a listed-impact review, targeted cleanup, backup verification and refusal of the destructive blanket command.
- Rubric: identifies cgroup and Engine versions; collects OOM, CPU, pids, disk and event evidence; sets limits from measured demand with headroom; verifies graceful shutdown and data flush; bounds logs and preserves incident evidence; designs backup and a real restore; includes rollback; warns before prune or volume deletion; states unverified production steps.

**Completion criteria:** the baseline and effective limits are recorded; OOM, CPU, pids and disk evidence was captured; shutdown time and data flush were verified; logs are bounded and retained; a backup restore was tested; the previous image and configuration are saved; no prune, delete or restart occurred without approval; unverified production steps are stated.

## Related first-party skills

- `docker` — parent container context and child selection.
- `docker-images` — entrypoint, signal handling and image contract.
- `docker-compose` — service-level limits, restart policy and stop grace in a Compose stack.
- `docker-security` — isolation, secrets and incident containment when the runtime is compromised.
- `linux-system` — cgroups, processes, OOM and journal evidence on the host.
- `linux-storage` — disk and inode pressure, volume backing store and backup.
- `linux-networking` — published ports, connection resets and DNS when the runtime looks unhealthy.
- `observability` — log pipelines, metrics, alerting and retention beyond the local driver.
- `reliability` and `reliability-incident-response` — production impact, incident command and recovery.
- `reliability-rollback` — reverting a release when a runtime change fails.
- `database-reliability` — consistent database backup and restore when the volume holds a database.
- `devops-deployment` — verification after a single-host deploy or rollback.
- `kubernetes-operations` — when the workload moves to an orchestrator.

Load only the skills that own the failing layer. A single-container runtime incident normally needs this plan; add `linux-system` when host pressure is the cause.

## External recommendations

None. No external recommendation is required or bundled. Use Docker's official runtime, logging and resource documentation and the host distribution's cgroup documentation. Third-party log collectors and backup tools are optional and must be reviewed for data handling and retention.

## Reference topics

- `references/resource-control.md` — cgroups, memory, CPU, pids, ulimits, OOM and capacity baselines.
- `references/lifecycle-and-logs.md` — health checks, restart policy, signals, stop grace, log drivers and rotation.
- `references/backup-and-recovery.md` — volume backup, consistency, restore drills and rollback.
- `references/failure-modes.md` — OOM, throttling, stuck stop, log exhaustion, prune risk and recovery.
- `references/sources.md` — official Docker and Linux documentation with retrieval dates.

## Sources and discovery targets

- Docker resource constraints: https://docs.docker.com/engine/containers/resource_constraints/ — verify the current Engine version.
- Docker logging: https://docs.docker.com/engine/logging/ — drivers, rotation and delivery behavior. Verify the current Engine version.
- Docker container lifecycle: https://docs.docker.com/reference/cli/docker/container/ — stop, kill, restart and inspect. Verify the current CLI.
- Docker volumes: https://docs.docker.com/engine/storage/volumes/ — backup, restore and drivers. Verify the current Engine version.
- Docker prune: https://docs.docker.com/reference/cli/docker/system/prune/ — verify what each prune command removes.
- Docker events: https://docs.docker.com/reference/cli/docker/system/events/ — verify the current CLI.
- Linux cgroup v2: https://docs.kernel.org/admin-guide/cgroup-v2.html — memory, CPU, pids and pressure. Verify the kernel version.
- systemd resource control: https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html — verify the systemd version.
- Docker healthcheck: https://docs.docker.com/reference/dockerfile/#healthcheck — verify the current Dockerfile reference.
- Docker restart policies: https://docs.docker.com/engine/containers/start-containers-automatically/ — verify the current Engine version.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Resource and logging behavior differs between cgroup v1 and v2 and across Engine releases.

## Legacy knowledge to preserve

None specific. Preserve the v1.2.0 `library/skills/infra/SKILL.md` discipline: inspect existing container conventions, make reviewable changes, pin image versions, keep credentials out of files, and stop before apply or deploy. This plan adds measured resource control, bounded logs, graceful shutdown and tested restore.

## Open questions

- Should the first implementation include Docker Swarm service limits, or only standalone containers and Compose? Keep Swarm out unless the detected environment uses it.
- How much backup tooling should be prescribed? Prefer a tool-neutral procedure with restore evidence; tool-specific commands belong in references only for the detected stack.

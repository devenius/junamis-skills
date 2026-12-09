---
name: docker-operations
description: "Operate running Docker containers: set CPU, memory, pids and ulimit limits from measured demand, diagnose OOM kills and throttling, choose and rotate logging drivers, design health checks, restart policy and graceful shutdown, and back up, restore and recover volumes and runtime state. Use when a container is killed, slow to stop, losing logs, filling a disk or needs a tested restore."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: docker
  category: infrastructure-devops
  kind: capability
---

# Docker operations

## Purpose and activation

Outcome: a container that stays inside a measured resource budget, stops gracefully and flushes its data, produces bounded logs that survive to the next incident, recovers predictably from a crash or host reboot, and has a restore path that was actually exercised. This skill answers "why was it killed", "why did it take 30 seconds to stop", "where did the logs go" and "can we restore the volume".

Activate this skill when:

- A container is OOM-killed, throttled, or hitting a pids or file-descriptor limit.
- `docker stop` waits for the full timeout and the process is killed, or shutdown loses in-flight work.
- Container logs filled the disk, rotation is missing, or the logging driver does not reach the collector.
- A health check or restart policy is missing, flapping or hiding a crash loop.
- You need backup and restore for a named volume, a rollback for a runtime change, or recovery after a host reboot.

## When not to use

- **Image size, base image, entrypoint or Dockerfile structure.** Use `docker-images`; this skill verifies the running signal behaviour, not the build.
- **Compose service wiring, networks, `depends_on`, profiles or override precedence.** Use `docker-compose`; limits and stop grace configured there are still reviewed here.
- **Isolation, capabilities, seccomp, socket exposure or secret rotation.** Use `docker-security`.
- **Host capacity, filesystem or inode pressure, LVM and disk replacement.** Use `linux-storage`; host cgroup, process and OOM evidence belongs to `linux-system`.
- **A log pipeline, long-term retention, metrics or alerting beyond the local driver.** Use `observability` or `observability-logging`.
- **Database-consistent backup semantics for the engine in the volume.** Use `database`; this skill owns the container and volume mechanics around it.
- **Kubernetes eviction, probes, pod disruption or node pressure.** Use `kubernetes-operations`.
- **A release rollout or post-deploy verification.** Use `devops-deployment`; rollback execution belongs to `reliability-rollback`.
- **Stopping, killing, recreating, pruning, deleting a volume or restoring production data.** The user performs it after approval; this skill produces the evidence and the reviewed sequence.

## Project discovery

Capture the running state before changing it.

| Area | Evidence to collect |
|---|---|
| Engine and host | `docker version`, Engine API, cgroup v1 or v2, distribution, kernel, active LSM and enforcement mode, container runtime, Docker root directory filesystem. |
| Deployment path | Standalone `docker run`, Compose project, file revision and Compose version, systemd unit, or orchestrator. This determines which setting is authoritative. |
| Image identity | Digest, tag, entrypoint and command, user, `STOPSIGNAL`, image health check. |
| Resource configuration | Memory, swap, memory reservation, CPU quota and shares, cpuset, pids limit, ulimits, block I/O settings. |
| Runtime evidence | `docker inspect`, `docker stats --no-stream`, exit code, OOM state, cgroup memory/CPU/pids files, `docker events`. |
| Health and restart | Health command and options, current health, restart policy, restart count, last start time. |
| Shutdown | PID 1 process, signal handlers, `--init`, stop signal, stop timeout or Compose `stop_grace_period`. |
| Logging | Driver, options, rotation, delivery mode, collector path, disk usage of the log files. |
| Storage | Named and anonymous volumes, bind mounts, mountpoint, size, ownership, backup method and last restore. |
| Host pressure | Free memory, swap use, disk and inode use, load average, other containers on the same host. |
| Acceptance | The symptom, the measurement window, the recovery target and the owner who accepts the change. |

Reference version anchors verified 2026-12-08 (Engine 29.10.1, Compose 5.8.1, kernel 7.3.8/6.18.67) are orientation only. Resource and logging behaviour differs between cgroup v1 and v2 and across Engine releases; confirm the installed versions before making a version-specific claim.

## Workflow

1. **Capture evidence before changing.** Inspection is read-only by default. Collect inspect output, stats, events, logs around the failure, exit code, OOM state, cgroup memory/CPU/pids files, and host disk and inode use. Record the timestamps.
2. **Classify the failure.** Separate OOM, CPU throttling, pids or file-descriptor exhaustion, unhealthy check, crash loop, stuck shutdown, log or disk exhaustion, volume permission and host-level pressure. Use the table below.
3. **Establish a baseline.** Measure normal and peak usage over a meaningful window that includes the failure. Do not set a limit from one sample, from the host total, or from a number copied from another service.
4. **Choose the smallest control.** Prefer fixing the leak, reducing concurrency, bounding a queue or correcting a file descriptor leak over raising every limit. State what happens when the limit is reached.
5. **Design shutdown.** Ensure the application is PID 1 or an init reaps for it, handles the configured signal, stops accepting work, drains connections and flushes state inside the grace period. Measure the time.
6. **Bound the logs.** Select a driver that fits the host's collection model, set rotation and retention, and verify that logs are both bounded and available for the next incident. Do not send secrets or personal data to a log driver.
7. **Design backup.** Identify stateful volumes, quiesce or snapshot consistently, copy to a separate location, define retention and encryption, and perform a restore into a staging volume.
8. **Validate in a disposable environment.** Run the workload with the proposed limits and stop behaviour, exercise a failure and a restore, and record the observed result.
9. **Apply with rollback.** Keep the previous configuration and image digest, drain before recreate, verify health and data, and retain the old volume or backup until the new state is proven.
10. **Report and stop.** State the baseline, effective limits, shutdown time, log retention, restore evidence, rollback and everything unverified. Do not stop, prune, delete or restore production without explicit approval.

### Classify before changing

| Symptom | First evidence | Smallest credible control |
|---|---|---|
| Container exits with 137 and an OOM event | `docker events` OOM, exit code, `memory.events`, `memory.current` vs `memory.max` | Fix the leak or peak; then set memory and swap deliberately |
| High latency under load, low CPU utilisation | `cpu.stat` `nr_throttled` and `throttled_usec`, quota vs period | Raise or remove the quota, or reduce concurrency; check shares |
| `resource temporarily unavailable` on fork/thread creation | `pids.current` vs `pids.max`, `pids.events` | Find the leak or fork bomb; set a deliberate pids limit |
| Cannot accept connections, `Too many open files` | Process limits, `ls /proc/<pid>/fd`, connection count | Fix the leak; raise `nofile` only to a measured value |
| Health status `unhealthy` but the process runs | Health command, interval, timeout, start period, retries | Fix the check or the dependency; do not mask it with restarts |
| Restarting repeatedly | Exit code, restart count, logs from the previous instance | Fix the crash; use `on-failure` with a retry bound while diagnosing |
| Stop always reaches the timeout | PID 1, signal handler, shell wrapper, grace period | Fix signal handling or the entrypoint; measure the drain |
| Disk full or inode exhaustion | `df`, `df -i`, Docker root directory, log file sizes | Bound logs, clean targeted artefacts, expand only with a capacity plan |
| Volume permission denied after recreate | Runtime UID/GID, volume ownership, userns mode | Correct ownership or the runtime user; do not chmod 777 |

## Correctness, performance and operations

**Correctness**

- A limit is a contract. Record the unit, the scope (container or Compose service), and what the application does when the limit is reached.
- `--memory` is a hard cgroup limit; `--memory-reservation` is a soft limit that only takes effect under contention. Do not present the soft limit as a guarantee.
- Swap semantics are easy to misread: if `--memory-swap` is unset and `--memory` is set, the container can use swap up to the memory value; setting both to the same value disables swap. State the total the container can consume.
- `--cpus` is a quota, `--cpu-shares` is a relative weight enforced only under contention, and `--cpuset-cpus` pins CPUs. They solve different problems; do not substitute one for another.
- The pids controller counts tasks. A limit can be exceeded by moving processes into the cgroup, but `fork` and `clone` fail once the limit would be violated.
- A health check is not readiness. Docker does not remove an unhealthy container from a load balancer, and the restart policy reacts to exit rather than to health status.

**Performance**

- Set CPU limits from a measured peak plus explicit headroom, not from the host core count. A quota that is too low causes throttling even when the host is idle.
- Memory headroom must cover page cache, allocator behaviour and burst concurrency. A limit equal to the steady-state resident set invites OOM kills during a spike.
- Disk I/O and network limits are separate from CPU and memory. Adding a CPU limit does not bound I/O.
- Measure the cost of a health check and a log driver under load; a probe that runs a heavy command every few seconds competes with the workload.
- Capacity decisions belong with `linux-storage` and `performance`; this skill supplies the per-container measurement.

**Operations**

- Changing the logging driver in `daemon.json` affects only newly created containers. Existing containers keep their original driver and options until recreated.
- `docker events` retains only the last 256 events. Capture the relevant window during the incident; do not rely on it as a long-term audit log.
- The default `json-file` driver performs no rotation unless configured. The `local` driver is documented as rotating by default and is the recommended default for general use, but confirm the installed Engine and collector before switching.
- Non-blocking log delivery protects the application from back pressure, but when the buffer is full new messages are dropped. Choose blocking or dropping deliberately.
- A restart policy is not a supervisor. It starts a container after exit or daemon restart; it does not understand dependencies, readiness or a crash loop's cause.
- Do not combine a Docker restart policy with a host process manager that also starts the container; the two will conflict.
- Automatic image updates are a change, not routine maintenance: prefer notify-first, pin by digest, back up stateful volumes and keep the previous digest for rollback (see [Update automation](references/update-automation.md)).
- A prune is a data operation. List what will be removed, verify backups and retain the rollback artefacts before any cleanup.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| OOM without evidence | Container exits 137; someone raises the memory limit immediately | Capture `memory.events`, `memory.current`, `memory.peak` and the request pattern; fix the leak or peak, then set limit and swap with headroom. |
| Limit set from one sample | Stable for days, then killed at the nightly peak | Re-baseline over a full cycle; set the limit from peak plus headroom and record the observation window. |
| CPU overcommit | Latency spikes while host CPU looks free | Inspect throttling in `cpu.stat`; raise the quota or reduce concurrency; use shares only for contention priority. |
| PID exhaustion | Fork or thread creation fails | Identify the leaking process or fork bomb, restart under control, set `--pids-limit` deliberately. |
| File-descriptor exhaustion | Connections refused; `Too many open files` | Find the descriptor or connection leak; raise `nofile` only to the measured need. |
| Stuck shutdown | Every stop takes the full timeout and ends in SIGKILL | Fix PID 1 and the signal handler, remove the shell wrapper, use `--init` where appropriate, measure the drain. |
| Data loss on stop | Unflushed writes after a clean-looking stop | Add a shutdown handler, stop accepting work, flush before exit, and test with a representative transaction. |
| Unbounded logs | Disk fills; Docker root directory grows | Set `max-size` and `max-file` or use the `local` driver; recreate the container; verify the collector. |
| Log driver mismatch | Records lost under pressure or absent at the collector | Test blocking versus non-blocking, confirm the collector and buffer, and document the drop behaviour. |
| Inconsistent backup | Restore succeeds but the data is corrupt | Quiesce, snapshot or use the application's backup mechanism; restore to staging and validate. |
| Prune destroys evidence | Images or volumes needed for rollback are gone | Stop; list what remains; restore from backup; add retention and a pre-prune review. |
| Host pressure misread as container fault | Several containers fail together | Check host memory, disk, inodes and load; route to `linux-system` or `linux-storage`. |

Report what could not be measured: a missing cgroup file, a host without swap accounting, a collector that was unavailable, or a restore that was not permitted. Never present an unrun restore, restart or production check as passed.

## Verification and completion criteria

- Baseline and peak usage recorded over a stated window, with the evidence source and timestamps.
- Effective limits read back from the running container or Compose service, not only from the proposed command.
- OOM, throttling, pids and file-descriptor evidence captured where relevant, with the chosen control and its failure behaviour.
- Stop behaviour measured: signal sent, drain and flush observed, total stop time within the configured grace period.
- Logs bounded by configuration and verified on a recreated container; retention and collector path recorded.
- Backup taken with a consistency method appropriate to the data; restore performed into a staging volume and validated by the application or a checksum.
- Previous image digest and configuration retained; rollback steps written and, where possible, exercised.
- No stop, kill, remove, prune, volume delete or production restore executed without explicit approval.
- Unverified production steps and residual risk stated in the report.

Complete when the requester can answer from the record: what the normal and peak demand is, which limit applies and why, how long a graceful stop takes, where the logs go and for how long, and when the last restore was proven.

## Related first-party skills

- `docker` — container model, engine context and child selection.
- `docker-images` — entrypoint, signal handling and the image contract.
- `docker-compose` — service-level limits, restart policy and stop grace in a Compose stack.
- `docker-security` — isolation, secret handling and containment when the runtime is compromised.
- `linux`, `linux-system` — cgroups, processes, OOM evidence, systemd units and journal.
- `linux-storage` — disk and inode pressure, volume backing store and backup.
- `linux-networking` — published ports, connection resets and DNS when the runtime looks unhealthy.
- `observability`, `observability-logging` — log pipelines, metrics, retention and alerting beyond the local driver.
- `reliability`, `reliability-incident-response`, `reliability-rollback` — production impact, incident command and reverting a failed change.
- `database` — engine-specific backup, restore and consistency semantics.
- `devops`, `devops-deployment` — deployment verification, promotion and rollback sequencing.
- `self-hosting-update-automation` — estate-wide notify-versus-apply policy for Diun and Watchtower; this skill owns the container runtime and rollback.
- `performance` — capacity, latency and throughput analysis beyond one container.
- `kubernetes`, `kubernetes-operations`, `cloud` — when the workload or volume moves to a managed platform.

Load only the skills that own the failing layer. A single-container runtime incident normally needs this skill; add `linux-system` when host pressure is the cause.

## External recommendations

None bundled. No third-party log collector, backup tool, monitoring agent or container image is recommended or installed. For container resource metrics, cAdvisor (Apache-2.0) exposes per-container CPU, memory, network and filesystem usage for the runtime this skill operates: <https://github.com/google/cadvisor> (v0.61.1, accessed 2026-12-09). This skill owns the measured cgroup baseline, limit choice and failure classification; cAdvisor owns the metrics exposition and its product UI/operations. The first-party fallback is this skill, its references and the official Docker and Linux documentation cited below. Any third-party tool is an optional dependency to review for data handling, retention, licence and supply-chain risk under `security-supply-chain`; it does not replace the measured baseline or the restore drill.

## Sources

- Docker, *Resource constraints* — memory, swap, CPU, OOM behaviour and cgroup implications. <https://docs.docker.com/engine/containers/resource_constraints/> — accessed 2026-12-08.
- Docker, *Configure logging drivers* — default driver, `local` recommendation, rotation, delivery modes and driver limits. <https://docs.docker.com/engine/logging/configure/> — accessed 2026-12-08.
- Docker, *Start containers automatically* — restart policies and their interaction with manual stops and process managers. <https://docs.docker.com/engine/containers/start-containers-automatically/> — accessed 2026-12-08.
- Docker, *Dockerfile reference* — `HEALTHCHECK` options and defaults, exit codes, `STOPSIGNAL`. <https://docs.docker.com/reference/dockerfile/> — accessed 2026-12-08.
- Docker, *Volumes* — lifecycle, backup and restore with a helper container, read-only mounts and pruning. <https://docs.docker.com/engine/storage/volumes/> — accessed 2026-12-08.
- Docker, *docker system prune* — what `-a`, `--volumes` and `--filter` remove. <https://docs.docker.com/reference/cli/docker/system/prune/> — accessed 2026-12-08.
- Docker, *docker system events* — event types including `oom`, `die`, `kill` and `health_status`, and the 256-event retention. <https://docs.docker.com/reference/cli/docker/system/events/> — accessed 2026-12-08.
- Docker, *docker container run* — limits, `--init`, `--stop-signal`, `--stop-timeout`, log options and restart policy. <https://docs.docker.com/reference/cli/docker/container/run/> — accessed 2026-12-08.
- Linux kernel, *Control Group v2* — `memory.current`, `memory.max`, `memory.events`, `memory.peak`, `pids.*`, `cpu.max`, `cpu.stat`, `cpu.weight`. <https://docs.kernel.org/admin-guide/cgroup-v2.html> — accessed 2026-12-08.
- Watchtower v1.7.1 release (2023-11-11) and Diun 4.34.0 release (2026-11-19) — update automation staleness and notify-only behaviour. <https://github.com/containrrr/watchtower/releases> · <https://github.com/crazy-max/diun/releases> — accessed 2026-12-09.

The pages above are living documentation. Flags, defaults, log-driver behaviour and cgroup interfaces change; confirm them against the installed Engine, kernel and distribution before making a version-specific claim. The anchors in this revision were checked 2026-12-08 but were not verified on the target host.

## Reference map

| File | Load when |
|---|---|
| [Resource control](references/resource-control.md) | You are setting memory, CPU, pids or ulimits, diagnosing OOM or throttling, or building a capacity baseline. |
| [Lifecycle and logs](references/lifecycle-and-logs.md) | Health checks, restart policy, signals, stop grace, log drivers, rotation or delivery behaviour is the question. |
| [Backup and recovery](references/backup-and-recovery.md) | You need volume backup, a restore drill, rollback, prune safety or recovery after host reboot. |
| [Update automation](references/update-automation.md) | Watchtower, Diun or another image-update mechanism is proposed, or an automatic update needs a rollback plan. |
| [Failure modes](references/failure-modes.md) | A container is killed, stuck, flapping, losing logs or out of disk, and you must classify it before changing anything. |
| [Sources](references/sources.md) | You need the dated register, the version gate or the boundary between measured and assumed behaviour. |

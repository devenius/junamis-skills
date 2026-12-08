# Docker runtime failure modes and recovery

## When to load this reference

Load when a container is killed, slow, flapping, out of disk, losing logs or holding state that may be corrupted. The order is always: capture evidence, classify, choose the smallest control, validate, then apply with rollback.

## First ten minutes

- Record the container ID, image digest, start time, restart count and exit code.
- Capture `docker inspect`, `docker stats --no-stream` and `docker events --since <window>` while the evidence still exists.
- Save the last logs from the failed instance, not only the new one.
- Read the container's cgroup path from `/proc/<pid>/cgroup` and capture `memory.current`, `memory.peak`, `memory.events`, `cpu.stat` and `pids.*` where present.
- Check host memory, swap, load, disk and inode use. Several failing containers usually mean a host problem.
- Note the deployment path and whether it will recreate the container automatically while you investigate.

`docker events` keeps only the last 256 events. Capture the window now; do not plan to query it tomorrow.

## Classification matrix

| Class | Distinguishing evidence | Not to be confused with |
|---|---|---|
| Cgroup OOM | `oom`/`oom_kill` in `memory.events`, OOM event, exit 137, usage at `memory.max` | Host OOM killer choosing a process, application abort |
| Host memory pressure | Host free memory low, swap thrash, other containers affected | One container's limit being too low |
| CPU throttling | `nr_throttled`/`throttled_usec` rising, latency spikes, host CPU idle | Application lock contention or a slow dependency |
| Pids limit | `pids.current` at `pids.max`, `pids.events`, fork/thread creation errors | File-descriptor exhaustion |
| File-descriptor limit | `Too many open files`, descriptor count near the rlimit | Connection pool exhaustion with descriptors available |
| Health-check failure | `health_status` unhealthy, probe output, retries exhausted | Process exit; Docker does not restart on health alone |
| Crash loop | Repeated `die`/`restart`, non-zero exit, short lifetime | Restart policy working as designed after a clean exit |
| Stuck shutdown | Stop always reaches the timeout, final SIGKILL, no drain log | Slow but successful drain |
| Log or disk exhaustion | Docker root directory full, large log files, `df -i` exhausted | Application disk quota inside a volume |
| Volume permission | Permission denied after recreate, wrong owner | Corrupted data |
| Host reboot | All containers stopped at boot, mounts missing | A single container crash |

## OOM

1. Confirm a cgroup OOM, not just exit 137: check `memory.events` and the `oom` event.
2. Compare `memory.current` and `memory.peak` with `memory.max` and the swap allowance.
3. Decide whether the pattern is a leak (monotonic growth across restarts), a burst (peak concurrency, batch, cache warm-up) or an undersized limit.
4. Fix the leak or bound the queue/concurrency first. If the limit is genuinely low, raise memory and set swap deliberately, with a stated total.
5. Do not use `--oom-kill-disable` to stop the symptom; without a memory limit it risks the host.
6. Re-test at the limit in a disposable environment and record the behaviour.

## CPU throttling

- Read `cpu.stat`: `nr_periods`, `nr_throttled`, `throttled_usec`. A high throttled time with rising latency is the signal.
- Compare the quota with the observed CPU seconds per request or job. A quota below the peak causes queueing even on an idle host.
- Reduce concurrency, batch size or work per request before raising the quota.
- Use `--cpu-shares` only to prioritise under contention; it is not a latency guarantee.
- Re-measure after the change; removing a quota can let one container starve its neighbours.

## Pids and file descriptors

- A fork bomb or thread leak can exhaust tasks before memory. Identify the parent process and the growth pattern.
- Set `--pids-limit` deliberately after the fix. `-1` removes the boundary and is rarely appropriate for an application.
- For descriptors, inspect the process's open files and the connection lifecycle. Fix the leak before raising `nofile`.
- Raise a hard rlimit only when the application genuinely needs it; the host may cap what the container can raise.

## Health and crash loops

- Read the stored probe output. The first 4096 bytes are kept in the health status; a failing probe often names the real dependency.
- Check `--start-period`. A cold start longer than the grace period produces false failures; an overly long period hides a real failure.
- A health check does not trigger a restart. If the container is restarting, the process is exiting; inspect the exit code and previous logs.
- Bound `on-failure` retries while diagnosing so a crash loop does not consume the host. Do not remove the restart policy permanently.
- Confirm the application is not failing because a dependency is unavailable. Restarting it faster will not fix the dependency.

## Stuck or lossy shutdown

1. Identify PID 1 and whether it handles the configured stop signal.
2. Check for a shell wrapper that does not forward signals; use exec form or `--init`.
3. Confirm the stop timeout source: `--stop-timeout`, Compose `stop_grace_period`, or the stop command.
4. Look for a drain log and a flush/commit log. Their absence is the evidence.
5. Time the stop from signal to exit in a disposable environment. If it always reaches SIGKILL, the shutdown is not graceful.
6. Fix the application shutdown path; do not shorten the grace period to make stops look fast.

## Logs and disk

- Identify the driver and rotation settings for the **running** container. Daemon changes do not retroactively affect existing containers.
- Measure the log files and the Docker root filesystem. A full filesystem can stop image pulls, container creation and logging.
- Set `max-size` and `max-file`, or use the `local` driver, then recreate the container.
- If delivery is non-blocking, confirm the buffer and the drop behaviour. If blocking, confirm the collector cannot block the application indefinitely.
- Free space with targeted cleanup, not a blanket prune. List images, containers, volumes and build cache before removing anything.
- Preserve logs needed for the incident before rotating or deleting them.

## Volumes and data

- Stop writing before investigating a suspected corrupted volume.
- Preserve the volume or a filesystem snapshot; do not `docker volume rm` it.
- Restore the last verified archive into a new volume, validate with the application, then switch the mount.
- Check ownership and user-namespace mapping after restore.
- Record the data-loss window between the backup timestamp and the failure.

## Host reboot and daemon restart

- Confirm the restart policy and whether the daemon itself starts at boot.
- Verify that bind-mount sources exist before the container starts; with `-v`, a missing host path can silently become an empty directory.
- Run the application's consistency check after an unclean shutdown.
- Do not assume `--live-restore` covers reboot; it is a daemon-upgrade feature and interrupts networking and user input.

## Actions to refuse

- Raising every limit or removing limits because one container failed.
- `--oom-kill-disable`, `--pids-limit=-1` or unlimited swap as a first response.
- `SIGKILL` as the normal stop path, or shortening the grace period to hide a signal-handling defect.
- `docker system prune -a --volumes` or `docker volume prune` on a production host without a listed impact review and verified backups.
- Deleting a container or volume that holds the only evidence or the only copy of data.
- Recreating with `latest` instead of the recorded digest.
- Declaring a restore successful without starting the application against the restored data.

## Reporting

State the symptom, the classification, the evidence and timestamp, the chosen control, the measured effect, the rollback and the steps the user still owns. Distinguish "verified in a disposable environment" from "verified in production" and from "not verified". Never describe an unrun restore or restart as successful.

## Sources

- Docker, *Resource constraints* — OOM behaviour, memory, swap, CPU and flag semantics. <https://docs.docker.com/engine/containers/resource_constraints/> — accessed 2026-12-08.
- Docker, *docker system events* — `oom`, `die`, `kill`, `stop`, `health_status` and retention. <https://docs.docker.com/reference/cli/docker/system/events/> — accessed 2026-12-08.
- Docker, *Configure logging drivers* — rotation, blocking versus non-blocking delivery, driver limits. <https://docs.docker.com/engine/logging/configure/> — accessed 2026-12-08.
- Docker, *Start containers automatically* — restart policies and daemon-restart behaviour. <https://docs.docker.com/engine/containers/start-containers-automatically/> — accessed 2026-12-08.
- Docker, *Volumes* — persistence, backup, restore and prune. <https://docs.docker.com/engine/storage/volumes/> — accessed 2026-12-08.
- Docker, *docker system prune* — what each prune scope removes. <https://docs.docker.com/reference/cli/docker/system/prune/> — accessed 2026-12-08.
- Linux kernel, *Control Group v2* — memory, CPU and pids interface files and event counters. <https://docs.kernel.org/admin-guide/cgroup-v2.html> — accessed 2026-12-08.

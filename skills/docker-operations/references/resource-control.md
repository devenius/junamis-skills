# Resource control and capacity baselines

## When to load this reference

Load when you are setting or reviewing memory, swap, CPU, pids or ulimit values, diagnosing an OOM kill or throttling, or deciding whether a container has enough headroom. The rule is simple: measure first, choose the smallest control, and state what happens when the limit is reached.

## What the controls mean

| Control | Docker flag | cgroup v2 signal | Semantics |
|---|---|---|---|
| Hard memory | `--memory` | `memory.max` | The cgroup is reclaimed and then OOM-killed if it cannot stay under the limit. Minimum accepted value is 6 MB. |
| Soft memory | `--memory-reservation` | Soft-limit interface; verify the Engine's cgroup mapping | Best-effort protection under contention; not a guarantee. |
| Memory plus swap | `--memory-swap` | `memory.max` plus `memory.swap.max` | Total memory plus swap, not swap alone. See the cases below. |
| Swappiness | `--memory-swappiness` | `memory.swap.*` / host policy | 0 disables anonymous page swapping; 100 makes all anonymous pages swappable; unset inherits the host. |
| CPU quota | `--cpus`, `--cpu-quota`, `--cpu-period` | `cpu.max` (`<quota> <period>`) | Absolute bandwidth ceiling. Default period is 100000 microseconds. |
| CPU weight | `--cpu-shares` | `cpu.weight` | Relative share under contention only; default shares value is 1024. |
| CPU pinning | `--cpuset-cpus` | `cpuset.cpus` | Restricts execution to specific CPUs; a placement control, not a rate limit. |
| Task limit | `--pids-limit` | `pids.max` | Limits tasks; `-1` means unlimited. |
| Process limits | `--ulimit` | rlimits in the process | Per-process soft/hard limits such as `nofile`; not a cgroup rate. |
| Block I/O | `--blkio-weight`, `--device-*-bps/iops` | `io.max`, `io.weight` | Bandwidth or relative I/O priority per device. |

`--memory-swap` cases:

| Setting | Result |
|---|---|
| `--memory=300m`, `--memory-swap=1g` | 300 MB memory, 700 MB swap, 1 GB total. |
| `--memory=300m`, swap unset | Up to 300 MB swap if the host has it, 600 MB total. |
| `--memory=300m`, `--memory-swap=300m` | No swap. |
| `--memory-swap=0` | Treated as unset. |
| `--memory-swap=-1` | Unlimited swap up to host availability. |

Inside the container, `free` can report host swap rather than the cgroup allowance. Do not use it as the limit check.

## OOM behaviour

- The kernel OOM killer can kill any process, including Docker and system services, when the host is out of memory. Docker lowers the daemon's OOM priority so a container is more likely to be chosen; it does not adjust the container's priority.
- `--oom-kill-disable` is only defensible with a memory limit. Without one it can turn a container problem into a host outage. Do not use it to hide a leak.
- A container can be OOM-killed while the host has free memory if its own cgroup limit is reached. That is the intended containment, not a host bug.
- For a cgroup, `memory.events` counts `high`, `max`, `oom`, `oom_kill` and `oom_group_kill`; `memory.current` is current usage; `memory.peak` is the recorded maximum. Read the actual container cgroup path, which varies by cgroup version, driver and init system.
- `docker events --filter event=oom` records the OOM event. Pair it with the container's exit code and the application's last log lines.
- Exit code 137 commonly means the process was killed by SIGKILL (128 + 9), which is consistent with an OOM kill but not proof of one. Require the event or cgroup counter.

## CPU behaviour

- A quota limits total CPU time per period. A container with a low quota is throttled even when the host is idle; latency rises while host-wide CPU looks unused.
- `cpu.stat` reports `nr_periods`, `nr_throttled` and `throttled_usec` for the cgroup's own bandwidth limit. Rising `nr_throttled` with latency is evidence for a quota problem.
- Shares are weights. They matter when the host is contended and do nothing when it is not. Do not use shares to guarantee a latency target.
- A cpuset pins CPUs and can improve cache locality or isolate a workload, but it also reduces the capacity available during a burst. It is a placement decision, not a fix for a leak.
- Real-time scheduling needs host kernel configuration and is outside normal application operation. Do not add `CAP_SYS_NICE` or real-time limits to solve latency without a measured real-time requirement.

## Pids, file descriptors and ulimits

- `pids.max` limits kernel tasks, and threads count towards it; the application's own thread accounting may use a different number. A thread or process leak can hit the limit before memory is exhausted. `pids.events` counts hits; `pids.current` shows usage.
- A pids limit is a safety boundary, not a capacity plan. Find the leaking process before choosing the number.
- `--ulimit nofile=<soft>:<hard>` sets the process file-descriptor limit. The symptom of exhaustion is usually `Too many open files` or refused connections, not an OOM kill.
- Check the application's own connection pool and descriptor lifetime before raising `nofile`. A higher limit extends the time to failure but does not fix a leak.
- The OCI runtime applies rlimits per process; verify the effective values inside the container rather than assuming the flag took effect.

## Building a baseline

1. Define the window: at least one full traffic cycle, including the known peak and any batch window.
2. Collect `docker stats --no-stream` at intervals, plus the application's own memory and latency metrics. One sample is not a baseline.
3. Record typical and peak memory, CPU seconds per request or per job, task count and open descriptors.
4. Separate steady-state from burst. Cache, JIT, connection pools and batch jobs change the shape.
5. Compare usage with the host's available capacity and with the other containers on the host.
6. Choose the limit from peak plus explicit headroom, and write down the headroom reason.
7. Re-measure after the change, including the failure path at the limit.

| Question | Evidence | If unknown |
|---|---|---|
| What is normal memory? | Time series of `memory.current` and application heap | Do not set a hard limit yet |
| What is the peak, and when? | Full-cycle samples plus incident timestamps | Treat the limit as provisional |
| Is the container throttled? | `cpu.stat` throttling counters and latency | Do not blame CPU quota |
| Is it a leak or a burst? | Post-GC or post-restart baseline versus monotonic growth | Fix the leak first |
| Is the host also under pressure? | Host memory, swap, load, disk and inode use | Route to `linux-system` |
| What happens at the limit? | A controlled test in a disposable environment | State the behaviour as unverified |

## Capacity and headroom

- Headroom covers bursts, failover and the difference between the application's accounting and the kernel's. It is not a fixed percentage to copy between services.
- If one host must absorb another host's load during maintenance, size for the combined peak, not the normal average.
- Over-provisioning hides a leak and wastes capacity; under-provisioning converts a burst into an outage. Record the trade-off and the owner.
- A limit change is a runtime change. Keep the previous value and the previous digest, and verify the application after recreate.

## Sources

- Docker, *Resource constraints* — memory, swap, CPU, OOM risks and flag semantics. <https://docs.docker.com/engine/containers/resource_constraints/> — accessed 2026-12-08.
- Docker, *docker container run* — `--memory`, `--memory-swap`, `--cpus`, `--cpu-shares`, `--cpuset-cpus`, `--pids-limit`, `--ulimit`, `--oom-kill-disable`. <https://docs.docker.com/reference/cli/docker/container/run/> — accessed 2026-12-08.
- Docker, *docker system events* — the `oom` event and event retention. <https://docs.docker.com/reference/cli/docker/system/events/> — accessed 2026-12-08.
- Linux kernel, *Control Group v2* — `memory.current`, `memory.max`, `memory.peak`, `memory.events`, `cpu.max`, `cpu.stat`, `cpu.weight`, `pids.max`, `pids.current`, `pids.events`. <https://docs.kernel.org/admin-guide/cgroup-v2.html> — accessed 2026-12-08.
- Open Container Initiative, *Runtime specification — configuration* — process rlimits and `oomScoreAdj`. <https://github.com/opencontainers/runtime-spec/blob/main/config.md> — accessed 2026-12-08.

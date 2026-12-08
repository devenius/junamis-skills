# Permissions and processes

## When to load this reference

Load this when a service cannot read or write a path, runs as the wrong account, has too much privilege, is stuck or unresponsive, is killed under load, or when you must design a least-privilege service account and resource limits. It covers the local host; SSH and sudo policy belong to `linux-security`.

## 1. Account and ownership model

| Concept | What to establish | Common mistake |
|---|---|---|
| Login account | Named human, individual, audited | Shared root or shared team account |
| Service account | Non-login, dedicated to one service, documented owner | Running the service as root "because it works" |
| System UID/GID | Stable numeric identity; distribution range | Copying numeric IDs across hosts and assuming the same name |
| Primary group | Default group for new files | Using a broad shared group for unrelated services |
| Supplementary groups | Extra access granted deliberately | Adding a service to `adm`, `docker` or `sudo` for convenience |
| Home and shell | Explicit, minimal, non-login for services | Service depending on an interactive home directory |
| Dynamic user | `DynamicUser=` allocates at start, releases at stop | Leaving state files owned by a recycled UID/GID |

UID/GID drift is real: a numeric ID that means `app` on one host may mean another account on the next. Use names in configuration and verify the resolved numeric identity on the target host. When copying data between hosts, preserve or remap ownership deliberately.

## 2. POSIX permission model

`stat -c '%A %a %U:%G %n' <path>` and `namei -l <path>` are the first checks. Read the whole path: a correct leaf mode is useless if a parent directory lacks execute (`x`) permission.

| Bit | On a file | On a directory |
|---|---|---|
| `r` | Read content | List names |
| `w` | Modify content | Create, delete, rename entries |
| `x` | Execute | Traverse and access entries |
| `s` (setuid) | Run with file owner's UID | Ignored on most systems |
| `s` (setgid) | Run with file group's GID | New entries inherit the directory's group |
| `t` (sticky) | — | Only owner (or privileged) may delete entries |

`umask` determines the mode of newly created files and directories; it is process/session state and may differ between an interactive shell, a service manager and a container. Do not assume the shell's umask applies to a unit.

Setuid and setgid binaries are a privilege boundary. Prefer a service account, a narrow group, a capability or a unit sandbox over a new setuid binary. Setuid is ignored on scripts and on filesystems mounted `nosuid`; capabilities are ignored with `no_file_caps` or on some mounts.

## 3. ACLs, attributes and capabilities

- **ACLs** add per-user or per-group entries without changing the base mode. `getfacl` shows entries and the `mask::` line; the mask caps the effective permissions of named entries and the group class. A granted ACL entry can still be ineffective because of the mask.
- **Default ACLs** on a directory (`setfacl -d -m g:app:rx <dir>`) apply to newly created entries; they do not retroactively change existing files.
- **The capital `X`** in `setfacl -m u:deploy:rX <path>` grants execute only to directories or files that already have execute for someone; it avoids making data files executable.
- **File attributes** (`lsattr`, `chattr`) include immutable and append-only. They can block writes and deletes even for root; check them before a long permission hunt.
- **Capabilities** split root privilege into units. Unit-level `CapabilityBoundingSet=`/`AmbientCapabilities=` is preferable to `setcap` on a binary, because file capabilities are an extended attribute that is lost when the package replaces the file.
- **`NoNewPrivileges=yes`** prevents privilege gain through setuid/setgid or file capabilities; test that the service does not rely on them.

Least-privilege pattern for a shared data directory:

```text
owner: appsvc:appdata
mode:  2770  (setgid so new files keep the group; no world access)
ACL:   only for a documented exception, with a review date
```

`chmod -R 777` and broad `chown -R` are not fixes: they remove the boundary that limits a compromise and often change unrelated files.

## 4. Process inspection

| Question | Read-only evidence |
|---|---|
| What is running, as whom? | `ps -eo pid,ppid,user,group,stat,etime,rss,cmd --sort=-rss` |
| Process tree and parentage | `ps -ef --forest`, `pstree -p` |
| Threads | `ps -eLf`, `/proc/<pid>/status` `Threads:` |
| State | `R` running, `S` sleeping, `D` uninterruptible (often I/O), `T` stopped, `Z` zombie |
| Limits | `/proc/<pid>/limits`, `prlimit --pid <pid>` |
| Open files and cwd | `ls -l /proc/<pid>/fd`, `lsof -p <pid>`, `readlink /proc/<pid>/cwd` |
| Capabilities and sandbox | `/proc/<pid>/status` `CapEff`, `NoNewPrivs`, `Seccomp`; `getpcaps <pid>` |
| Environment | `/proc/<pid>/environ` — may contain secrets; do not print or copy it |
| Cgroup | `/proc/<pid>/cgroup`, `systemctl status <unit>` |
| Start time and exit | `ps -o lstart=`, unit `ExecMainStartTimestamp`, journal |

A `D` state usually means blocked I/O, not a CPU problem; killing it may not work until the I/O completes. A high RSS may be shared or reclaimable; check `RssAnon`, `RssFile` and the cgroup's `memory.current`/`memory.stat` before calling it a leak.

## 5. Signals and lifecycle

| Signal | Typical use | Notes |
|---|---|---|
| `SIGTERM` | Graceful shutdown | Catchable; the default stop signal for most services |
| `SIGKILL` | Forced termination | Cannot be caught, blocked or ignored; no cleanup |
| `SIGINT` | Interactive interrupt | Catchable |
| `SIGHUP` | Reload or hangup | Meaning is application-defined |
| `SIGQUIT` | Quit with core (often) | Application-defined |
| `SIGSTOP`/`SIGCONT` | Pause/resume | Cannot be caught; useful for inspection, not a fix |
| `SIGABRT` | Abort | Often used by watchdogs; may produce a core |

Send the weakest signal that achieves the goal, then wait. `systemctl kill -s TERM <unit>` targets the unit's cgroup; `kill <pid>` targets one process. Killing a parent does not guarantee children exit, and killing a child may be undone by a supervisor that restarts it.

PID 1 reaps orphaned children. A container or minimal host without an init that reaps accumulates zombies; the fix is an init/reaper or a process that waits for its children, not `kill -9` on a zombie (which has no effect).

## 6. Cgroup v2 resource control

Confirm the layout first: `stat -fc %T /sys/fs/cgroup` returns `cgroup2fs` for unified v2. A unit's cgroup is typically under `/sys/fs/cgroup/system.slice/<unit>/` or `/sys/fs/cgroup/user.slice/...`.

| File / property | Meaning | Unit directive |
|---|---|---|
| `memory.current` | Current charged memory (including cache) | — |
| `memory.max` | Hard limit; OOM kill inside the cgroup at the limit | `MemoryMax=` |
| `memory.high` | Throttle threshold; reclaim pressure before OOM | `MemoryHigh=` |
| `memory.events` | `high`, `max`, `oom`, `oom_kill` counters | — |
| `pids.current` / `pids.max` | Task/thread count and limit | `TasksMax=` |
| `cpu.stat` | Usage and throttling counters | `CPUQuota=`/`CPUWeight=` |
| `cpu.pressure`, `memory.pressure`, `io.pressure` | PSI stall time | — |
| `/proc/<pid>/oom_score_adj` | OOM preference (−1000…1000) | `OOMScoreAdjust=` |

Diagnostic order for a suspected cgroup kill:

1. Confirm `Result=oom-kill` or `memory.events` `oom_kill` increment.
2. Read `memory.max`, `memory.high`, `memory.current` and the unit's `EffectiveMemoryMax`.
3. Compare with host memory and PSI; decide whether the unit leaked, the limit is too low, or the host is saturated.
4. Choose throttle (`MemoryHigh`) before hard kill (`MemoryMax`), and state the behaviour at the limit.
5. Re-measure over a representative window; do not tune from one sample.

`MemoryMax` is a last line of defence, not a capacity plan. A limit below the application's normal peak converts a slow host into a crash loop.

## 7. File-descriptor and task limits

- `LimitNOFILE=` on the unit controls the service's file-descriptor limit; a login shell's `ulimit -n` is unrelated.
- `TasksMax=` counts tasks (threads), not only processes; a thread-per-connection server can hit it before process counts look high.
- `DefaultLimitNOFILE=`/`DefaultTasksMax=` in the manager configuration provide defaults; inspect the effective unit values with `systemctl show`.
- "Too many open files" can be a leak, a low limit or a queue design problem. Check the limit and the open-file count before raising it.

## 8. Verification as the service account

Do not verify access as root: root bypasses most checks.

```text
namei -l /srv/app/data/current
stat -c '%A %a %U:%G %n' /srv/app/data /srv/app/data/current
getfacl -p /srv/app/data/current
sudo -u appsvc test -r /srv/app/data/current && echo readable
sudo -u appsvc test -w /srv/app/data/current && echo writable
sudo -u appsvc sh -c 'umask; touch /srv/app/data/.write-test && rm /srv/app/data/.write-test'
```

Replace `sudo -u` with the platform's supported run-as mechanism. A test that modifies a shared path must clean up and must not run in production without approval.

## Sources

Opened 2026-12-08. Linux man-pages 6.19; systemd manual pages served version 262; kernel documentation build 7.4.0-rc6.

- `capabilities(7)`: https://man7.org/linux/man-pages/man7/capabilities.7.html
- `proc_pid_status(5)`: https://man7.org/linux/man-pages/man5/proc_pid_status.5.html
- Linux kernel documentation, *Control Group v2*: https://docs.kernel.org/admin-guide/cgroup-v2.html
- systemd 262, `systemd.exec(5)` (user/group, capabilities, `DynamicUser`, `NoNewPrivileges`): https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html
- systemd 262, `systemd.resource-control(5)` (`MemoryHigh`, `MemoryMax`, `TasksMax`, `CPUQuota`): https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html
- systemd 262, `systemd-analyze(1)` (`capability`, `security`): https://www.freedesktop.org/software/systemd/man/latest/systemd-analyze.html

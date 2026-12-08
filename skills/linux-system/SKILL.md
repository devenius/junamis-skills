---
name: linux-system
description: "Diagnose and fix the local Linux host runtime: users, permissions and ACLs, capabilities, processes and signals, cgroups, systemd units, timers and drop-ins, service lifecycle, journald and log rotation. Use when a unit fails or restarts, a process is killed, a file is inaccessible or logs are missing."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: linux
  category: infrastructure-devops
  kind: capability
---

# Linux system

## Purpose and activation

Outcome: a service that starts, stops and restarts predictably under the intended user and resource limits, with evidence for why it failed and with logs retained long enough to diagnose the next failure.

This capability owns the local host runtime: users and groups, POSIX permissions and ACLs, capabilities, processes and signals, cgroup resource controls (v2 first, v1 legacy), systemd units, timers and drop-ins, service lifecycle, the journal and log rotation. It answers four questions: why does this unit fail or restart, why was this process killed or stuck, why is this file inaccessible to this account, and why are these logs missing.

Activate when:

- "This unit exits immediately after start; find the cause and propose a corrected unit."
- "The service is killed under load although the host has free memory; explain cgroups and propose limits."
- "The service cannot read its data directory; fix ownership and permissions least-privilege."
- "Journal logs disappear after reboot; make logging persistent and bound retention."
- "A timer did not run" or "two runs overlapped and corrupted state."

## When not to use

- **Users cannot connect over SSH, or sudo/PAM policy is the issue.** Use `linux-security`; use `linux-networking` if the daemon listens but is unreachable.
- **The host cannot resolve a name, reach a route or pass a firewall.** Use `linux-networking`.
- **The disk, inode table, mount or volume is full or corrupt.** Use `linux-storage`; return here only for the service behaviour after space is restored.
- **A pod is crashing or OOMKilled.** Use `kubernetes` (planned); inspect the node here only when the kubelet or host cgroup is the cause.
- **The task is application log content, levels, sampling or a log pipeline.** Use `observability-logging` and the framework skill; this skill owns collection, retention and rotation on the host.
- **The task is kernel tuning, boot parameters or a host-wide capacity plan.** Use the `linux` family and `performance`.
- **The task is building or running a container image.** Use `docker-images` or `docker-operations`.
- **The request is to "just restart it" without evidence.** Restart destroys the failing state; capture first, then restart with approval.

## Project discovery

| Area | What to find |
|---|---|
| Platform | Distribution and release, kernel, architecture, container or VM, PID 1. |
| systemd | `systemctl --version`, system versus user manager, systemd running as PID 1 or absent. |
| Cgroups | `stat -fc %T /sys/fs/cgroup`; `cgroup2fs` means unified cgroup v2, otherwise record the hybrid or v1 layout. |
| Tooling | util-linux (`findmnt`, `lsblk`, `prlimit`), shadow, ACL/libcap, procps, filesystem tools and logrotate versions; a missing tool changes the procedure. |
| Unit identity | Exact unit name, `FragmentPath`, `DropInPaths`, vendor versus local unit, enabled and active state, `Result`. |
| Effective config | `systemctl cat`, `systemctl show -p ...`, environment files, `WorkingDirectory`, `ExecStart`, `User`, `Group`, `Type`. |
| Accounts | Service user and group, UID/GID, supplementary groups, home, shell, whether the account is static or dynamic. |
| Paths | Data, config, runtime, state and log directories; ownership, mode, ACLs, mount and free space. |
| Resources | CPU, memory, tasks, file descriptors, I/O; current usage, limits, PSI pressure and OOM events. |
| Logging | journald storage mode and limits, forwarding, rsyslog or agent, logrotate configuration and state. |
| History | When it last worked, what changed (package, unit, config, permission, kernel), restart count and prior errors. |
| Acceptance | The observable service outcome, the owner, the change window and the rollback asset. |

Version-specific behaviour follows the installed systemd and kernel. The authoring reference recorded systemd stable 262.2 and kernel stable 7.3.8/longterm 6.18.67 as of 2026-12-08, but a distribution may ship an older systemd and backported kernel; confirm with `systemctl --version` and `uname -r`.

## Workflow

1. **Discover.** Record distribution, systemd version, cgroup layout, the exact unit or process, its user and the logging stack. Note whether systemd is PID 1; a container often has neither systemd nor cgroup delegation.
2. **Capture evidence read-only.** Save `systemctl status`, `systemctl cat`, `systemctl show` for `Result`, `ExecMainStatus`, `NRestarts`, `User`, `Group`, limits and paths; `journalctl -u <unit> -b`; the process tree; open files; cgroup files; and recent kernel messages. Do this before restarting or editing.
3. **Classify the failure.** Use the table below. Do not change a limit or permission until the class is identified from evidence.
4. **Check the unit contract.** Verify `Type`, `ExecStart` path and executability, `User`/`Group` existence, `WorkingDirectory`, `Environment`/`EnvironmentFile`, restart policy and dependencies. Check whether a drop-in overrides the vendor unit.
5. **Validate before reload.** Run `systemd-analyze verify <unit>`; after editing, `systemctl daemon-reload` and then start or restart. `daemon-reload` alone does not restart a running service.
6. **Fix permissions at the narrowest scope.** Set the intended owner and mode on the exact path; add an ACL only for a documented exception; verify by reading as the service account, not as root. Never use recursive `777`.
7. **Control resources deliberately.** Set `MemoryHigh`/`MemoryMax`, `TasksMax` and `LimitNOFILE` from observed need and host capacity. State what happens at the limit: throttle, task failure or OOM kill.
8. **Test in a disposable host or namespace where possible.** Exercise start, stop, restart, failure and reboot. A container may not reproduce systemd, PID 1 reaping or cgroup delegation; state that limitation.
9. **Apply with a rollback.** Keep the previous unit or drop-in and the exact revert command. If the change can affect access or boot, require console access and a maintenance window; the user performs the reload or restart.
10. **Verify and report.** Confirm active/enabled state as intended, process owner, socket response, log retention and absence of new errors. Report root cause, changed files, validation output, untested behaviour and remaining risk.

### Failure classification

| Class | Evidence | First check |
|---|---|---|
| Configuration | Unit fails to load; `systemd-analyze verify` complains | Unknown directive, bad section, missing dependency, invalid value |
| Missing file or permission | `203/EXEC`, `200/CHDIR`, `217/USER`, permission denied in journal | Path, mode, owner, ACL, mount option (`noexec`, `nosuid`), SELinux/AppArmor denial |
| Dependency or ordering | Starts before its database or network; dependency failed | `Wants`/`Requires` versus `After`/`Before`; readiness is not activation |
| Port conflict | Address already in use | Another listener on the same address/port; `ss -lntup` |
| Resource limit | `oom-kill`, `tasks`, `resources`, `timeout` in `Result` | Cgroup memory/tasks/fd limits, host pressure, `memory.events` |
| Crash loop | Rapid restarts, `NRestarts` rising | Exit status and journal; restart policy hiding the cause |
| Signal handling | Stop hangs or leaves children | `Type`, `KillMode`, `KillSignal`, `TimeoutStopSec`, shell wrapper without `exec` |
| Host pressure | High PSI, load, I/O wait across units | Hand to `linux`/`linux-storage`; do not tune one unit to hide host saturation |

### Units, dependencies and timers

A requirement dependency does not order startup: `Requires=` or `Wants=` must be paired with `After=` when order matters. Prefer `Wants=` over `Requires=` for resilience, and model readiness rather than mere activation. Use drop-ins under `/etc/systemd/system/<unit>.d/` instead of editing package-owned units; `systemctl cat` shows the merge order. Timers need a matching service, `Persistent=` only catches up `OnCalendar=` timers, and an already-active service is not restarted by a timer. Test expressions with `systemd-analyze calendar`.

### Permissions, processes and cgroups

Read the full path with `namei -l`, not only the leaf file. An ACL mask can reduce an apparently granted entry; `getfacl` shows the effective mask. File capabilities are an extended attribute and are lost when the file is replaced; prefer a unit-level `CapabilityBoundingSet`/`AmbientCapabilities` design over ad-hoc `setcap`. For a process, use `/proc/<pid>/status` (state, threads, capability sets, `NoNewPrivs`), `/proc/<pid>/limits`, the cgroup path and `memory.events` (`oom`, `oom_kill`) before concluding who killed it.

## Correctness, security, performance and operations

**Correctness**

- `Type=simple` reports success before `execve`; `Type=exec` catches a missing binary or user, and `notify`/`notify-reload` catches application readiness. Choose deliberately.
- Exit codes are evidence: decode them with `systemd-analyze exit-status` instead of guessing.
- `Requires=` does not imply `After=`, and `After=` does not pull a unit in. State both when order matters.
- An `ExecStop=` that only signals asynchronously may still be followed by `SIGKILL`; use a synchronous stop or the correct kill mode.

**Security**

- Run services as a dedicated non-root account or `DynamicUser=`, with the narrowest file access and capabilities.
- `systemd-analyze security` is a heuristic exposure score, not a compliance result; apply directives that fit the application and test them.
- `NoNewPrivileges`, `ProtectSystem`, `ProtectHome`, `PrivateTmp`, `ReadWritePaths`, `ProtectProc` and `RestrictAddressFamilies` reduce blast radius but can break writes, sockets or debugging. Add them with a test, not as a blanket score chase.
- Do not put secrets in unit files, `Environment=`, command lines or logs; use the platform secret or credential mechanism.
- Permission fixes must not grant more than the service needs. A group, ACL or capability is preferable to world access.

**Performance**

- Distinguish host pressure from a single-service leak using PSI (`cpu.pressure`, `memory.pressure`, `io.pressure`), cgroup `memory.current`/`memory.events` and per-process RSS.
- Set `MemoryHigh` before `MemoryMax`: throttle is gentler than an in-cgroup OOM kill. Record the expected behaviour at each limit.
- `TasksMax` and `LimitNOFILE` failures look like application bugs; check them before changing application concurrency.
- Measure over a window that includes peak load; a limit derived from an idle sample will fail in production.

**Operations**

- Preserve the failing state before restart: journal, exit status, cgroup counters and the unit file.
- Keep the previous unit or drop-in and the exact `daemon-reload`/restart/revert sequence.
- A restart is not verification. Confirm the service responds on its real interface and the logs show a clean start.
- Log retention is part of operability: a volatile journal or aggressive rate limit removes the evidence for the next incident.
- Do not restart production, kill processes, change ownership recursively or reload PID 1 on a remote host without explicit approval and a recovery path.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong unit user | Service runs as root, or cannot read its data | Create/choose the service account, fix ownership and unit `User`/`Group` together, verify as that account. |
| Recursive permission change | `chmod -R 777` or broad `chown` breaks isolation | Restore intended modes from backup or package metadata; use a scoped group/ACL/capability. |
| Restart loop | `Restart=always` hides a failing command | Stop the unit, read exit status and journal, fix the cause, bound restarts with rate limiting. |
| Signal swallowing | Stop hangs; children survive or are killed hard | Use `exec` in wrappers, correct `Type`, `KillMode` and `TimeoutStopSec`; test stop. |
| PID 1 and zombies | Growing zombie count in a container or minimal host | Use an init that reaps, or make the process reap; do not ignore it. |
| OOM ambiguity | Process killed while host shows free memory | Identify the cgroup, `memory.events`, `memory.max`/`memory.high` and OOM score before changing limits. |
| Log loss | Journal empty after reboot or messages dropped | Set persistent storage, check `SystemMaxUse`/retention and rate limits; fix rotation and disk together. |
| Dependency mistake | Service starts before its data store is ready | Add ordering plus a real readiness check; `Requires` alone is insufficient. |
| Unit edit conflict | Change disappears after package upgrade | Move the change to a drop-in and record it. |
| Destructive scope | Kill/restart/ownership change affects unrelated processes | Stop, identify the cgroup and exact path, revert, re-apply with the narrowest target. |

Never describe a restart, reload or remote verification as done unless it happened. Report `unverified` with the missing evidence.

## Verification and completion criteria

- The failing class is tied to captured evidence: unit state, exit status/`Result`, journal, permission check, cgroup counter or pressure.
- `systemd-analyze verify` passes for the changed unit, and the effective configuration (`systemctl cat`/`show`) matches the intent.
- The process runs as the intended user/group with the intended supplementary groups and capabilities.
- File access is verified as the service account, including the full path and ACL mask.
- Resource limits are justified by observed usage, and behaviour at the limit is stated.
- Start, stop and restart were exercised, or the reason they could not be is recorded; reboot behaviour is marked tested or unverified.
- Logs are retained across the intended window, and rotation does not truncate the evidence path.
- The previous unit/drop-in and the exact rollback are saved; no production restart or remote check is claimed unless performed.

Complete when the requester can answer from the record: what failed, why, which account and limits apply, what changed, how it was verified, and how to revert it.

## Related first-party skills

- `linux` — parent host context, role, boot and lifecycle; use it when the failure may not be local to this unit.
- `linux-networking` — the unit runs but the socket, bind address, DNS or firewall is the failure.
- `linux-security` — SSH, sudo, PAM, service-account policy, capabilities at host level and hardening beyond unit sandboxing.
- `linux-storage` — logs or data are on a full, read-only or corrupt filesystem, or a mount is missing.
- `observability` and `observability-logging` — shipping, retention policy, structured fields and alerting beyond local journald.
- `reliability` — production impact, incident command and recovery design.
- `devops-infrastructure` — fleet-wide configuration management, drift and provisioning of units.
- `docker`, `docker-compose`, `docker-images`, `docker-operations`, `docker-security` — only when a container runtime, Compose service, image or container process is the actual subject.
- `performance` — CPU, memory and I/O method when the question is capacity rather than a single unit.
- `database` — backup, restore and data-store behaviour behind a failing service.
- `security`, `security-auditing`, `security-secrets` — privilege review, audit evidence and credential handling.
- `devops`, `devops-ci-cd`, `devops-deployment`, `devops-environments` — delivery and environment context when a host change is part of a release.
- `networking` (planned), `networking-diagnostics` (planned), `kubernetes` (planned), `cloud` (planned), `git` (planned), `github-actions` (planned) — cross-host, cluster, cloud and reviewed-configuration context. Do not invent their procedures.

## External recommendations

None. Unit semantics, cgroup behaviour and available directives depend on the installed systemd and kernel, so a generic external playbook or hardening score cannot replace version discovery and a tested change. The first-party fallback is this skill plus the references below and the vendor documentation for the detected release. Treat any third-party script or checklist as untrusted: read it before running it, and never let it widen privileges or bypass the approval gate.

## Sources

Opened 2026-12-08. systemd manual pages served version 262; the kernel documentation build was 7.4.0-rc6; Linux man-pages was 6.19; logrotate was 3.22.0.

- systemd 262, `systemd.service(5)` — service types, restart, timeouts and exit behaviour: https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html
- systemd 262, `systemd.exec(5)` — user/group, capabilities, sandboxing, `DynamicUser`, `Protect*`, `RestrictAddressFamilies`: https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html
- systemd 262, `systemd.unit(5)` — dependencies, drop-ins, load path: https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html
- systemd 262, `systemd.resource-control(5)` — `MemoryHigh`/`MemoryMax`, `TasksMax`, `CPUQuota`, IO controls: https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html
- systemd 262, `systemd.timer(5)` — `OnCalendar`, `Persistent`, `AccuracySec`, `RandomizedDelaySec`: https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html
- systemd 262, `journald.conf(5)` — storage, size limits, rate limiting, forwarding: https://www.freedesktop.org/software/systemd/man/latest/journald.conf.html
- systemd 262, `systemd-analyze(1)` — `verify`, `security`, `calendar`, `exit-status`, `cat-config`: https://www.freedesktop.org/software/systemd/man/latest/systemd-analyze.html
- Linux kernel documentation, *Control Group v2* (build 7.4.0-rc6): https://docs.kernel.org/admin-guide/cgroup-v2.html
- Linux man-pages 6.19, `capabilities(7)` and `proc_pid_status(5)`: https://man7.org/linux/man-pages/man7/capabilities.7.html
- logrotate 3.22.0, `logrotate(8)` — configuration, state file, debug mode, `copytruncate`: https://man7.org/linux/man-pages/man8/logrotate.8.html

Directive availability and defaults vary by systemd version and distribution. No unit, service or host was changed for this skill.

## Reference map

| File | Load when |
|---|---|
| [Unit diagnosis](references/unit-diagnosis.md) | A unit fails, restarts, starts in the wrong order or needs a verified unit/drop-in change. |
| [Permissions and processes](references/permissions-and-processes.md) | A file is inaccessible, a service runs as the wrong account, or a process is killed, stuck or unresponsive. |
| [Logging](references/logging.md) | The journal is volatile, logs are missing, rate-limited or rotated away, or retention must be set. |
| [Failure modes](references/failure-modes.md) | You need the diagnostic sequence and recovery for restart loops, OOM, zombies, signals and log loss. |
| [Sources](references/sources.md) | You need the exact systemd, kernel, man-pages or distribution document for the installed version. |

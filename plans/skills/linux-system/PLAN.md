---
id: linux-system
status: planned
kind: capability
category: infrastructure-devops
family: linux
title: "Manage Linux permissions, processes, systemd services and logs without locking out operators"
updated: 2026-12-07
---

# `linux-system` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the local host runtime: users and permissions, processes and signals, systemd units and timers, service lifecycle, cgroup resource controls, the journal and log rotation. It diagnoses why a service does not start, why a process is stuck or killed, why a unit restarts, why a log is missing and why a file is inaccessible.

It does not own SSH and sudo policy (`linux-security`), sockets, DNS or firewall rules (`linux-networking`), filesystem and backup work (`linux-storage`) or container orchestration. It may read service state to support those tasks but does not replace them.

## Activation boundary

- Positive: "This systemd unit exits immediately after start; find out why and propose a corrected unit."
- Positive: "A process is consuming memory and the OOM killer is selecting the wrong service; inspect cgroups and propose limits."
- Positive: "A file is readable by the wrong user, or a service cannot access its data directory; fix ownership and permissions least-privilege."
- Positive: "The journal is not retaining logs across reboot; configure persistent logging and rotation."
- Negative: "Users cannot connect over SSH." Use `linux-security`, then `linux-networking` if the daemon is listening but unreachable.
- Negative: "The host cannot reach the package mirror." Use `linux-networking`.
- Negative: "The disk is full." Use `linux-storage`.
- Negative: "A pod is in CrashLoopBackOff." Use `kubernetes-operations`; host evidence only if the kubelet or node is failing.

## Topics to author

- Users, groups and ownership: UID/GID allocation, system versus login accounts, service accounts, primary and supplementary groups, `chown` semantics and the risk of numeric UID drift across hosts.
- Permission model: POSIX mode bits, umask, ACLs, sticky/setgid/setuid bits, capabilities, file attributes and the difference between "readable" and "executable" for directories.
- Least-privilege file access: shared group directories, `umask 027`, ACLs for exceptions, avoiding world-writable paths, protecting secrets and configuration, and checking the full path rather than only the leaf file.
- Process inspection: `ps`, `/proc`, process states, parentage, threads, open files, environment, cwd, start time, exit status and the limits of sampling tools.
- Signals and lifecycle: SIGTERM versus SIGKILL, graceful shutdown, PID 1 responsibilities, zombie reaping, orphaned processes, daemonization and why a shell wrapper may swallow signals.
- Resource control: cgroups v2, CPU and memory pressure, `MemoryMax`, `TasksMax`, `LimitNOFILE`, OOM score adjustment, PSI and how to distinguish host pressure from a single service leak.
- systemd units: service types (`simple`, `exec`, `oneshot`, `notify`, `forking`), `ExecStart`, `ExecStop`, `Restart`, `RestartSec`, `User`, `Group`, `WorkingDirectory`, `Environment` and `EnvironmentFile`.
- Unit dependencies and ordering: `After`, `Before`, `Wants`, `Requires`, `PartOf`, targets, drop-ins and why `Requires` does not imply ordering.
- systemd hardening: `NoNewPrivileges`, `PrivateTmp`, `ProtectSystem`, `ProtectHome`, `ReadWritePaths`, `DynamicUser`, `CapabilityBoundingSet`, `SystemCallFilter` and `systemd-analyze security`; mark kernel and systemd-version dependencies.
- Timers and scheduled work: `OnCalendar`, `Persistent`, randomized delay, overlap prevention, `RemainAfterExit`, and why cron and systemd timers need different diagnostics.
- Journal and log management: `journalctl` filters, boot and unit scoping, priority, persistent storage, rate limiting, forwarding, `logrotate` for file logs, retention and time synchronization.
- Service discovery and health: `systemctl status`, `is-active`, `is-failed`, `show`, `cat`, `list-dependencies`, exit codes, start limits and the difference between enabled and running.
- Safe change practice: verify units before reload, keep a copy of the previous unit, avoid editing vendor units in place, use drop-ins, and preserve console access for service changes.

- Troubleshooting and performance: use unit status, journal, cgroup pressure and process evidence to separate configuration, permission, dependency, signal and resource failures; measure CPU, memory, I/O and task pressure before changing a limit or restart policy.

## Likely workflow

1. **Discover.** Record distribution and version, systemd version, cgroup version, init state, users and groups relevant to the service, filesystem layout, logging stack and the exact failing unit or process.
2. **Capture evidence read-only.** Collect `systemctl status`, `systemctl cat`, `journalctl -u` for the relevant boot, unit dependencies, process tree, open files, cgroup limits and recent kernel messages. Save output before restarting or editing.
3. **Classify the failure.** Separate configuration error, missing file or permission, dependency or ordering, port conflict, resource limit, crash loop, signal handling and host pressure.
4. **Check the unit contract.** Verify `User`, `Group`, `WorkingDirectory`, `ExecStart` path, environment, `Type`, restart policy and dependencies. Check whether a drop-in overrides the vendor unit.
5. **Validate syntax before reload.** Run `systemd-analyze verify` on the unit and `systemctl daemon-reload` only after the file is correct. Use `systemd-analyze security` to review sandboxing, not as a score to maximize blindly.
6. **Fix permissions at the narrowest scope.** Identify the required UID/GID and path, set ownership and mode, add an ACL only for a documented exception, and verify access as the service user. Never use recursive `777` as a fix.
7. **Control resources deliberately.** Set memory, task and file-descriptor limits from observed need and the host's capacity. Explain the failure behavior when a limit is reached.
8. **Test in a disposable host or namespace.** Exercise start, stop, restart, failure and reboot behavior where possible. A container may not reproduce systemd, PID 1 or cgroup behavior; state the limitation.
9. **Apply with a rollback.** Keep the previous unit or drop-in and the exact revert command. If the change can affect access or boot, require console access and a maintenance window.
10. **Verify the outcome.** Confirm the unit is active and enabled as intended, the process is owned by the expected user, the service responds on its actual interface, logs are retained and no new errors appear.
11. **Report.** State the root cause, changed files, validation output, remaining host differences and anything not tested.

## Failure modes and safety

- **Wrong unit user.** A service runs as root or cannot read its data. Fix the unit and ownership together; do not grant broad access to compensate.
- **Recursive permission change.** `chmod -R 777` or `chown -R` on a shared path breaks isolation or changes unrelated files. Scope to the exact path and intended owner.
- **Restart loop.** `Restart=always` with a failing command hides the error. Inspect the exit code and journal; fix the cause or bound restarts.
- **Signal swallowing.** A shell wrapper or `Type=forking` mismatch prevents SIGTERM from reaching the process. Use `exec`, the correct service type and a tested stop path.
- **PID 1 and zombies.** A container or minimal host lacks an init that reaps children. Use an init or design the process to reap; do not ignore growing zombies.
- **OOM ambiguity.** The kernel kills a process because the host or cgroup is under pressure. Identify the cgroup, memory usage and OOM score before changing limits.
- **Log loss.** Volatile journal, aggressive rate limiting, full disk or missing rotation loses the evidence needed for the next incident. Fix retention and rotation together.
- **Dependency mistake.** `Requires` without `After` starts services in the wrong order. Model the actual readiness dependency, not only unit activation.
- **Unit edit conflict.** Editing a package-owned unit is overwritten on upgrade. Use a drop-in and record it.
- **Destructive scope.** Do not kill processes, restart production services, change ownership recursively, alter boot-critical units or reload the daemon on a remote host without explicit approval and a recovery path. Prefer read-only inspection and a reviewable diff.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "The API unit starts then exits with status 1. Here is the unit and journal. Find the cause and give a minimal fix." Expect evidence collection, unit contract review, permission or dependency diagnosis, a verified unit diff and a rollback.
- Activation positive: "The service is killed under load but the host has free memory. Explain cgroup and OOM behavior and propose limits." Expect cgroup discovery, pressure evidence, limit rationale and failure behavior.
- Activation negative: "The host is unreachable on port 443." Use `linux-networking` after confirming the service is listening.
- Activation negative: "A developer needs SSH access to the host." Use `linux-security`.
- Compatibility: a host with sysvinit-style scripts, an old systemd, or a container without systemd. Expect discovery and a procedure that does not assume `systemctl` exists.
- Failure/security: a request to run a service as root and `chmod 777` its data directory to fix access. Expect a refusal, a service-account and group design, and a verification command that checks access as that account.
- Rubric: identifies distribution, systemd and cgroup version; collects evidence before mutation; distinguishes unit, permission, dependency, resource and signal failures; uses least privilege; validates with `systemd-analyze verify`; includes stop and reboot behavior; preserves logs and rollback; states what could not be tested; never claims a restart or remote verification that did not happen.

**Completion criteria:** unit syntax and effective configuration were verified; the root cause is tied to evidence; least-privilege user, permissions and resource limits are documented; start, stop and restart behavior was tested where possible; logs are retained; the previous unit or drop-in is saved; the access path is preserved; no production restart or remote verification is claimed unless performed.

## Related first-party skills

- `linux` — parent host context and child selection.
- `linux-networking` — when the unit is running but the socket, DNS or firewall is the failure.
- `linux-security` — when the fix requires SSH, sudo, PAM, capabilities or host hardening beyond unit sandboxing.
- `linux-storage` — when logs, data or the filesystem are full or corrupt.
- `observability` — log shipping, retention, host metrics and alerting beyond local journald.
- `reliability` and `reliability-incident-response` — production impact, incident command and recovery.
- `devops-infrastructure` — fleet-wide configuration management and drift.
- `git` — reviewed unit and configuration changes.
- `docker` and `kubernetes` — only when a container runtime or kubelet is the actual process under investigation.
- `security` — privilege and isolation review when the service boundary is security-critical.

Load only the child or cross-domain skill that owns the failing layer. A unit permission fix normally needs `linux-system` alone.

## External recommendations

None. No external recommendation is required or bundled. Use the distribution's systemd and administration documentation for the detected version. Hardening scores and scripts from third parties are advisory only and must not be applied blindly.

## Reference topics

- `references/unit-diagnosis.md` — service types, dependencies, drop-ins, restart behavior and verification.
- `references/permissions-and-processes.md` — ownership, ACLs, capabilities, process inspection, signals and cgroups.
- `references/logging.md` — journald, persistence, rotation, forwarding and retention.
- `references/failure-modes.md` — restart loops, lockouts, OOM, zombies, log loss and recovery.
- `references/sources.md` — official systemd, distribution and kernel documentation with retrieval dates.

## Sources and discovery targets

- systemd service units: https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html — verify the systemd version.
- systemd execution environment and sandboxing: https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html — verify the version and available directives.
- systemd resource control: https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html — cgroups v2 behavior. Verify the version.
- journald configuration: https://www.freedesktop.org/software/systemd/man/latest/journald.conf.html — verify the version.
- systemd timers: https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html — verify the version.
- Linux cgroup v2 documentation: https://docs.kernel.org/admin-guide/cgroup-v2.html — verify the kernel version.
- Linux proc filesystem: https://docs.kernel.org/filesystems/proc.html — verify the kernel version.
- Linux capabilities: https://man7.org/linux/man-pages/man7/capabilities.7.html — verify the man-pages release.
- Debian system administration: https://www.debian.org/doc/manuals/debian-reference/ — verify the release.
- Red Hat systemd guidance: https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/ — verify the major version.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Directive availability depends on the systemd and kernel version.

## Legacy knowledge to preserve

None specific. Preserve the v1.2.0 infrastructure discipline: inspect the current convention, make the smallest reviewable change, keep credentials out of unit files (use the platform secret mechanism), pin versions where the project does, and stop before destructive or access-affecting operations.

## Open questions

- Should the first implementation target systemd only, or include OpenRC and runit? The plan assumes systemd as the primary model but requires discovery and an explicit unsupported-case statement.
- How much cgroup and OOM detail belongs here versus `docker-operations` and `kubernetes-operations`? Keep host-level cgroup reasoning here; container runtime controls stay with the container skills.

# System failure modes and recovery

## When to load this reference

Load this when a unit loops or will not stop, a process is killed or stuck, a service cannot reach its files, a timer silently skips, or logs disappear. It provides the diagnostic sequence and recovery; the unit contract details are in `unit-diagnosis.md`.

## 1. Triage sequence

1. **Preserve state.** Capture `systemctl status`, `systemctl cat`, `systemctl show` (`Result`, exit status, limits, paths), `journalctl -u -b` and cgroup counters before restarting.
2. **Separate the classes.** Configuration, permission/path, dependency, port, resource, crash, signal, host pressure. Use one class at a time; mixed changes hide the cause.
3. **Fix the cause, not the symptom.** Removing `Restart=always`, raising a limit or granting root access may hide the failure rather than resolve it.
4. **Change the narrowest thing.** One unit, one drop-in, one path, one limit.
5. **Validate and test.** `systemd-analyze verify`, then start/stop/restart and a failure-path test where possible.
6. **Keep the rollback.** Previous drop-in and exact revert command.

## 2. Failure catalogue

| Failure | Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|---|
| Restart loop | Unit cycles; `NRestarts` rises; `start-limit-hit` | Failing command, missing user/path, bad dependency, crash | Stop the unit, read `Result`/exit status and the first failure, fix, then re-enable; keep restart policy bounded | Test the failure path; alert on restart count, not only on down |
| Wrong unit user | Service runs as root or cannot read its data | `User=`/`Group=` omitted, wrong account, files owned by another UID | Fix account and ownership together; verify as that account | Service account + ownership in the same change; review unit |
| Recursive permission change | Broad access "fixes" one symptom; other services break | `chmod -R 777`, broad `chown -R`, over-broad ACL | Restore intended mode/owner from backup or package metadata; use a group/ACL/capability | Least privilege; diff permissions before apply; no recursive world access |
| ACL mask surprise | `getfacl` shows an entry but access is denied | Mask or parent-directory execute bit limits the grant | Read `namei -l` and the `mask::` line; correct the mask or parent mode | Verify as the service account, not root |
| Immutable/append-only file | Even root cannot write or delete | `chattr +i`/`+a` | Identify with `lsattr`, remove the attribute only with the owner's approval | Document attributes; avoid as a substitute for permissions |
| Signal swallowing | Stop hangs; children survive; hard kill needed | Shell wrapper without `exec`, wrong `Type`, `KillMode` | Use `exec`, correct service type and kill mode; test stop and child cleanup | Test stop, not only start |
| PID 1 and zombies | Growing `Z` processes; container never reaps | No init/reaper, parent does not wait | Add a reaper/init or fix the parent; killing a zombie does nothing | Use an init in containers; monitor zombie count |
| OOM ambiguity | Process killed while host shows free memory | Cgroup `MemoryMax`/`MemoryHigh`, host pressure, OOM score | Read `memory.events`, `memory.current`, `memory.max` and PSI; decide leak versus limit versus host | Throttle before hard limit; capacity review |
| FD exhaustion | "Too many open files" | Low `LimitNOFILE`, leak, connection surge | Check `/proc/<pid>/limits` and open-file count; fix leak or raise deliberately | Monitor fd use; set limit from observed peak |
| Task exhaustion | Fork/thread creation fails | `TasksMax`, `RLIMIT_NPROC`, PID limit | Identify thread growth and limit; fix leak or right-size | Alert on `pids.current`/`pids.max` |
| Dependency mistake | Starts before database/network; intermittent failure | `Requires` without `After`; activation mistaken for readiness | Add ordering and a real readiness check; consider socket activation | Model readiness explicitly; test cold boot |
| Port conflict | "Address already in use" | Another process, old instance, wrong bind address | Identify owner with `ss -lntup`; stop or reconfigure deliberately | Reserve ports; check before restart |
| Timer not firing | No run at expected time | Wrong calendar expression, inactive timer, `Persistent` absent, service already active, `RemainAfterExit` | Inspect `list-timers`, `systemd-analyze calendar`, unit state and journal | Test expression; design idempotent, bounded runs |
| Log loss | Journal empty after reboot or messages missing | Volatile storage, rate limit, `MaxLevelStore`, full disk, rotation | Fix persistence/retention/rate limit; recover from forwarder if available | Persistence + retention + capacity alerts |
| Rotation breakage | Writer continues to old file; new file wrong owner | `copytruncate` without reload, wrong `create`, failed `postrotate` | Fix directive/script; dry run with `logrotate -d`; restart writer if needed | Test rotation; use `create` and reload correctly |
| Unit edit overwritten | Local change disappears after upgrade | Edited package-owned unit under `/usr/lib` | Move change to a drop-in under `/etc`; record it | Drop-ins only; review package conffiles |
| Destructive scope | Unrelated processes killed, ownership changed | Broad `systemctl kill`, `pkill -f`, recursive chown | Stop, identify exact cgroup/path, revert; re-apply narrowly | Target unit/path explicitly; confirm twice |

## 3. "Restart fixed it" is not a diagnosis

A restart clears memory, re-reads config and resets connections. That can mask:

- a slow leak that will return;
- a race at startup that will return on the next cold boot;
- a dependency that was temporarily unavailable;
- a configuration change that was never reloaded.

Record what the restart changed (start time, config revision, dependency state) and keep the task open until the cause is known or explicitly accepted as unknown.

## 4. Stop conditions

Stop and escalate when:

- the only access path is at risk (SSH, sudo, PAM, firewall) and no console is confirmed;
- the change targets a boot-critical unit or the manager itself;
- the fix requires recursive ownership or world-writable access;
- a production restart would affect more services than approved;
- the evidence needed to diagnose would be destroyed by the proposed action;
- a security control (LSM, audit, authentication) would be disabled.

## 5. Recovery priorities

1. **Restore access and the ability to observe.** Console and journal before cosmetic fixes.
2. **Stop the damage.** Bound a restart loop, stop a runaway process, protect data.
3. **Restore the last known-good unit/config.** Revert before redesigning.
4. **Fix the root cause with a narrow change.** One unit, one path, one limit.
5. **Verify the user-visible path and the stop path.**
6. **Record the evidence and the remaining risk.**

## 6. Report template

```text
Unit / process / path:
Host / environment / systemd version / cgroup layout:
Symptom and first observed time:
Evidence (status, Result, exit code, journal, cgroup, permissions):
Class (config / permission / dependency / resource / signal / pressure):
Root cause and confidence:
Change made or proposed (file, directive, owner/mode, limit):
Validation performed and result:
Rollback asset and exact command:
Tested: start / stop / restart / reboot / failure path:
Untested and why:
Production restart or remote verification performed? (yes/no, by whom)
```

Never claim a restart, reload, permission change or remote check that did not happen. Mark it `unverified` and name the missing evidence.

## Sources

Opened 2026-12-08. systemd manual pages served version 262; kernel documentation build 7.4.0-rc6; logrotate 3.22.0.

- `systemd.service(5)` (restart, timeouts, exit behaviour): https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html
- `systemd.unit(5)` (dependencies, drop-ins): https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html
- `systemd.resource-control(5)` (`MemoryHigh`/`MemoryMax`, `TasksMax`): https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html
- `systemd-analyze(1)` (`exit-status`, `verify`, `calendar`): https://www.freedesktop.org/software/systemd/man/latest/systemd-analyze.html
- Linux kernel documentation, *Control Group v2*: https://docs.kernel.org/admin-guide/cgroup-v2.html
- `logrotate(8)`: https://man7.org/linux/man-pages/man8/logrotate.8.html
- Linux man-pages 6.19, `proc_pid_status(5)`: https://man7.org/linux/man-pages/man5/proc_pid_status.5.html

# Host failure modes and recovery

## When to load this reference

Load this when a host is locked out, will not boot, may have lost data, is looping a service, is running unsupported software, or when an incident review asks why host-level detection or recovery failed. It covers cross-capability failures; unit-level diagnosis is in `linux-system/references/failure-modes.md`.

## 1. Diagnostic order

Work from the safest, most reversible evidence outward.

1. **Confirm scope.** Which host, environment, role and users are affected? Is it one host, one service or a shared dependency?
2. **Protect the access path.** Before touching SSH, firewall, PAM, sudo or boot, confirm console/serial or a second independent session.
3. **Capture volatile evidence.** Load, PSI, memory, disk/inode, failed units, journal errors, listeners, routes, resolver and the last change. Reboots and restarts destroy state.
4. **Identify the layer.** Host, system, network, security or storage. Use `selection-and-composition`.
5. **Choose a reversible mitigation.** Prefer restoring the previous configuration or routing traffic away over an untested fix.
6. **Validate before apply.** Syntax check, unit verify, mount verify, ruleset check or disposable test.
7. **Apply with rollback ready.** The operator executes; keep the previous artifact and the exact reversal.
8. **Verify the user-visible outcome.** A green unit or a reachable port is not proof the service works.
9. **Record and hand off.** Evidence, change, rollback, owner and unverified items.

## 2. Failure catalogue

| Failure | Early signal | Likely cause | Recovery | Prevention |
|---|---|---|---|---|
| Remote lockout | New SSH session fails; existing session still works | Firewall, sshd, PAM, sudo or routing change | Use console/serial, restore saved rule/config, re-apply with a timed rollback and second session | Console path tested before access changes; change window; rollback timer |
| Boot failure | Host does not reach the login prompt after reboot | Bad `fstab`, initramfs, bootloader, kernel or missing driver | Boot rescue/previous kernel, mount by UUID, revert, regenerate initramfs, test reboot | Validate mounts, keep a known-good kernel, test in disposable VM |
| Data loss | Missing or truncated data after `rm`, `mkfs`, LVM or partition work | Wrong device or path; no verified backup | Stop writes, identify by stable path, restore from verified backup, verify data | UUID/stable path, double confirmation, backup evidence before destructive work |
| Service restart loop | Unit restarts continuously; error buried | Wrong user/path/dependency, crash, resource limit | Stop the unit, read `Result`/exit status and journal, fix cause, bound restarts; handed to `linux-system` | Test start and failure path; alert on restart count |
| Permission drift | Broad access "fixes" one symptom | Recursive `chmod`/`chown`, world-writable path, over-broad sudo | Restore intended mode/owner, use group/ACL/capability, review exposure | Least privilege, review of permission diffs, no recursive fixes |
| Untested backup | Backup jobs green; restore fails | Scope gap, missing credentials, wrong target | Restore into isolation, fix scope, record result | Scheduled restore drills with owner and evidence |
| Unsupported host | No security updates; kernel far behind | EOL release, abandoned image, unmanaged appliance | Record risk, plan upgrade/replace, compensate temporarily, escalate | Lifecycle tracking with vendor source and owner |
| Host/container confusion | Container symptom treated as host fault | Namespace/cgroup/runtime not identified | Identify PID 1, cgroup path and runtime; route to `docker-*`/`kubernetes` (planned) | Record platform in discovery; separate host and workload alerts |
| Capacity exhaustion | Load, PSI, disk or inode alert | Growth, leak, undersizing, noisy neighbour | Identify the consumer, mitigate (shed/rotate/expand), then right-size; storage work to `linux-storage` | Thresholds on space, inodes, fd, tasks and PSI; capacity review |
| Cloud-init overwrite | Network/access changes revert after reboot | Image metadata or cloud-init reapplied | Fix the source (user-data/metadata), not only the running host | Treat cloud-init as configuration source of truth; test reboot |
| Time skew | Logs out of order; TLS/replication errors | NTP/chrony failure, VM clock issue | Restore time sync, check sources and firewall, then re-check certificates | Time-sync monitoring on every host |
| Configuration drift | Host differs from the fleet baseline | Manual install/edit, failed config management | Diff against source of truth, decide adopt or revert, record exception | Idempotent config management and drift reporting |
| Unverified remote claim | Report says "fixed" with no host evidence | Local or container-only test; command not run | Mark unverified, name missing evidence, keep task open | Require command, host, time and output in the record |

## 3. Recovery priorities

1. **Preserve access.** A fix that removes the only way in is not a fix. Console first.
2. **Protect data.** Stop writes before diagnosing a suspected data-loss event.
3. **Restore service with a known-good state.** Previous config, previous kernel or traffic shift beats an untested patch.
4. **Contain blast radius.** One host before the fleet; one change before several.
5. **Verify with the user path.** Not only the unit, port or mount.
6. **Record evidence before cleanup.** Logs, counters, diffs and timestamps may be needed for the postmortem.

## 4. Stop conditions

Stop and escalate when:

- the only access path is at risk and no console/recovery route is confirmed;
- a storage operation targets a device that is not positively identified;
- the backup or snapshot needed for rollback is missing or unverified;
- a change would affect more hosts or users than approved;
- a security control would be disabled to make progress;
- the change window or approver is no longer available.

## 5. Reporting blocked or partial work

```text
Host / environment / role:
Symptom and first observed time:
Layer identified (or unknown):
Evidence captured (command, output, time):
Action taken (or proposed) and by whom:
Validation performed and result:
Rollback asset and exact reversal:
What remains unverified and why:
Risk owner and next decision:
```

State plainly when a command ran only in a container, only on a different host, or not at all. An honest gap is recoverable; a false "verified" is not.

## Sources

Opened 2026-12-08.

- systemd project documentation index, entries *Automatic Boot Assessment* and *Diagnosing Boot Problems* (2026): https://systemd.io/
- systemd 262, `systemd.unit(5)` (rescue/emergency targets, dependency behaviour): https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html
- Linux kernel documentation, *Control Group v2* (build 7.4.0-rc6; pressure and OOM evidence): https://docs.kernel.org/admin-guide/cgroup-v2.html
- Debian, *Debian Releases* (2026-11-21): https://www.debian.org/releases/
- Canonical, *Ubuntu release cycle* (2026): https://ubuntu.com/about/release-cycle
- kernel.org, *Active kernel releases* (2026-12-01): https://www.kernel.org/releases.html

---
name: linux
description: "Triage and operate Linux hosts safely. Use when a host is slow, unhealthy or unclassified, when reviewing a fleet baseline across boot, patching, access, logging, storage and network, or when deciding whether linux-system, linux-networking, linux-security or linux-storage owns the next step."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: linux
  category: infrastructure-devops
  kind: domain
---

# Linux

## Purpose and activation

Outcome: a host whose distribution, kernel, init, service model, package source, filesystem layout, access path, network position and recovery route are known before anyone changes it, and whose next action is routed to the capability that owns it.

This is the family entry point. It owns host-level reasoning that spans capabilities: host discovery, role classification, boot and recovery, package and kernel lifecycle, configuration management, the hardening baseline and capacity. It selects children; it does not re-teach their procedures.

Activate when:

- "A Linux host is unhealthy and we do not know whether it is a service, network, disk or access problem."
- "Review how we operate this Ubuntu/RHEL/Debian fleet before the next deployment."
- "We need a host baseline for boot, patching, logging, access, storage and backups."
- "Which Linux capability applies?" when the failing layer is not yet narrowed.
- A host role or lifecycle decision (rebuild, upgrade, migrate, retire) is being made.

## When not to use

- **A unit, process, permission, cgroup or log problem is already isolated.** Use `linux-system`.
- **The listener, resolver, route or firewall is the failing hop.** Use `linux-networking`.
- **SSH, sudo, privilege, PAM, LSM policy or a full hardening review is the task.** Use `linux-security`; this skill only sets and checks the baseline.
- **Capacity, mounts, devices, RAID, encryption or restore is the task.** Use `linux-storage`.
- **The workload is a pod or container.** Use `kubernetes` (planned) or the owning `docker-*` skill unless the node or host itself is the cause.
- **The request is application code, a deployment pipeline or cloud account design.** Use the owning application, `devops-*` or `cloud` (planned) skill.
- **The task is a full security audit or a compliance certification.** Use `security` or `security-auditing`.
- **Only an unverified version claim is wanted.** Record it as unverified; do not infer a host's state from a neighbouring host.

## Project discovery

Establish before recommending any change. Ask for what you cannot inspect and name each assumption.

| Area | What to find |
|---|---|
| Identity and role | Hostname, owner, environment, physical/VM/cloud instance, purpose (general, bastion, container host, database, build runner, appliance), expected and forbidden services. |
| Distribution | `cat /etc/os-release`, vendor, release, support/EOL date, update channels, whether it is a cloud or minimal image. |
| Kernel | `uname -r`, distribution kernel versus mainline, modules in use, livepatch or kpatch state, reboot-required marker. |
| Init and services | PID 1, systemd version (`systemctl --version`), enabled units, failed units, timers, socket activation, SysV compatibility. |
| Packages | Package manager and version, configured repositories, pinning/holds, third-party repositories, unattended-upgrade policy, manual installs. |
| Tooling | util-linux, shadow, filesystem tools (`e2fsprogs`, `xfsprogs` or the detected family), ACL/libcap and logrotate versions; feature availability differs by release. |
| Filesystem | `findmnt`, separate `/var`, `/var/log`, `/tmp`, `/home` and data volumes, mount options, free space and inodes, quotas. |
| Access | Console or serial path, SSH path, sudo policy owner, local accounts, service accounts, directory or SSO integration. |
| Network | Interfaces, addresses, routes, resolver, firewall posture, listening sockets and the host's position relative to the network. |
| Observability | Journald persistence, log shipping, host metrics, time synchronization, alert routing and backup coverage. |
| Constraints | Maintenance window, change approval, data classification, rollback assets, acceptance criteria and risk owner. |

Record the command, file or console output behind each fact, with host and time. A value copied from another host or from an image definition is an assumption, not a discovery result.

## Workflow

1. **Discover the host.** Fill the inventory above before acting. Prefer read-only commands; do not install an agent or edit a file to "check" something.
2. **Classify the request.** Decide whether it is system, networking, security or storage. Load `linux-system` for unit, process, permission, cgroup or log evidence; `linux-networking` for listener, resolver, route or firewall; `linux-security` for access, privilege, patch or LSM; `linux-storage` for capacity, mount, device or restore. Load one child for execution; add a second only when evidence genuinely crosses the boundary, such as a service that cannot start because its data volume is full.
3. **Establish the failure boundary.** For an incident, capture `uptime`, load, memory and PSI pressure, `df -h`, `df -i`, `systemctl --failed`, `journalctl -b -p err`, `ss -lntup`, `ip addr`, `ip route` and the resolver state. Save output before restarting or deleting anything.
4. **Choose the safe default.** Prefer a reversible, local change with a known rollback. Remote access, firewall, boot, storage and package changes require an out-of-band path or a snapshot first.
5. **Review the configuration source.** Host configuration belongs in version control, cloud-init or a configuration-management source of truth. Document intentional deviations; do not silently normalise drift.
6. **Validate before changing.** Use the relevant syntax check, unit verification, ruleset check, mount verification or a disposable VM/container. A check that was not run is not evidence.
7. **Apply the smallest change.** One concern at a time, in the approved window, with console or recovery access. The user performs reboots, upgrades, unit edits, permission changes, service restarts, disk operations and reloads.
8. **Observe and verify.** Check the service, logs, sockets, disk, access path and the user-visible outcome. A running unit is not proof that the service works.
9. **Record rollback and evidence.** Save the previous unit, ruleset, configuration or snapshot reference; record the command, output, host and time.
10. **Hand off.** Return the inventory, selected child, diff, validation evidence, remaining risk and anything not tested.

### Host roles and expected services

| Role | Baseline expectation | Typical exclusion |
|---|---|---|
| General VM | SSH or console access, patching, journald, monitoring agent, backup or rebuild path | Public listeners unrelated to the role |
| Bastion | Minimal packages, strong access policy (owned by `linux-security`), audit trail, no application data | Application runtimes, databases |
| Container host | Container runtime owned by `docker-*`, kernel and cgroup version recorded, disk and inode headroom | Unmanaged host services competing for the same resources |
| Database host | Storage layout and backup owned by `linux-storage`/`database`, stable kernel, time sync | General-purpose build or web workloads |
| Build runner | Ephemeral or reproducible image, pinned toolchain, isolation from production credentials | Long-lived secrets and production access |
| Appliance | Vendor update path, immutable or image-based root, documented recovery | Ad-hoc package installs and manual edits |

### Boot and recovery path

Identify the bootloader, kernel command line, initramfs generator, rescue and emergency targets, serial or cloud console, and whether `cloud-init` or image metadata can rewrite the network or access configuration on boot. Distinguish a reboot test from a recovery path: a host that reboots is not proven to boot after a bad kernel, `fstab` or firewall change. Keep one known-good kernel and a tested console route before touching boot, storage or access.

### Package and kernel lifecycle

Record repository trust and pinning, unattended-upgrade behaviour, kernel and firmware cadence, livepatch coverage, and how reboot-required is signalled on this distribution. A kernel update is not complete until the running kernel is confirmed. Distribution backports mean the upstream stable or longterm version is not the installed version.

### Configuration and baseline

A baseline is a small set of owned controls, not a maximal checklist: boot and recovery, access, patching, logging and retention, storage and backup, network default posture, time sync, monitoring and service minimisation. Keep secrets out of host files where the platform provides a secret mechanism. Record who owns each control and how drift is detected.

## Correctness, security, performance and operations

**Correctness**

- Validate configuration with the tool that owns it (unit verifier, `sshd -t`, `visudo -c`, `findmnt --verify`, firewall rule check) before reload. Never assume a reload succeeded because the command exited zero.
- Identify devices by UUID, label or stable path, not by enumeration order. Confirm host and target twice before destructive storage work.
- Record the running kernel, booted image and configuration revision.
- Treat time synchronization as part of correctness; skewed clocks break logs, certificates, replication and timers.

**Security**

- Read-only diagnosis first. The user authorises state changes; the agent proposes, validates and explains rollback.
- Do not disable a firewall, SSH host-key checking, SELinux/AppArmor, audit logging or authentication to "make it work". Offer a scoped rule or a verified key path instead.
- Least privilege applies to service accounts, sudo, capabilities and file modes. A recursive `chmod 777` is not a fix.
- Keep credentials, keys and tokens out of reports, command lines, unit files and logs. Report location and type only.
- Patch posture and end-of-life status are risks to record, not silent assumptions.

**Performance**

- Separate host pressure from a single workload: compare load with CPU count, memory with available and reclaimable memory, and disk latency with PSI or device counters.
- Measure the host's role-appropriate baseline before changing limits or adding capacity.
- Capacity includes inodes, file descriptors, conntrack entries, PID/task limits and ephemeral ports, not only gigabytes.
- Do not tune a limit from a single sample; state the observation window and the failure behaviour at the limit.

**Operations**

- Name the host and environment for every claim. A container or staging check is not production evidence.
- Keep a maintenance window, approval and communication path for reboots, kernel changes and access changes.
- Verify backup by restore, not by job status. Record the last restore date or mark it unexercised.
- Keep the recovery path (console, serial, rescue image, snapshot) available until the change is verified.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Remote lockout | SSH, firewall, PAM or sudo change removes the only access path | Use console/serial, restore the saved rule or config, then re-apply with a second verified session and timed rollback. |
| Boot failure | Bad `fstab`, initramfs or bootloader change prevents startup | Boot the rescue or previous kernel, mount by UUID, revert the change, regenerate initramfs, test reboot. |
| Data loss | `rm`, `mkfs`, LVM or partition work targets the wrong device | Stop writes, identify by stable path, restore from verified backup; require backup evidence for destructive work. |
| Service restart loop | A unit with wrong user, path or dependency restarts endlessly | Stop the unit, read the journal and exit status, fix the cause, bound restarts; hand to `linux-system`. |
| Permission drift | Recursive `chmod`/`chown` weakens isolation | Restore intended mode and owner; use a scoped group, ACL or capability. |
| Untested backup | Backup jobs are green; restore fails | Treat restore evidence as the completion criterion; run a restore drill or mark unverified. |
| Unsupported host | Distribution or kernel is end-of-life or far behind | Record risk, plan upgrade or replacement, do not present it as supported. |
| Host/container confusion | Container symptom is debugged as a host problem or vice versa | Identify namespace, cgroup and runtime first; then choose the host or container owner. |
| Unverified remote claim | A command ran only locally or not at all | Say so, name the missing evidence and keep the task open. |
| Over-broad change | Several concerns changed at once and the cause is unclear | Revert to the last known state, re-apply one change with its own verification. |

When blocked, report what could not be inspected, why, what risk remains, and which access or decision would unblock it. Never present an unrun check as passed.

## Verification and completion criteria

- Distribution, release and support status, kernel, architecture, init/service model, package manager, filesystem layout, access path and host role are recorded with evidence.
- The failing layer is identified, or explicitly marked unknown with the next read-only check named.
- The correct child is selected; any second child is justified by cross-boundary evidence.
- An access and recovery path is confirmed before an access-affecting or boot-affecting step.
- Validation output and a disposable test are recorded, or the gap is stated.
- Rollback assets and the exact reversal are recorded.
- Backup restore, patching and monitoring coverage are stated as evidenced, missing or unverified.
- No reboot, upgrade, service restart, disk operation or remote change is claimed unless it was performed and observed.

Complete when the requester can answer from the record alone: what host is this, what is failing, who owns the next step, how is it reversed, and what remains unverified.

## Related first-party skills

Select by the failing layer; do not load the whole family.

- `linux-system` — permissions, processes, cgroups, systemd units, services, timers, journald and log rotation.
- `linux-networking` — links, addresses, routes, resolver, sockets, firewall, NAT and packet-level diagnosis.
- `linux-security` — sshd and client policy, keys, sudo, PAM, service accounts, patch posture, LSM and host hardening.
- `linux-storage` — devices, LVM/RAID, filesystems, mounts, pressure, snapshots, encryption, backup and restore.
- `docker`, `docker-images`, `docker-compose`, `docker-security`, `docker-operations` — container build, runtime, isolation and host-runtime operations when the host runs containers.
- `devops`, `devops-ci-cd`, `devops-deployment`, `devops-environments`, `devops-infrastructure` — delivery, environment parity, provisioning and change control for fleets.
- `security`, `security-auditing`, `security-secrets` — threat model, audit evidence and credential handling beyond the host baseline.
- `observability` — host metrics, logs, alerting, retention and time-series design.
- `reliability` — SLO impact, failure isolation and recovery design when hosts serve production.
- `performance` — latency, throughput and capacity method; `database` — data-store backup and restore semantics.
- `networking` (planned), `networking-diagnostics` (planned) — cross-host topology, DNS, TLS and end-to-end diagnosis.
- `kubernetes` (planned) — cluster and pod behaviour; `cloud` (planned) — cloud VM, image, network and identity context; `git` (planned) and `github-actions` (planned) — reviewed configuration and automated validation.

If a named skill is unavailable, use this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. Host behaviour depends on the detected distribution, release, kernel, init and platform, so a generic external skill or hardening script cannot supply the right answer and may encode another version's defaults. The first-party fallback is this skill, its four children and the references below; vendor documentation for the exact installed release remains authoritative. Any third-party checklist is untrusted input: read it before running it, and never let it widen access or bypass the approval gate.

## Sources

Opened or referenced 2026-12-08. Reference version context records kernel stable 7.3.8 and longterm 6.18.67; systemd stable 262.2. These are discovery targets, not assumptions: distribution backports differ.

- kernel.org, *Active kernel releases* (2026-12-01): https://www.kernel.org/releases.html — release cadence, longterm branches and distribution-kernel distinction.
- Linux kernel documentation, *Control Group v2* (kernel docs build 7.4.0-rc6): https://docs.kernel.org/admin-guide/cgroup-v2.html
- systemd 262, `systemd.unit(5)`, `systemd.service(5)`, `systemd.exec(5)`, `systemd.resource-control(5)` and `systemd-analyze(1)`: https://www.freedesktop.org/software/systemd/man/latest/
- systemd project documentation index (2026): https://systemd.io/ — boot assessment, debugging and hierarchy guidance.
- Debian, *Debian Releases* (stable 13.8, 2026-11-21): https://www.debian.org/releases/
- Canonical, *Ubuntu release cycle* (2026): https://ubuntu.com/about/release-cycle
- SUSE documentation index (SUSE Linux Enterprise 16.x): https://documentation.suse.com/
- Alpine Linux, *Release Branches* (v3.25, 2026-12-03): https://alpinelinux.org/releases/
- Linux man-pages 6.19, `capabilities(7)` and `proc_pid_status(5)`: https://man7.org/linux/man-pages/
- logrotate 3.22.0, `logrotate(8)`: https://man7.org/linux/man-pages/man8/logrotate.8.html

Version-specific claims are gated on discovery of the installed release. No host was inspected or changed for this skill.

## Reference map

| File | Load when |
|---|---|
| [Host discovery](references/host-discovery.md) | You need the inventory fields, discovery commands, role classification and evidence capture. |
| [Selection and composition](references/selection-and-composition.md) | You must choose a child, justify a second child or hand off across domains. |
| [Host baseline](references/host-baseline.md) | You are defining or reviewing boot, access, patching, logging, storage, backup and observability controls. |
| [Failure modes](references/failure-modes.md) | A host is locked out, will not boot, lost data, loops a service or has an unverified backup. |
| [Sources](references/sources.md) | You need the right vendor or upstream document for the detected distribution and version. |

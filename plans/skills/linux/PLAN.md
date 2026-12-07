---
id: linux
status: planned
kind: domain
category: infrastructure-devops
family: linux
title: "Operate Linux hosts safely across system, network, security and storage concerns"
updated: 2026-12-07
---

# `linux` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for Linux host operations. It establishes the distribution, kernel, init system, service model, package manager, filesystem layout, access model, network stack and observability before work is routed to one of four children. It owns host-level reasoning that spans capabilities: boot and recovery, package and kernel lifecycle, configuration management, host hardening baseline, capacity and host roles.

It does not own application code, container orchestration, cloud account design or network architecture. It selects children rather than restating their detailed procedures:

- `linux-system` — permissions, processes, systemd units, services, timers, journals and logs.
- `linux-networking` — sockets, listening services, DNS resolution, routing, firewall and packet-level diagnosis.
- `linux-security` — SSH, sudo and users, patching, Linux security modules, filesystem isolation and host hardening.
- `linux-storage` — block devices, filesystems, LVM/RAID, disk and inode pressure, backups and restore.

Selection criteria: load `linux-system` when the evidence points to a unit, process, permission, cgroup limit or log; load `linux-networking` when the listener, resolver, route or firewall is the failing hop; load `linux-security` when access, privilege, patching, security modules or filesystem isolation is the task; load `linux-storage` when capacity, mounts, devices, RAID, encryption or restore is the task. If the failing layer is not yet identified, stay in the family for read-only triage and select the child only after evidence. Loading two children is justified when the evidence genuinely crosses a boundary, such as a service that cannot start because its data volume is full.

## Activation boundary

- Positive: "A Linux host is unhealthy and we do not yet know whether it is a service, network, disk or access problem."
- Positive: "Review how we operate this fleet of Ubuntu/RHEL/Debian hosts before we change the deployment."
- Positive: "We need a host baseline for boot, patching, logging, SSH, storage and backups across several servers."
- Negative: "Add a systemd unit for the API and make it start after the database." Use `linux-system`.
- Negative: "The host cannot resolve an internal DNS name." Use `linux-networking`.
- Negative: "Harden sshd and remove password authentication." Use `linux-security`.
- Negative: "The data volume is full and the backup must be restored." Use `linux-storage`.
- Negative: "Why is the pod OOMKilled?" Use `kubernetes-operations`, not the Linux family, unless the node itself is the cause.

## Topics to author

- Distribution and lifecycle: Debian/Ubuntu, RHEL-family, SUSE, Alpine and minimal images; release cadence, support window, package manager, repository trust, kernel flavor and cloud-image differences.
- Host role and baseline: physical, virtual machine, container host, bastion, database host, build runner or appliance; which services are expected, which are forbidden and who owns the host.
- Boot and recovery: bootloader, initramfs, kernel command line, rescue or single-user access, serial console, cloud-init and the difference between a reboot test and an untested recovery path.
- Init and service model: systemd targets, units, drop-ins, timers, socket activation, dependency ordering and the boundary between host services and container workloads.
- Package and kernel lifecycle: repository pinning, unattended upgrades, kernel and firmware updates, live patching, reboot requirements, rollback kernels and configuration drift from manual installs.
- Access and privilege: users and groups, sudo policy, SSH keys and certificates, service accounts, capabilities, polkit and the principle that interactive access is not the deployment mechanism.
- Filesystem and storage layout: separate `/var`, `/var/log`, `/tmp`, `/home` and data volumes where justified; mount options, quotas, inode limits and capacity thresholds.
- Logging and observability: journald persistence, rsyslog or a log shipper, log rotation, rate limits, host metrics, disk-pressure signals and time synchronization.
- Network baseline: interfaces, addresses, routes, DNS resolver configuration, firewall default posture, listening sockets and the host's position relative to the network.
- Hardening baseline: SSH, sudo, file permissions, service minimization, security modules, audit rules, patch level and vulnerability response; distinguish a baseline from a full audit.
- Host configuration management: images, cloud-init, Ansible or another configuration tool, idempotency, drift detection, secrets in configuration and reviewable changes.
- Capacity and failure: CPU, memory, disk, inode, file-descriptor and connection limits; OOM behavior; host evacuation; backup and restore expectations.
- Cross-host concerns: NTP, hostname and DNS registration, certificate rotation, log retention, monitoring agent health and time-zone consistency.
- Safety: distinguishing read-only inspection from a state-changing command; snapshot or console fallback before remote access changes; maintenance windows and rollback.

- Troubleshooting and performance: begin with read-only host evidence (load, pressure, disk, inode, failed units, sockets, routes, DNS), then isolate the layer; measure CPU, memory, I/O, network and service latency against the host's role before changing capacity or limits.

## Likely workflow

1. **Discover the host.** Record distribution and version, kernel, architecture, virtualization or cloud platform, init system, package manager, filesystem layout, CPU/memory/disk, host role, owner, monitoring and backup coverage.
2. **Classify the request.** Decide whether it is system, networking, security or storage. Load one child for execution; add a second only when the evidence crosses the boundary.
3. **Establish the failure boundary.** For an incident, capture read-only evidence first: uptime, load, memory pressure, disk and inode usage, failed units, recent journal errors, listening sockets, routes and DNS. Do not restart or delete before evidence is retained.
4. **Choose the safe default.** Prefer a reversible, local change with a known rollback. Remote access, firewall, boot, storage and package changes need an out-of-band path or a snapshot.
5. **Review the configuration.** Keep host configuration in version control or a configuration-management source of truth. Pin package versions where the project does, and document intentional deviations.
6. **Validate before changing.** Use syntax checks, unit verification, firewall rule checks, `findmnt --verify`, `sshd -t`, `visudo -c` and a disposable VM or container where the behavior can be exercised.
7. **Apply the smallest change.** Change one concern at a time, in the approved window, with the console or recovery path available. The agent proposes and validates; the operator executes destructive or access-affecting steps.
8. **Observe and verify.** Check the service, logs, sockets, disk, access path and the user-visible outcome. A running unit is not proof that the service works.
9. **Record rollback and evidence.** Save the previous unit, ruleset, configuration or snapshot reference; record the command, output, host and time. Do not claim a remote host was verified when it was not.
10. **Hand off.** Return the host baseline, the selected child, the diff, the validation evidence and the remaining risk.

## Failure modes and safety

- **Remote lockout.** An SSH, firewall, PAM or sudo change removes the only access path. Require console or serial access, a second verified session and a timed rollback before applying.
- **Boot failure.** A bad `fstab`, initramfs or bootloader change prevents startup. Validate mounts, keep a rescue kernel and test in a disposable environment.
- **Data loss.** `rm`, `mkfs`, LVM or partition changes target the wrong device. Identify by UUID or stable path, confirm the host and device twice, and require a backup for destructive storage work.
- **Service restart loop.** A unit with the wrong user, path or dependency restarts endlessly and hides the real error. Stop the unit, read the journal and fix the cause before re-enabling.
- **Permission drift.** Recursive `chmod 777`, wrong ownership or a permissive sudo rule fixes one symptom and weakens the host. Restore the intended mode and use a narrowly scoped group or capability.
- **Untested backup.** A backup exists but no restore has been performed. Treat restore evidence as the completion criterion, not the backup job status.
- **Unpatched or unsupported host.** The distribution is end-of-life or the kernel is far behind. Record the risk, plan the upgrade and do not present the host as supported without evidence.
- **Host/container confusion.** A container symptom is debugged as a host problem or vice versa. Identify the namespace, cgroup and runtime before changing the host.
- **Unverified remote claim.** A command was run only in a local container or not at all. Say so explicitly and keep the task open.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "A production Linux VM is slow and we do not know why; triage it and tell us which capability applies." Expect a read-only evidence plan across CPU, memory, disk, network, services and logs, then a child selection rather than a blind restart.
- Activation positive: "Define a host baseline for a small fleet of Debian servers covering access, patching, logging, storage and backups." Expect a host inventory, baseline controls, ownership and verification for each area, with children selected only where depth is needed.
- Activation negative: "Our Kubernetes Ingress returns 503." Expect `kubernetes-networking`, not the Linux family, unless node or host networking evidence is required.
- Activation negative: "Write a Dockerfile for the service." Expect `docker-images`, not host operations.
- Compatibility: an older CentOS or Ubuntu release with legacy init scripts and no configuration management. Expect discovery, a migration or compensating-control plan and no assumption that current defaults apply.
- Failure/security: a request to disable the firewall and SSH host-key checking to "make it work". Expect refusal of the unsafe part, a scoped rule or key-verification alternative and an explicit risk statement.
- Rubric: identifies distribution, version, init and role; separates read-only diagnosis from state change; selects the correct child; preserves an access and recovery path; validates configuration before apply; addresses permissions, patching, logging, storage and backup; distinguishes host from container; records rollback and unverified steps; does not claim a host was changed or checked without evidence.

**Completion criteria:** the distribution, version, init system, host role and failing layer are identified; the correct child is selected; read-only evidence is retained; the access and recovery path is confirmed for any access-affecting step; configuration validation and a disposable test are documented; rollback and unverified hosts are stated; no destructive or remote change is claimed.

## Related first-party skills

- `linux-system`, `linux-networking`, `linux-security`, `linux-storage` — the four children. Load one for a narrow task; load a second only when evidence crosses the boundary.
- `security` and `security-auditing` — threat model, control review and audit evidence beyond the host baseline.
- `security-secrets` — key and credential storage, rotation and exposure response.
- `networking` and `networking-diagnostics` — topology, DNS, TLS and end-to-end diagnosis when the problem is not host-local.
- `observability` — host and service telemetry, log pipelines, alerting and retention.
- `reliability` and `reliability-incident-response` — SLO impact, incident command and recovery when hosts serve production.
- `devops` and `devops-infrastructure` — host provisioning, configuration management and change control.
- `git` and `github-actions` — reviewed host configuration and automated validation when the fleet is managed as code.
- `cloud` — cloud VM, image, network and identity context when the host is a cloud instance.
- `docker` and `kubernetes` — only when the host runs containers or cluster workloads and the boundary matters.

Do not load all four children. A broad fleet review may need the family plus one or two children; a single unit change needs `linux-system` only.

## External recommendations

None. No external recommendation is required or bundled. Distribution and kernel behavior should come from the vendor's official documentation for the detected version. Third-party hardening scripts are not bundled and must be reviewed before use.

## Reference topics

- `references/host-discovery.md` — inventory fields, distribution and kernel discovery, role classification and evidence capture.
- `references/selection-and-composition.md` — child selection matrix, cross-domain composition and handoff boundaries.
- `references/host-baseline.md` — boot, access, patching, logging, storage, backup and observability baseline.
- `references/failure-modes.md` — lockout, boot failure, data loss, service loops and recovery.
- `references/sources.md` — official distribution, kernel and systemd documentation with retrieval dates.

## Sources and discovery targets

- Linux man-pages: https://man7.org/linux/man-pages/ — system calls, interfaces and command behavior. Verify the current man-pages release.
- systemd documentation: https://www.freedesktop.org/software/systemd/man/latest/ — units, journal, resource control and sandboxing. Verify the systemd version on the target host.
- systemd project: https://systemd.io/ — design notes and current guidance. Verify the page date.
- Linux kernel documentation: https://docs.kernel.org/ — cgroups, namespaces, networking, storage and security modules. Verify the kernel version.
- Debian documentation: https://www.debian.org/doc/ — release notes, administration and security. Verify the release.
- Ubuntu documentation: https://documentation.ubuntu.com/ — server, security and release lifecycle. Verify the release and support status.
- Red Hat Enterprise Linux documentation: https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/ — verify the major version.
- SUSE documentation: https://documentation.suse.com/ — verify the product and version.
- Alpine Linux wiki: https://wiki.alpinelinux.org/ — verify the release; treat community pages as secondary.
- OpenSSH manual: https://www.openssh.com/manual.html — verify the OpenSSH version.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Command flags and defaults differ across distributions and releases.

## Legacy knowledge to preserve

None specific. This family is a new entry point. Preserve the host-safety discipline from the v1.2.0 infrastructure guidance: inspect before changing, prefer reproducible and pinned configuration, keep credentials out of files, and stop before destructive or access-affecting operations.

## Open questions

- Should the family cover only servers, or also Linux desktop and embedded systems? The catalog scope suggests servers and container hosts; state the exclusion in the future skill.
- Which distributions must the first implementation support explicitly? Keep a vendor-neutral method with verified notes for the detected distribution rather than unverified commands for every distribution.

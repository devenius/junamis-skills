# Host baseline

## When to load this reference

Load this when defining or reviewing what "a properly operated host" means for a role, or when a fleet review needs a control-by-control checklist. The baseline is deliberately small and owned; a full audit, benchmark or compliance certification belongs to `security-auditing` and the vendor's benchmark for the detected release.

## 1. Baseline principles

1. **Start from the role.** A bastion baseline differs from a database host baseline. State the role before selecting controls.
2. **Every control has an owner and evidence.** A control with no owner is a wish; evidence means a command output, a configuration reference or a dated drill, not a screenshot from last year.
3. **Prefer the smallest control that works.** Fewer packages, fewer listeners, fewer exceptions.
4. **Separate baseline from audit.** This baseline says what should exist; an audit tests it independently and may use a published benchmark.
5. **Make drift visible.** Configuration in version control or a configuration-management source of truth, with a known review path.

## 2. Control set

| Area | Baseline control | Evidence | Typical owner |
|---|---|---|---|
| Boot | Bootloader and kernel command line are known; a second known-good kernel exists; console/rescue access is tested | `/proc/cmdline`, `/boot` contents, console test record | Platform/OS |
| Recovery | Recovery path documented and reachable without the host's normal network/SSH | Console or serial access, snapshot, rescue image | Platform/OS |
| Access | Interactive access uses individual accounts and a reviewed policy; break-glass access is documented | Access policy, account inventory, sudo source | Security/OS |
| Patching | Security updates applied on a defined cadence; reboot-required tracked; EOL date recorded | Patch report, running kernel, vendor lifecycle page | OS owner |
| Kernel | Running kernel matches the intended version; livepatch coverage or reboot plan stated | `uname -r`, boot entries, livepatch state | OS owner |
| Services | Only role-required services enabled; unknown listeners reviewed | `systemctl list-unit-files --state=enabled`, `ss -lntup` | Service owner |
| Logging | Journald persistent or forwarded; retention and rate limits deliberate | `journalctl --disk-usage`, journald config, log shipper | Observability/OS |
| Rotation | File logs rotated with bounded retention; rotation tested | logrotate config, state file, test output | OS owner |
| Storage | Separate volumes where justified; mount options intentional; space and inode alerts | `findmnt`, `df -h`, `df -i`, alert rules | Storage/OS |
| Backup | Backup covers the data and configuration that matter; restore has been tested | Backup policy, last restore record | Data owner |
| Network | Default-deny posture or documented allow-list; no unintended public listeners | Firewall policy, `ss -lntup`, cloud security group | Network/Security |
| Time | Time synchronization healthy on every host | `timedatectl`, chrony/ntpd status | Platform |
| Observability | Host metrics, logs and an alert route exist and are tested | Agent status, dashboard, test alert | Observability |
| Configuration | Host config is reproducible or recorded; manual drift documented | IaC/cloud-init/CM source, drift report | Platform |
| Capacity | CPU, memory, disk, inode and fd headroom known for the role | Capacity record, pressure trends | Service owner |

## 3. Boot and recovery checklist

- [ ] Bootloader identified; entries and default are known.
- [ ] Kernel command line recorded; recent changes reviewed.
- [ ] Initramfs generator and last regeneration recorded.
- [ ] At least one previous kernel retained and bootable.
- [ ] Rescue/emergency target or vendor recovery image documented.
- [ ] Console or serial access tested independently of SSH and the host firewall.
- [ ] `fstab`/mount units validated with `findmnt --verify` before reboot.
- [ ] Reboot behaviour tested after the last boot-affecting change, or marked unverified.
- [ ] `cloud-init` or image metadata cannot silently overwrite network/access config on next boot without review.

## 4. Access checklist

- [ ] Access path, owner and approval process recorded.
- [ ] Interactive accounts are individual; shared accounts are an exception with an owner.
- [ ] Service accounts are non-login and documented.
- [ ] Sudo policy has a source of truth and is validated with `visudo -c`.
- [ ] Break-glass path exists and is tested; use is audited.
- [ ] SSH policy and host keys are owned by `linux-security`; this baseline only requires that they exist and are reviewed.
- [ ] Console password or recovery credential is stored in the approved secret system, not in a repository.

## 5. Patching and kernel checklist

- [ ] Distribution release and support/EOL date recorded with a source.
- [ ] Update channels and third-party repositories reviewed.
- [ ] Security-update cadence and maintenance window defined.
- [ ] Unattended-upgrade behaviour known; automatic reboots are deliberate or disabled.
- [ ] Reboot-required signal known for this distribution.
- [ ] Running kernel confirmed after a kernel update.
- [ ] Livepatch/patch-acceleration coverage stated, or the reboot requirement accepted.
- [ ] Rollback kernel or snapshot retained for the current change.
- [ ] Package holds/pins documented, including who owns them.

## 6. Logging, rotation and observability checklist

- [ ] Journald storage mode known (`volatile`, `persistent`, `auto`, `none`) and intentional.
- [ ] `SystemMaxUse`/`SystemKeepFree` and retention fit the volume and the investigation window.
- [ ] Rate limiting is deliberate; a noisy service cannot erase the incident record.
- [ ] Forwarding (syslog, shipper, remote journal) is configured and its failure mode known.
- [ ] File logs have a logrotate policy with `rotate`, frequency/size and ownership.
- [ ] logrotate is validated with `logrotate -d` before a forced run.
- [ ] `copytruncate` is used only where the writer cannot reopen its file, with the small loss window accepted.
- [ ] Rotation and retention were tested on a copy or in a maintenance window.
- [ ] Host metrics, disk/inode alerts, failed-unit alert and time-sync alert are routed to an owner.

## 7. Storage and backup checklist

- [ ] Volume layout matches the role; `/var`, `/var/log`, `/tmp`, `/home` and data are separated where justified.
- [ ] Mount options (`ro`, `noexec`, `nosuid`, `nodev`) are intentional and do not break the workload.
- [ ] Space and inode thresholds alert before saturation.
- [ ] Swap policy is deliberate for the role.
- [ ] Backup scope includes data, configuration, unit files and credentials references.
- [ ] Restore was performed into an isolated target and the result recorded.
- [ ] RPO/RTO expectations are stated by the data owner, not invented by the host operator.
- [ ] Encryption keys and recovery material have an owner and an escrow/recovery path.

## 8. Baseline vs audit

| Baseline (this skill) | Audit (`security-auditing`, vendor benchmark) |
|---|---|
| Defines the intended controls, owner and evidence | Tests controls independently and samples evidence |
| Uses the vendor's documented defaults for the release | May apply a published benchmark and record exceptions |
| Focuses on operability: boot, patch, logs, storage, access, recovery | Focuses on control assurance, segregation and findings |
| Produces a host record and remediation plan | Produces findings, risk ratings and an audit trail |

Do not claim a host "passes CIS" or "is hardened" from this baseline. That requires the benchmark, its version, the scan evidence and an exception record.

## 9. Baseline record template

```text
Host / role / owner:
Distribution / release / EOL source:
Kernel / boot entries / recovery path:
Access model / break-glass:
Patch cadence / last patch / reboot-required:
Enabled services / unexpected listeners:
Journald storage / retention / forwarding:
logrotate coverage / last test:
Volume layout / thresholds:
Backup scope / last verified restore:
Firewall posture / public listeners:
Time sync / observability / alert route:
Configuration source / known drift:
Open exceptions with owner and expiry:
```

## Sources

Opened 2026-12-08.

- Debian, *Debian Releases* (stable 13.8, 2026-11-21; support and LTS windows): https://www.debian.org/releases/
- Canonical, *Ubuntu release cycle* (2026; standard, ESM and legacy coverage): https://ubuntu.com/about/release-cycle
- Alpine Linux, *Release Branches* (v3.25, 2026-12-03; main/community support): https://alpinelinux.org/releases/
- kernel.org, *Active kernel releases* (2026-12-01; longterm and distribution kernels): https://www.kernel.org/releases.html
- systemd 262, `journald.conf(5)` (storage, size and rate limits): https://www.freedesktop.org/software/systemd/man/latest/journald.conf.html
- logrotate 3.22.0, `logrotate(8)` (rotation, state file, debug mode, `copytruncate`): https://man7.org/linux/man-pages/man8/logrotate.8.html
- systemd project documentation index, entries *Automatic Boot Assessment* and *Diagnosing Boot Problems* (2026): https://systemd.io/

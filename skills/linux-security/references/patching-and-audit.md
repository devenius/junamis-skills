# Patching, audit and host posture

## When to load this reference

Load when reviewing patch level, planning a kernel or library reboot, checking unsupported releases, designing audit rules, inventorying SUID or world-writable paths, or collecting host-hardening evidence. It covers posture and detection on one host; access policy is in [SSH and access](ssh-and-access.md) and [Privilege and isolation](privilege-and-isolation.md).

## Patch posture discovery

```bash
cat /etc/os-release
uname -r
apt list --upgradable 2>/dev/null        # Debian/Ubuntu family
dnf updateinfo list security             # RPM family with dnf
zypper list-patches --category security  # SUSE family
```

Package managers differ. Use the installed one; do not paste another distribution's command and call it verified.

| Question | Evidence |
|---|---|
| Which release and support status? | `/etc/os-release`, vendor lifecycle page |
| Which packages have security updates? | Package manager security-update listing |
| Is a reboot required? | Distribution-provided reboot flag or `uname -r` versus installed kernel |
| Is the running kernel the installed one? | `uname -r` versus newest installed kernel package |
| Are live patches active? | Vendor live-patching tool state, if installed |
| Is firmware current? | Vendor tooling and advisory, not a guess |
| Are third-party repositories trusted? | Source list, key, pinning and owner |

Rules:

- A package version is not a vulnerability verdict. Map the installed version to the vendor advisory and the actual reachable service.
- Do not invent CVE identifiers, CVSS scores or benchmark numbers. Cite the vendor advisory.
- End-of-life releases accumulate unfixed issues; record EOL as a risk, not a cosmetic note.
- Security updates can change behaviour. Stage, test the service, and keep a rollback.
- Kernel and firmware updates usually need a reboot; record the maintenance window and the post-reboot verification.

## Reboot and kernel planning

```text
[ ] Running kernel and newest installed kernel recorded
[ ] Reboot-required flag or equivalent checked
[ ] Service dependencies and startup order understood
[ ] Console/rescue access available
[ ] Maintenance window and owner approved
[ ] Rollback kernel or snapshot available
[ ] Post-reboot checks defined: kernel, services, mounts, network, access
```

After reboot, verify the running kernel, the services that should be active, mounts, network reachability, SSH access from a second path, and error logs. A reboot that returns is not proof the host is healthy.

## Audit rules

```bash
auditctl -s
auditctl -l
ausearch -m avc -ts recent
aureport --auth --summary
```

| Event class | Why |
|---|---|
| Identity changes | `useradd`, `usermod`, `groupadd`, sudoers edits |
| Privilege use | `sudo`, `su`, setuid execution |
| Sensitive file access | Keys, shadow file, authentication configuration |
| Security-module denials | AVC or AppArmor events |
| Service and unit changes | Persistence and startup changes |
| Kernel module load | Rootkit and driver changes |

Rules:

- Scope audit rules to meaningful paths and syscalls; auditing everything is expensive and noisy.
- Audit rules are not tamper-proof if the host is compromised; ship logs off-host.
- Retention must cover the investigation window; rotate and archive.
- Test a rule by performing the action and confirming the event, then remove test noise.
- Audit is detection, not prevention. Combine with file-integrity monitoring where required.

## SUID, SGID and writable paths

```bash
find / -xdev -perm -4000 -type f 2>/dev/null      # SUID
find / -xdev -perm -2000 -type f 2>/dev/null      # SGID
find / -xdev -perm -0002 -type f 2>/dev/null      # world-writable files
find / -xdev -type d -perm -0002 ! -perm -1000 2>/dev/null  # world-writable dirs without sticky
```

| Finding | Action |
|---|---|
| SUID binary from a package | Confirm package ownership and expected set; record baseline |
| SUID binary with no package owner | Investigate, preserve evidence, remove with approval |
| World-writable file | Fix permissions or ownership; check for integrity |
| World-writable directory without sticky bit | Add sticky bit or restrict; assess contents |
| Unexpected capability binary | Review with the capability model in the privilege reference |

A baseline plus periodic comparison is more useful than a one-time scan. Changes need attribution, not just deletion.

## Host hardening baseline

| Area | Check | Note |
|---|---|---|
| Services | `systemctl list-units --type=service --state=running`, `ss -lntup` | Remove or disable what is not needed |
| Accounts | `getent passwd`, locked system accounts, empty passwords | No empty password fields |
| SSH | Effective policy, keys, root login | See SSH reference |
| Sudo | Resolved policy, drop-ins | See privilege reference |
| Mounts | `findmnt`, `nosuid`/`nodev`/`noexec` where appropriate | Record exceptions |
| Kernel parameters | `sysctl -a` for relevant hardening keys | Verify against the distribution, not a copied list |
| Time | Time synchronization active | Log correlation and certificate validity |
| Logging | journald persistent, off-host shipping | Local-only logs are lost with the host |
| Security module | Enforcing mode and policy | See privilege reference |
| Updates | Security updates applied, reboot state | See above |

Do not apply a parameter list from an unknown source. Every kernel setting has a behavioural cost; verify the distribution's guidance and the workload.

## Integrity and evidence

- Store a baseline of package versions, SUID files, enabled services and listening sockets.
- Compare on a schedule and after changes.
- Keep configuration under version control where the host role allows.
- Record evidence with host, timestamp and command; a screenshot or a claim is not reproducible.
- Do not run a vulnerability scanner against hosts you do not own or lack authorization to test.

## Reporting

State the release, support status, pending security updates, reboot state, security-module mode, and the exact evidence. Separate:

- **Applied and verified:** package upgraded and service tested.
- **Applied, reboot pending:** update installed, old kernel still running.
- **Known and accepted:** advisory reviewed, risk accepted by an owner.
- **Unknown:** inventory or advisory not available.

Never claim a host is patched because a job ran. Claim it when the installed version and the running kernel are verified.

## Boundaries

- Application dependency patching belongs to `security-supply-chain`.
- Network exposure belongs to `linux-networking`.
- Secret and key rotation belongs to `security-secrets`.
- Incident response and containment belong to `reliability-incident-response` with `security`.
- Cloud image and fleet patch policy belong to `cloud` (planned) or `devops-infrastructure`.

## Sources

Opened 2026-12-08.

- `auditctl(8)`, man-pages: rule syntax, status and performance notes. https://man7.org/linux/man-pages/man8/auditctl.8.html
- Linux audit documentation: audit subsystem rules and record types. https://github.com/linux-audit/audit-documentation
- `systemd.exec(5)`, systemd manual: service confinement and filesystem controls. https://man7.org/linux/man-pages/man5/systemd.exec.5.html
- SELinux, Linux kernel documentation (tree reported 7.4.0-rc6): enforcement and denials. https://docs.kernel.org/admin-guide/LSM/SELinux.html
- AppArmor, Ubuntu Server documentation: profile state and denial inspection. https://documentation.ubuntu.com/server/how-to/security/apparmor/
- Debian security information: advisories and release support. https://www.debian.org/security/
- Ubuntu security: advisories and support status. https://ubuntu.com/security

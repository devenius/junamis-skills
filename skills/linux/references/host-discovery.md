# Host discovery

## When to load this reference

Load this when you are opening a host you have not operated before, when a fleet review needs a repeatable inventory, or when a symptom could belong to more than one layer. It produces the facts that later decisions depend on; it does not change the host.

## 1. Discovery rules

1. **Inspect, do not infer.** One read-only command or file beats an assumption from the image name, the neighbouring host or last year's runbook.
2. **Record provenance.** For each fact, note the command or file, the host, the user and the time. An unrecorded fact becomes a rumour.
3. **Prefer effective state to declared state.** A package installed is not a service enabled; a config file present is not the config loaded. Use `systemctl show`, `sshd -T`, `findmnt` and the package manager's own query.
4. **Name the environment.** Production, staging, preview, container, VM and cloud instance are different claims.
5. **Stop at read-only.** Discovery does not install agents, edit files, restart units or run a "quick fix" to see what happens.

## 2. Inventory fields

| Field | Why it matters | Example evidence |
|---|---|---|
| Host identity | Distinguishes hosts and environments | `hostname`, `hostnamectl`, cloud instance ID |
| Owner and role | Determines expected services and change window | Owner record, service catalogue |
| Distribution and release | Package manager, defaults, support window | `/etc/os-release` |
| Support status | End-of-life is a risk, not a detail | Vendor release page for the detected release |
| Kernel | Modules, cgroup, security features, livepatch | `uname -r`, `uname -m` |
| Virtualisation | Physical, VM, container, cloud; affects boot and recovery | `systemd-detect-virt`, DMI product name |
| Init and service model | systemd units versus SysV/OpenRC/runit | `ps -p 1 -o comm=`, `readlink /proc/1/exe` |
| Package source | Trust, pinning, third-party repos | Repository files, `apt-cache policy`/`dnf repolist` |
| Filesystem layout | Separate volumes, mount options, pressure domains | `findmnt --real`, `df -hT`, `df -i` |
| Access path | Whether a change can lock you out | Console/serial, SSH, sudo policy owner |
| Network position | Host-local versus cross-host fault | `ip -brief addr`, `ip route`, `ss -lntup` |
| Observability | Whether the next incident will be visible | journald storage, agent, dashboards |
| Backup and restore | Whether data loss is recoverable | Backup policy, last restore evidence |

## 3. Command map

| Area | Read-only commands | What to note |
|---|---|---|
| OS | `cat /etc/os-release`, `hostnamectl` | ID, version, codename; `hostnamectl` exists only with systemd. |
| Kernel | `uname -r`, `uname -m`, `lsmod` | Distribution suffix after `-` means a vendor kernel; not upstream stable. |
| Platform | `systemd-detect-virt`, `cat /sys/class/dmi/id/product_name` | `none`, `kvm`, `vmware`, `microsoft`, container type. |
| Init | `ps -p 1 -o pid,comm,args`, `systemctl --version` | PID 1 identity; systemd version if present. |
| Cgroups | `stat -fc %T /sys/fs/cgroup`, `cat /proc/self/cgroup` | `cgroup2fs`; delegated subtree in a container. |
| Packages | `command -v apt-get dnf yum zypper apk pacman`; `dpkg-query -W`/`rpm -qa`/`apk info` | Manager, database health, manual installs. |
| Repositories | `/etc/apt/sources.list*`, `/etc/yum.repos.d/`, `/etc/zypp/repos.d/`, `/etc/apk/repositories` | Third-party and unpinned sources. |
| Boot | `ls /boot`, `cat /proc/cmdline`, `bootctl status` where installed | Kernels present, command line, bootloader. |
| Filesystems | `findmnt --real`, `df -hT`, `df -i`, `lsblk` | Separate `/var`, `/var/log`, `/tmp`, data; `ro`, `noexec`, `nosuid`. |
| CPU/memory | `nproc`, `free -h`, `cat /proc/pressure/cpu`, `/proc/pressure/memory` | Capacity and current pressure, not just totals. |
| Access | `getent passwd`, `getent group`, `sudo -l` for the current account | Local accounts, service accounts, sudo source. |
| Services | `systemctl --failed`, `systemctl list-units --type=service`, `systemctl list-timers --all` | Failed units, unexpected listeners, scheduled work. |
| Network | `ip -brief addr`, `ip route`, `ss -lntup`, `cat /etc/resolv.conf` | Bind addresses, default route, resolver ownership. |
| Logs | `journalctl --disk-usage`, `journalctl -b -p err`, `timedatectl` | Persistence, recent errors, clock sync. |
| Security | `getenforce`/`sestatus`, `aa-status`, `auditctl -s` where present | LSM mode, audit state; defer policy to `linux-security`. |
| Updates | `/var/run/reboot-required` (Debian-family), `needs-restarting -r` (RHEL-family) where present | Pending reboot; confirm the marker actually exists. |

Commands differ across distributions. If a command is absent, record the absence rather than substituting a different tool's output silently.

## 4. Role classification

| Role | Signals | Baseline emphasis |
|---|---|---|
| General server | One owner, a small set of services | Access, patching, logs, backup |
| Bastion | Public ingress, minimal workload | Access policy, audit, service minimisation |
| Container host | Container runtime, many cgroups, overlay mounts | Kernel/cgroup version, disk and inode headroom, runtime ownership |
| Database host | Large data volume, memory pressure, replication | Storage, backup/restore, stable kernel, time sync |
| Build runner | Bursty CPU/IO, toolchains, ephemeral workspaces | Reproducibility, isolation, credential scope |
| Appliance | Image-based or immutable root, vendor updates | Recovery image, update path, no ad-hoc edits |

A host can hold two roles; state both and name which one owns the current change.

## 5. Evidence capture template

```text
Host / environment:
Collected by / at:
Distribution / release / support status:
Kernel / architecture / virtualisation:
Init / systemd version / cgroup layout:
Role / owner / expected services:
Filesystem layout / free space / free inodes:
Access path (console, SSH, sudo owner):
Network position (addresses, routes, listeners, resolver):
Observability (journald storage, agent, alerts):
Backup and last verified restore:
Current symptom and first observed time:
Commands run and outputs retained:
Assumptions and unverified items:
```

## 6. Common discovery traps

- **Image name is not release.** A "Ubuntu 24.04" image may have been upgraded in place; read `os-release`.
- **Distribution kernel is not upstream.** `uname -r` suffix indicates vendor backports; upstream release notes may not describe the installed kernel.
- **Container is not a host.** PID 1 may not be systemd, `/sys/fs/cgroup` may be a delegated subtree, and `systemctl` may be absent. Do not apply host boot or kernel advice inside a container.
- **Declared config is not effective config.** Drop-ins, includes, environment files and generators can override the file you read.
- **Free space is not free inodes.** A filesystem can be full at 1% data use.
- **A listener is not a working service.** Confirm the bind address, protocol and an application-level response.
- **A backup job is not a restore.** Record the last verified restore or mark it unknown.

## Sources

Opened 2026-12-08.

- systemd 262, `systemd.unit(5)` and `systemd-analyze(1)` (unit paths, `cat-config`, `unit-paths`): https://www.freedesktop.org/software/systemd/man/latest/
- Linux kernel documentation, *Control Group v2* (build 7.4.0-rc6): https://docs.kernel.org/admin-guide/cgroup-v2.html
- Debian, *Debian Releases* (stable 13.8, 2026-11-21): https://www.debian.org/releases/
- Canonical, *Ubuntu release cycle* (2026): https://ubuntu.com/about/release-cycle
- Alpine Linux, *Release Branches* (v3.25, 2026-12-03): https://alpinelinux.org/releases/
- kernel.org, *Active kernel releases* (2026-12-01): https://www.kernel.org/releases.html

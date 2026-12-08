# Source selection

## When to load this reference

Load this when a claim depends on a systemd version, a cgroup layout, a kernel feature or a distribution default, or when you need to record where a directive, limit or exit-code mapping came from. It is a selection guide; the skill's `## Sources` lists what was opened.

## 1. Pick the source by question

| Question | First source | Check against |
|---|---|---|
| Does this directive exist here? | `systemd.directives(7)` and the owning man page for the installed version | `systemctl --version`, `systemd-analyze` |
| What is the default value? | The man page's own default statement for that version | `systemctl show`, `systemd-analyze cat-config` |
| What does this `Result=` or exit code mean? | `systemd.service(5)` and `systemd-analyze exit-status` | The unit's `Result`/`ExecMainStatus` |
| How does cgroup v2 account memory? | Kernel `cgroup-v2` documentation | `memory.current`, `memory.stat`, `memory.events` on the host |
| What does this capability allow? | `capabilities(7)` | `CapabilityBoundingSet=`, `/proc/<pid>/status` |
| What does this process state mean? | `proc_pid_status(5)`, `ps(1)` | `/proc/<pid>/status` |
| How does rotation behave? | `logrotate(8)` for the installed package | `logrotate -d`, state file |
| Is this a distribution default or upstream? | Vendor administration guide for the release | Package conffiles and `systemd-analyze cat-config` |

## 2. Version-dependent directives observed

The 2026-12-08 systemd 262 manual pages annotate additions. Examples relevant to this skill:

| Directive / feature | Added (per the opened pages) | Implication |
|---|---|---|
| `ExitType=` | 250 | Do not use on older hosts. |
| `RestartMode=` | 254 | Availability depends on the installed systemd. |
| `RestartSteps=`, `RestartMaxDelaySec=` | 254 | Exponential restart backoff is not universal. |
| `RestartRandomizedDelaySec=` | 262 | Newest hosts only; verify before recommending. |
| `ExecReloadPost=` | 259 | Not available on older releases. |
| `systemd-analyze security --offline` | 250 | Older hosts need online analysis or manual review. |
| `ProtectProc=`, `ProcSubset=` | 247 | Kernel support also required. |
| `DynamicUser=` | 232 | Older hosts may lack the full implied sandbox. |
| `Type=notify-reload` | verify on the host | Not assumed; check the installed manual. |

The authoring reference recorded systemd stable 262.2. A distribution may ship an older systemd with backports; the host's `systemctl --version` and its own man pages win.

## 3. Distribution and kernel differences

- **systemd:** unit load paths, journald defaults, `DefaultLimit*`, start-limit defaults and available directives vary. Read `systemd-analyze cat-config` and `systemctl show`, not a blog.
- **Kernel:** cgroup v2 availability, PSI, `memory.high`, `pids`, `io` and `ProtectProc` support depend on the kernel and its configuration. Vendor kernels carry backports.
- **Distribution:** service names, default units, logrotate packaging, `sudo` defaults, SELinux/AppArmor policy and `LimitNOFILE` defaults differ. Use the vendor guide for the detected release.
- **Containers:** PID 1, cgroup delegation and `/sys/fs/cgroup` visibility differ from a host. Do not apply host boot or manager advice inside a container.

## 4. Verification checklist

- [ ] The manual page matches the installed `systemctl --version` (or the nearest older release).
- [ ] The directive appears in `systemd-analyze cat-config`/`systemctl show` output.
- [ ] The kernel feature is present (`stat -fc %T /sys/fs/cgroup`, `/proc/pressure`, cgroup files).
- [ ] The distribution's default was checked, not only the upstream default.
- [ ] The exit code or `Result` was decoded with the host's tooling.
- [ ] The retrieval date and URL are recorded.
- [ ] A limit or default is not quoted from another host or another distribution.

## 5. Sources not reviewed here

- **Red Hat product documentation** (`docs.redhat.com`) returned HTTP 403 from this environment on 2026-12-08. It was not reviewed; consult the detected RHEL major version's systemd guide where accessible.
- **Distribution security advisories** were not queried per host. Query the vendor feed before a vulnerability or patch-level claim.
- **SELinux/AppArmor policy documentation** was not opened. Denials should be routed to `linux-security` with the audit record.

## 6. Recording the source

```text
Claim:
Manual / page and version:
Installed version checked by:
Effective value observed (command/output):
Distribution override:
Retrieved:
Remaining uncertainty:
```

If the installed version could not be checked, mark the claim `version-dependent` rather than presenting it as verified.

## Sources

Opened 2026-12-08.

- systemd 262 manual pages (`systemd.service`, `systemd.exec`, `systemd.unit`, `systemd.resource-control`, `systemd.timer`, `journald.conf`, `systemd-analyze`): https://www.freedesktop.org/software/systemd/man/latest/
- Linux kernel documentation, *Control Group v2* (7.4.0-rc6 build): https://docs.kernel.org/admin-guide/cgroup-v2.html
- Linux man-pages 6.19 (`capabilities(7)`, `proc_pid_status(5)`): https://man7.org/linux/man-pages/
- logrotate 3.22.0, `logrotate(8)`: https://man7.org/linux/man-pages/man8/logrotate.8.html
- systemd project documentation index (2026): https://systemd.io/
- Debian, *Debian Releases* (2026-11-21): https://www.debian.org/releases/
- Canonical, *Ubuntu release cycle* (2026): https://ubuntu.com/about/release-cycle

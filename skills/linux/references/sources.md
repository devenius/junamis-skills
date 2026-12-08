# Source selection

## When to load this reference

Load this when you need to justify a version-specific claim, choose between upstream and vendor documentation, or record where a fact came from. It is a selection guide, not a replacement for the skill's `## Sources`; open the page for the detected version before quoting a default, flag or directive.

## 1. Pick the source by question

| Question | First source | Why |
|---|---|---|
| What release is this, and is it supported? | The vendor's release/lifecycle page for the detected product | Upstream version numbers do not imply vendor support dates. |
| What does this exact distribution ship? | Vendor administration guide and package metadata for the release | Backports and patches change defaults. |
| What does this systemd directive do? | `systemd.directives(7)` to locate it, then the owning man page for the installed version | A directive may be added, deprecated or changed after the installed release. |
| What is the kernel behaviour? | `docs.kernel.org` for the subsystem, checked against the installed kernel version | Kernel documentation tracks a development build, not your vendor kernel. |
| What does this syscall, file format or capability mean? | `man7.org` man-pages for the installed or nearest release | Interface documentation is more stable than distribution defaults. |
| How does log rotation behave? | `logrotate(8)` from the installed package | Options such as `copytruncate` and `su` have precise semantics. |
| What changed recently, and is it a regression? | Vendor security advisories and release notes; upstream release notes as secondary | Advisories name the fixed version and the affected product. |
| Is this a known vulnerability? | Vendor advisory feed for the distribution, then the CVE record | Do not infer a CVE from a version string alone. |

## 2. Source hierarchy

1. **Vendor documentation for the detected release.** Authoritative for defaults, supported features and lifecycle.
2. **Upstream primary documentation** (systemd manual, kernel docs, man-pages, project docs). Authoritative for interface semantics, but not for what your vendor shipped.
3. **Vendor advisories and release notes.** Authoritative for fixed versions and mitigations.
4. **Upstream release notes and commit history.** Useful context; confirm applicability to the installed version.
5. **Secondary guides and community wikis.** Use for orientation only; verify every command against a primary source.

Never present a secondary guide as the authority for a default or a security claim.

## 3. Version anchors and what they mean

| Source | Version observed on 2026-12-08 | Use |
|---|---|---|
| systemd manual | 262 (pages served as "systemd 262") | Directive semantics; the authoring reference recorded stable 262.2. |
| Kernel documentation | 7.4.0-rc6 build | Subsystem behaviour; the authoring reference recorded stable 7.3.8 and longterm 6.18.67. |
| Linux man-pages | 6.19 | Syscall, file format and capability interfaces. |
| logrotate manual | 3.22.0 | Rotation configuration and state behaviour. |
| Debian | Stable 13.8 (2026-11-21) | Release and support windows. |
| Ubuntu | 26.04 LTS and 26.10 listed; 26.10 released 2026-10 | Release cadence and support windows. |
| Alpine | v3.25 branch (2026-12-03) | Branch support model. |
| SUSE | SUSE Linux Enterprise 16.1 listed | Product documentation entry point. |
| kernel.org releases | Page dated 2026-12-01; longterm 6.18, 6.12, 6.6, 6.1 | Cadence and distribution-kernel distinction. |

An anchor is a discovery target, not an assumption. `uname -r` with a suffix after `-` is a vendor kernel; `systemctl --version` is the installed systemd; the vendor's lifecycle page decides support.

## 4. Verification checklist for a source

- [ ] The page is for the detected product and release, not "latest" by default.
- [ ] The page date or manual version is visible.
- [ ] The directive, flag or default exists in the installed version; check `--help`, the man page or `systemd-analyze`.
- [ ] The claim is about behaviour, not a benchmark number copied from another environment.
- [ ] The retrieval date is recorded with the URL.
- [ ] A vendor advisory claim names the fixed version and the affected package.
- [ ] A command from a secondary source was read before running and matches the installed tool.

## 5. Sources not reviewed here

- **Red Hat product documentation** (`docs.redhat.com`) returned HTTP 403 from this environment on 2026-12-08. It was not reviewed; use the detected RHEL major version's guide in an environment with access.
- **Distribution security advisories** were not queried for a specific host. Query the vendor feed for the installed release before making a vulnerability claim.
- **OpenSSH, nftables, firewalld, LVM, mdadm and filesystem tool documentation** were not opened for this family entry point. They are required for the corresponding child skills and for any version-specific claim about those tools.

## 6. Recording the source in a report

```text
Claim:
Source (title, version/date, URL):
Retrieved:
Applies to (distribution/release/kernel/systemd):
Checked against installed version by:
Remaining uncertainty:
```

If the installed version could not be checked, mark the claim `version-dependent` and do not present it as verified.

## Sources

Opened 2026-12-08.

- systemd 262 manual index and release pages: https://www.freedesktop.org/software/systemd/man/latest/
- systemd project documentation index (2026): https://systemd.io/
- Linux kernel documentation, *Control Group v2* (7.4.0-rc6 build): https://docs.kernel.org/admin-guide/cgroup-v2.html
- Linux man-pages 6.19 (`capabilities(7)`, `proc_pid_status(5)`): https://man7.org/linux/man-pages/
- logrotate 3.22.0, `logrotate(8)`: https://man7.org/linux/man-pages/man8/logrotate.8.html
- kernel.org, *Active kernel releases* (2026-12-01): https://www.kernel.org/releases.html
- Debian, *Debian Releases* (2026-11-21): https://www.debian.org/releases/
- Canonical, *Ubuntu release cycle* (2026): https://ubuntu.com/about/release-cycle
- Alpine Linux, *Release Branches* (2026-12-03): https://alpinelinux.org/releases/
- SUSE documentation index (SUSE Linux Enterprise 16.1): https://documentation.suse.com/

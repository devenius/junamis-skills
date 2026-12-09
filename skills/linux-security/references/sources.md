# Source selection for Linux host security

## When to load this reference

Load when you need the authoritative source for an SSH, sudo, PAM, capability, security-module or patch claim, or when writing a report that must distinguish verified behaviour from a distribution default. It is a selection guide, not a duplicate of the skill's source list.

## Selection order

1. The installed manual page and the effective configuration on the host (`sshd -T`, `sudo -l`, `man 5 sudoers`).
2. Upstream project documentation for the detected release (OpenSSH, sudo, Linux-PAM, systemd, SELinux, AppArmor, audit).
3. The distribution's security guide and lifecycle page for that release — defaults, support status, package names.
4. The vendor advisory or CVE record for a specific vulnerability, matched to the installed version.
5. A benchmark or external checklist only as a control list to verify against the release; never run an unreviewed script.

## Which source answers which question

| Question | Primary source | Do not rely on |
|---|---|---|
| sshd directive meaning and default | `sshd_config(5)` for the installed OpenSSH; `sshd -T` | A blog's recommended config |
| Effective policy after includes and `Match` | `sshd -T` on the host | Reading one file |
| Key type, fingerprint, certificate | `ssh-keygen(1)` and the installed OpenSSH release notes | Assuming an algorithm is enabled |
| Host-key trust | OpenSSH known-hosts behaviour and out-of-band fingerprint verification | Disabling verification |
| sudo syntax and command restrictions | `sudoers(5)`, `visudo(8)`, `sudo -l` | A copied `NOPASSWD` line |
| PAM stack behaviour | `PAM(8)` and the distribution's `/etc/pam.d/` files | Assuming all services share one stack |
| Capability semantics | `capabilities(7)` for the installed kernel | Assuming root is the only privilege |
| Service confinement directives | `systemd.exec(5)` for the installed systemd | Directives from a newer release |
| SELinux behaviour | Kernel SELinux docs and distribution policy guide | Setting permissive to "test" |
| AppArmor behaviour | Distribution AppArmor documentation and `aa-status` | Assuming profiles are loaded |
| Audit rule syntax | `auditctl(8)` and audit documentation | Auditing everything without cost analysis |
| Patch status | Package manager security listing and vendor advisory | A package version alone |
| Support status | Distribution lifecycle page | Assuming a release is supported |
| Ban chain placement | `iptables -S` / `nft list ruleset` on the host plus Docker's firewall documentation | Assuming an `INPUT` ban covers published container ports |
| Ban-engine configuration | The installed `jail.conf`/action file or bouncer YAML, and CrowdSec/Fail2ban docs for that release | A copied jail snippet |
| Firewall backend | `iptables -V` (shows `nf_tables` when nft-backed) and the Docker daemon's firewall setting | Mixing `iptables-legacy` and `iptables-nft` output |

## Version boundaries to record

| Component | Record | Why it changes the advice |
|---|---|---|
| Distribution and release | `/etc/os-release` | Defaults, PAM stack, support and package names |
| Kernel | `uname -r` | Capabilities, LSM, audit behaviour |
| OpenSSH | `ssh -V`, `sshd -V` | Directives, algorithms, certificate features |
| sudo | `sudo -V` | Policy options and logging |
| Linux-PAM | package version | Module availability and behaviour |
| systemd | `systemctl --version` | Sandboxing directives and `systemd-analyze security` |
| SELinux policy | `sestatus`, policy package version | Modes, booleans and policy interfaces |
| AppArmor | `aa-status`, package version | Profile modes and tooling |
| audit | `auditctl -v` | Rule syntax and features |
| Package manager | `apt`, `dnf` or `zypper` version | Security update query syntax |

## Claim discipline

- **Verified:** the command ran on the named host and the output is recorded; access was tested from a separate session.
- **Documented:** the installed manual or vendor page states the behaviour; cite page and retrieval date.
- **Inferred:** expected but not observed; say what would confirm it.
- **Unknown:** not inspected; do not fill the gap with a default.

Security claims are consequential: an inferred `PermitRootLogin` value or an assumed PAM behaviour can cause a lockout or a false assurance. Prefer one read-only command over a confident guess.

## Retrieval register

Pages below were opened on 2026-12-08 during authoring. The register records what each page supports.

| Source | Supports | Note |
|---|---|---|
| OpenSSH release notes | Current release 10.6p2, dated 2026-11-05 | Verify the host build |
| `sshd_config(5)` at man.openbsd.org | Directives, defaults, `Match`, forwarding | Online OpenBSD manual |
| `ssh-keygen(1)` at man.openbsd.org | Keys, fingerprints, known-hosts, certificates | Online OpenBSD manual |
| `sudoers(5)` at sudo.ws | Policy format and command restrictions | Verify installed sudo |
| `visudo(8)` at man7.org | Syntax validation | Rendering 2026-09-09 |
| `PAM(8)` at man7.org | Stack model and module types | Verify Linux-PAM version |
| `capabilities(7)` at man7.org | Capability sets and semantics | Verify kernel |
| `systemd.exec(5)` at man7.org | Service confinement directives | Verify systemd version |
| SELinux kernel docs | Enforcement and policy model | Tree reported 7.4.0-rc6 |
| Ubuntu AppArmor docs | Profile modes and denials | Distribution-specific |
| audit documentation and `auditctl(8)` | Audit rules and records | Verify audit version |
| Debian security, Ubuntu security | Advisories and support status | Living pages |
| CrowdSec firewall bouncer docs | `iptables_chains`, `DOCKER-USER`, nftables modes, allowlists | CrowdSec engine 1.8.3 (2026-12-07); bouncer is a separate package |
| Fail2ban repository and jail/action files | `ignoreip`, `chain`, `banaction`, unban commands | Fail2ban 1.1.1 (2026-08-15) |
| Docker, "Docker with iptables" | `DOCKER-USER` ordering and DNAT for published ports | Fetched 2026-12-09 |
| nftables wiki, `nft(8)`, `iptables-extensions(8)` | Hooks, priorities, sets, element timeouts | Living docs; verify kernel |

The kernel documentation tree reported 7.4.0-rc6 at retrieval while the reference anchor is stable 7.3.8. The OpenSSH anchor is 10.6p2 (2026-11-05). Distribution backports can differ; verify the installed build.

## What was not verified

- No SSH configuration was changed or reloaded; no login test was executed.
- No sudo rule was applied; no privilege test was run against a live host.
- No PAM, SELinux, AppArmor or audit policy was modified.
- No package was installed, upgraded or rolled back; no reboot was performed.
- No benchmark score or compliance certification was produced.

## Sources

Opened 2026-12-08.

- OpenSSH release notes (10.6p2, 2026-11-05): https://www.openssh.com/releasenotes.html
- `sshd_config(5)`: https://man.openbsd.org/sshd_config
- `ssh-keygen(1)`: https://man.openbsd.org/ssh-keygen
- `sudoers(5)`: https://www.sudo.ws/docs/man/sudoers.man/
- `visudo(8)`: https://man7.org/linux/man-pages/man8/visudo.8.html
- `PAM(8)`: https://man7.org/linux/man-pages/man8/pam.8.html
- `capabilities(7)`: https://man7.org/linux/man-pages/man7/capabilities.7.html
- `systemd.exec(5)`: https://man7.org/linux/man-pages/man5/systemd.exec.5.html
- SELinux kernel docs: https://docs.kernel.org/admin-guide/LSM/SELinux.html
- Ubuntu AppArmor docs: https://documentation.ubuntu.com/server/how-to/security/apparmor/
- Linux audit documentation: https://github.com/linux-audit/audit-documentation
- `auditctl(8)`: https://man7.org/linux/man-pages/man8/auditctl.8.html
- Debian security: https://www.debian.org/security/
- Ubuntu security: https://ubuntu.com/security
- CrowdSec firewall bouncer (engine 1.8.3, 2026-12-07): https://docs.crowdsec.net/u/bouncers/firewall/
- CrowdSec allowlists: https://docs.crowdsec.net/docs/local_api/centralized_allowlists/
- Fail2ban 1.1.1 (2026-08-15): https://github.com/fail2ban/fail2ban
- Docker, "Docker with iptables" (fetched 2026-12-09): https://docs.docker.com/engine/network/firewall-iptables/
- nftables wiki: https://wiki.nftables.org/

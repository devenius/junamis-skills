---
name: linux-security
description: "Harden and review a Linux host without lockout: sshd and client policy, host and user keys, certificates, sudo, service accounts, PAM basics, patch posture, SELinux/AppArmor, filesystem isolation and emergency access. Use when restricting SSH or sudo, reducing a service's privilege, reviewing patch or security-module state, or recovering from an access change that went wrong."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: linux
  category: infrastructure-devops
  kind: capability
---

# Linux host security

## Purpose and activation

Reduce what an account, key or service can reach on one host, and prove the allowed path still works before the old path is removed. The deliverable is a named access invariant, a least-privilege change in a reviewable drop-in, validated syntax and effective policy, parallel-session tests for allowed and denied access, patch and security-module posture, and a tested emergency path.

Activate this skill when:

- sshd must move to key-only access, restrict users or groups, or disable root login.
- Host or user keys, certificates, `authorized_keys` restrictions or known-hosts trust are in question.
- Sudo rules must let an operations team restart services without reading application secrets.
- A service runs as root or with unnecessary capabilities and needs a least-privilege account.
- Patch level, unsupported releases, SUID files, world-writable paths or security-module state must be reviewed.
- SELinux or AppArmor denials block a service and someone proposes disabling enforcement.
- A ban engine (CrowdSec, Fail2ban) or firewall rule may lock out administration, or a ban is not blocking the traffic it should.
- Access was lost after a change, or the emergency path has never been tested.

## When not to use

- **Application login, sessions, OAuth, MFA or authorization policy.** Use `authentication` and its children; this skill covers host login only.
- **Cloud IAM roles, instance identity or provider access policy.** Use `cloud` or `security-auditing` for evidence.
- **A firewall rule or listening-port exposure.** Use `linux-networking`; this skill consumes the result.
- **Intrusion-detection policy, scenarios, bouncers or allowlists.** Use `security-intrusion-prevention`; this skill covers the host enforcement path and lockout safety.
- **Container capabilities, seccomp or runtime isolation.** Use `docker-security`; this skill covers the host boundary.
- **A full penetration test, exploitation or red-team engagement.** Out of scope; use authorised testing with rules of engagement.
- **Secret storage, rotation or leak response.** Use `security-secrets`; this skill avoids exposing values but does not own the lifecycle.
- **A unit that will not start or a file ownership problem.** Use `linux-system`.
- **Disk encryption, LUKS keys or backup of host configuration.** Use `linux-storage` for the storage mechanics.
- **A compliance certification or benchmark score.** Out of scope; map controls to the requirement with the auditor.

## Project discovery

Record before proposing a control. Never print private keys, passwords or tokens.

| Area | Collect |
|---|---|
| Host | Distribution and release, kernel, init system, virtualization, role and data sensitivity. |
| Versions | `ssh -V`, `sshd -V`, `sudo -V`, `pam` package version, `getenforce`/`sestatus`, `aa-status`, `auditctl -v`, package manager version. |
| SSH server | Effective config via `sshd -T`, files and drop-ins, listen addresses and ports, authentication methods, `AllowUsers`/`AllowGroups`, `Match` blocks. |
| SSH clients | User and system `ssh_config`, known-hosts policy, agent forwarding, proxy/jump configuration, certificate authorities. |
| Accounts | Login versus service accounts, shells, locked passwords, UID/GID, groups, sudo policy, password aging. |
| Privilege | `sudo -l` per user, `sudoers` and drop-ins, SUID/SGID inventory, capabilities, `NoNewPrivileges`, service users. |
| Authentication | PAM stack, MFA modules, lockout policy, SSSD/LDAP integration, emergency local account. |
| Patch posture | Package sources, pending security updates, kernel and firmware state, reboot-required flag, EOL status. |
| Security modules | SELinux mode and policy, AppArmor profiles, recent denials, audit rules. |
| Filesystem | Mount options, world-writable paths, home and temporary isolation, read-only paths. |
| Ban enforcement | `iptables -V` backend, nftables hooks, Docker `DOCKER-USER` or forward-hook rules, ban-engine jails/bouncers, active decisions, allowlists, boot ordering. |
| Access invariant | Current session, a second session, console/serial, automation account, break-glass procedure and who approves. |
| Acceptance | The allowed and denied actions that must be proven, and the owner who accepts residual risk. |

If the effective configuration cannot be read, say so and do not infer it from a file that may be overridden.

## Workflow

1. **Establish the access invariant.** Name every path that must remain usable: current session, second session, console or serial, automation, break-glass. Do not change access until the fallback is confirmed.
2. **Record the effective state.** Use `sshd -T` rather than reading files alone; include drop-ins and `Match` blocks. Record sudo policy per user and the security-module mode.
3. **Map privilege.** List who can become root and through which path, what each service account can read or write, and where shared accounts, wildcard sudo rules or unowned SUID binaries exist.
4. **Choose the narrow control.** Prefer a specific `Match` block, group, sudo command or capability over a global setting. Separate interactive administration from service execution.
5. **Draft a reviewable change.** Use a drop-in or version-controlled file, preserve comments and existing conventions, and never paste private keys or passwords into a plan or report.
6. **Validate before reload.** Run `sshd -t`, `visudo -c`, `systemd-analyze verify` for related units and the security module's check command. Read the effective output, not just the file.
7. **Test in parallel.** Keep the old session open. Open a second session under the new policy; test the allowed user, a denied user, the automation account and the emergency path.
8. **Apply in a window.** The user reloads rather than restarts where possible, with a timed rollback and console access. Do not close the proven-old session until the new one is verified.
9. **Verify posture.** Confirm key-only access where intended, denied users are denied, sudo behaves as designed, modules are enforcing where intended, patches are applied, and no new denials appear.
10. **Record and hand off.** Save the previous configuration, diff, validation output, access-test evidence, patch state, rollback and every unverified control.

### Access decision table

| Goal | Prefer | Avoid |
|---|---|---|
| Restrict interactive login | `AllowGroups` for an admin group | Per-user `AllowUsers` lists that drift |
| Protect a service | Dedicated service account, no shell, minimal capabilities | Running as root with a broad sudo rule |
| Delegate one operation | Specific sudo command with fixed arguments | `NOPASSWD: ALL` or wildcard commands |
| Enforce key-only auth | `AuthenticationMethods publickey`, tested key | Disabling passwords before any key is proven |
| Automate access | Short-lived certificate or scoped key with restrictions | Shared long-lived key with agent forwarding |
| Emergency access | Local break-glass account, console, sealed credential | Relying on the same SSO path as normal login |

## Correctness, security, performance and operations

**Correctness**

- `sshd -T` prints the effective configuration after includes and defaults; a correct-looking file can be overridden by a drop-in or a later `Match`.
- `sshd -t` validates syntax only. It does not prove the key, PAM stack or account state allows login.
- `visudo -c` validates sudoers syntax; it does not prove a command cannot be abused through a writable script or environment variable.
- A denied login can come from key rejection, sshd policy, PAM, account lock, LSM, network reachability or resource limits. Separate them with client verbosity and server logs before changing policy.
- A security-module denial is evidence, not an obstacle. Fix the label or profile; do not switch to permissive to pass a test.

**Security**

- Least privilege: one account per purpose, narrow sudo commands, minimal capabilities, no shared root.
- Key-only is stronger only when keys are protected, rotated and tied to the right user. A world-readable private key is worse than a strong password.
- `authorized_keys` restrictions are only as strong as the command they run and the files the user can write.
- Never weaken authentication, TLS, PAM or an LSM to make a check pass. Never disable a control "temporarily" without an owner, expiry and compensating control.
- Patch and vulnerability posture is evidence-based: identify the package, version, advisory and reachability; do not invent CVE numbers or severity.
- Host hardening does not replace application authorization or network segmentation.

**Performance**

- SSH handshake and key verification cost matters at high connection rates; prefer connection reuse or certificates over weakening cryptography.
- Strict controls can add operational time. Do not trade a security control for an unmeasured speed claim.
- Patch reboots and live-patching have availability costs; plan windows and verify the service after.
- Audit rules and verbose logging consume disk and CPU; scope them to the events that matter and rotate logs.

**Operations**

- Keep a second session and console path for every access-affecting change; the only session is never the test.
- Change one control at a time so a failure has a single cause.
- Record the previous file and the exact rollback command before applying.
- Test the emergency path on a schedule, not during an incident.
- Maintain patch windows, reboot policy and an inventory of end-of-life hosts.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| SSH lockout | Password disabled before a key was proven, or `AllowUsers` excludes the operator | Use console/serial or the still-open session, restore the previous config, reload, then re-test the key first. |
| Host-key trust failure | Automation rejects the host after a key change | Distribute the new host key through a trusted channel, update known-hosts, and verify fingerprints out of band. |
| Sudo escalation | A wildcard command, editable script or environment variable yields root | Review the full command path and writable dependencies; replace with a specific command or wrapper. |
| `authorized_keys` bypass | `command=` invokes a shell, or forwarding is unrestricted | Test what the key can actually do; restrict forwarding and force an absolute command. |
| Module denial | Service fails under enforcing mode | Read the AVC/AppArmor denial, fix the label or profile, keep enforcement. |
| Patch outage | Kernel or library update breaks a dependency or requires reboot | Stage the update, verify the service, schedule the reboot, keep a rollback. |
| SUID or world-writable drift | Unexpected privilege path appears | Inventory, attribute to a package or owner, remediate, and monitor for recurrence. |
| Credential exposure | Private key or password in a home directory, history, unit or log | Revoke and rotate first, remove the value, report location and type only. |
| Emergency path rot | Break-glass account or console was never tested | Test on a schedule and record the result; fix before the next change. |
| Ban-engine lockout | Your own address is banned, or a ban shows but traffic still passes | Recover through console or a second path, unban, allowlist the management range, and place the rule in the chain the traffic uses. |
| Compliance theatre | Controls documented but not effective | Test the allowed and denied path; record evidence, not intent. |

When blocked, state what could not be inspected, the risk that remains, and the access or approval needed. Never report a remote change as applied without the command output.

## Verification and completion criteria

- Distribution, SSH, sudo and security-module versions are recorded.
- The access invariant and fallback are confirmed before any change.
- `sshd -t` and `sshd -T` (or the detected equivalent) were run and the effective policy recorded.
- `visudo -c` passed, and the sudo command path and writable dependencies were reviewed.
- Allowed and denied access were tested in parallel sessions, including the emergency path.
- Least-privilege service accounts, capabilities and filesystem views are documented.
- Patch and security-module posture is recorded with evidence, including reboot-required state.
- No secret value appears in the report; exposed credentials were rotated.
- Rollback is written and the old session remained open until the new path was proven.
- No remote access change was executed by the agent; the user applied it with approval.

Complete when the requester can answer: who can become root and how, what proves the new path works, what proves the old path is closed, how to recover access, and which controls remain unverified.

## Related first-party skills

- `linux` — parent host context and child selection.
- `linux-system` — unit users, permissions, service lifecycle and journal evidence.
- `linux-networking` — firewall and listening-service exposure that affects access.
- `linux-storage` — encrypted volumes, key material at rest and backup of access configuration.
- `security`, `security-auditing` — threat framing, control review and evidence standards.
- `security-intrusion-prevention` — CrowdSec/Fail2ban policy, bouncers, allowlists and false-positive review; this skill owns the host chain and lockout path.
- `security-secrets` — key storage, rotation and exposure response.
- `security-supply-chain` — package provenance and dependency trust for patch sources.
- `authentication`, `authentication-authorization` — application identity and authorization, not host login.
- `devops`, `devops-deployment`, `devops-environments` — change windows, environment context and rollback expectations.
- `devops-infrastructure` — host provisioning and access policy as code, where in scope.
- `observability` — authentication events, audit logs and alerting.
- `reliability`, `reliability-incident-response` — access loss during an incident and emergency recovery.
- `docker-security` — container privilege and isolation when the workload is containerized.
- `networking` — bastion, VPN and segmentation design around host access.
- `cloud` — cloud IAM and provider-specific access paths.
- `kubernetes` — cluster access policy; not host sshd/sudo procedure.

Load only the skill that owns the control. Host SSH hardening normally needs this skill alone, plus `security-secrets` only if key material changes; add `security-intrusion-prevention` when a ban engine is in scope.

## External recommendations

None. Host defaults, PAM stacks, security-module policy and package tooling differ by distribution and release, and a generic hardening script can lock out access or apply unsupported settings. Third-party hardening scripts, benchmark playbooks and rule sets are not bundled; an external benchmark is at most a control checklist to verify against the detected release, never a payload to run. The fallback is this skill, its references and the official documentation for the installed components.

## Sources

Opened 2026-12-08; intrusion-banning sources opened 2026-12-09.

- OpenSSH release notes, 10.6p2 dated 2026-11-05 — current release and security notes. https://www.openssh.com/releasenotes.html
- `sshd_config(5)`, OpenBSD manual pages — directives, defaults, `Match`, authentication and forwarding. https://man.openbsd.org/sshd_config
- `ssh-keygen(1)`, OpenBSD manual pages — key generation, fingerprints, known-hosts and certificates. https://man.openbsd.org/ssh-keygen
- `sudoers(5)`, sudo manual — policy format, command restrictions and security notes. https://www.sudo.ws/docs/man/sudoers.man/
- `visudo(8)`, man-pages — syntax validation and edit safety. https://man7.org/linux/man-pages/man8/visudo.8.html
- `PAM(8)`, Linux-PAM manual — stack model and module ordering. https://man7.org/linux/man-pages/man8/pam.8.html
- `capabilities(7)`, man-pages — capability sets and privilege model. https://man7.org/linux/man-pages/man7/capabilities.7.html
- `systemd.exec(5)`, systemd manual — service user, capabilities, `NoNewPrivileges` and filesystem sandboxing directives. https://man7.org/linux/man-pages/man5/systemd.exec.5.html
- SELinux, Linux kernel documentation (tree reported 7.4.0-rc6) — enforcement model and policy interface. https://docs.kernel.org/admin-guide/LSM/SELinux.html
- AppArmor, Ubuntu Server documentation — profile modes and denial inspection. https://documentation.ubuntu.com/server/how-to/security/apparmor/
- Linux audit documentation and `auditctl(8)` — audit rules, status and performance notes. https://github.com/linux-audit/audit-documentation
- Debian security information — advisories and support status. https://www.debian.org/security/
- Ubuntu security — advisories, ESM and support status. https://ubuntu.com/security
- CrowdSec 1.8.3, released 2026-12-07, and the firewall bouncer documentation (`iptables_chains`, `DOCKER-USER`) — https://docs.crowdsec.net/u/bouncers/firewall/
- Fail2ban 1.1.1, released 2026-08-15 — jail/action configuration and ban reversal. https://github.com/fail2ban/fail2ban
- Docker, "Docker with iptables" — `DOCKER-USER` ordering and DNAT for published ports. https://docs.docker.com/engine/network/firewall-iptables/
- nftables wiki and `nft(8)` / `iptables-extensions(8)` — hooks, priorities, sets and element timeouts. https://wiki.nftables.org/

Defaults and available directives differ across distributions, OpenSSH builds and PAM stacks. Confirm the installed versions before making a version-dependent claim.

## Reference map

| File | Load when |
|---|---|
| [SSH and access](references/ssh-and-access.md) | You are changing sshd, keys, certificates, forwarding, known-hosts or login restrictions. |
| [Privilege and isolation](references/privilege-and-isolation.md) | sudo, service accounts, capabilities, PAM, SELinux/AppArmor or filesystem isolation is the question. |
| [Patching and audit](references/patching-and-audit.md) | You are reviewing patch posture, reboot planning, audit rules, SUID drift or host hardening evidence. |
| [Intrusion banning](references/intrusion-banning.md) | A ban engine enforces through iptables/nftables, Docker published ports are involved, or a ban could lock out administration. |
| [Failure modes](references/failure-modes.md) | There is a lockout, escalation path, module denial, patch outage or exposed credential. |
| [Sources](references/sources.md) | You need the dated source register, version boundaries or the evidence standard for an access claim. |

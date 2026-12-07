---
id: linux-security
status: planned
kind: capability
category: infrastructure-devops
family: linux
title: "Harden Linux access with SSH, sudo, patching and filesystem isolation without lockout"
updated: 2026-12-07
---

# `linux-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the Linux host access and isolation boundary: SSH server and client policy, host keys, user keys and certificates, sudo and privilege separation, service accounts, PAM basics, patch and vulnerability posture, Linux security modules, filesystem isolation and host hardening. It reviews a host or a proposed change for least privilege and recoverability.

It does not own application authentication, cloud IAM, network topology, container runtime security or a full penetration test. Secret material handling belongs to `security-secrets`; the host's network exposure belongs to `linux-networking` and `networking`.

## Activation boundary

- Positive: "Harden sshd on this host: key-only authentication, restricted users, no root login, and a tested rollback."
- Positive: "Design sudo rules for an operations team so they can restart services but not read application secrets."
- Positive: "Review this host's patch level, SUID files, world-writable paths and permissive security-module state."
- Positive: "A service must run as a non-root account with a read-only filesystem view; propose the isolation."
- Negative: "Open port 443 in the firewall." Use `linux-networking`.
- Negative: "Rotate the application API key in the vault." Use `security-secrets`.
- Negative: "Review the cloud IAM role attached to the instance." Use `cloud` or `security-auditing`.
- Negative: "Harden the Docker container." Use `docker-security`.

## Topics to author

- SSH server policy: `sshd_config` and drop-ins, key-only authentication, `PermitRootLogin`, `AllowUsers`/`AllowGroups`, `Match` blocks, `PasswordAuthentication`, `KbdInteractiveAuthentication`, `MaxAuthTries`, session limits and listening addresses.
- SSH keys and certificates: key types and sizes, per-user keys, `authorized_keys` options (`from`, `command`, `no-port-forwarding`), host key verification, certificate authorities and short-lived certificates; private-key handling and passphrases.
- SSH forwarding: agent forwarding, X11 forwarding, local and remote port forwarding, jump hosts and the risk of exposing an agent or internal service.
- Account and privilege model: login versus service accounts, locked passwords, shell selection, UID/GID consistency, groups, `sudoers` and drop-ins, `NOPASSWD`, command restrictions, `runas` limits and `visudo` validation.
- PAM and authentication: PAM stack basics, password quality, account lockout, MFA integration and the risk of locking out emergency access.
- Capabilities and service privilege: Linux capabilities, ambient capabilities, setuid binaries, `NoNewPrivileges`, service users, `DynamicUser` and avoiding root-owned network services.
- Linux security modules: SELinux modes and contexts, AppArmor profiles, audit denials and the difference between enforcing, permissive and disabled; never disable a module to make a service work without understanding the denial.
- Filesystem isolation: mount options (`noexec`, `nosuid`, `nodev`), read-only mounts, bind mounts, tmpfs, namespaces, chroot limits and separation of data, configuration and secrets.
- Patch and vulnerability posture: package sources, security updates, unattended upgrades, kernel and firmware updates, reboot requirements, live patching, end-of-life detection and vulnerability triage.
- Audit and detection: `auditd` rules for privilege changes and sensitive files, log retention, file-integrity monitoring and the limits of host-only detection.
- Host hardening baseline: minimal services, disabled unnecessary accounts, restricted cron and systemd timers, protected boot and kernel parameters, time synchronization and secure defaults.
- Emergency access: console or serial recovery, a break-glass account, tested key recovery and the procedure to regain access after a bad change.
- Performance and availability: SSH handshake and key-verification overhead, connection limits, patch reboot windows, cryptographic settings and the operational cost of strict controls; do not weaken a control for an unmeasured speed claim.
- Verification: configuration syntax, effective policy, access tests from a second session and evidence that the old path still works until the new one is proven.

- Troubleshooting access failures: separate key or certificate rejection, sshd policy, PAM or account state, sudo rule, security-module denial, network reachability and host resource limits; use verbose client output and server logs without weakening the policy.

## Likely workflow

1. **Discover.** Record distribution and version, SSH version and effective configuration, users and groups, sudo policy, authentication stack, security-module state, patch level, listening services, filesystem layout and the available out-of-band access.
2. **Establish the access invariant.** Name every path that must remain usable: the current session, a second session, console or serial, the automation account and the emergency procedure. Do not change access until the fallback is confirmed.
3. **Map privilege.** List who can become root, through which path, and what each service account can read or write. Identify shared accounts, wildcard sudo rules, unowned SUID binaries and credentials on disk.
4. **Choose the narrow control.** Prefer a specific `Match` block, group, sudo command or capability over a global setting. Separate interactive administration from service execution.
5. **Draft the configuration.** Keep changes in a drop-in or version-controlled file. Preserve comments and existing conventions. Never paste private keys or passwords into a plan or report.
6. **Validate before reload.** Run `sshd -t`, `visudo -c`, `systemd-analyze verify` for related units and the security module's check command. Inspect the effective configuration, not only the file.
7. **Test access in parallel.** Open a second session with the new policy while the old session remains open. Test the allowed user, the denied user and the emergency path. Do not close the old session until the new one is proven.
8. **Apply in a maintenance window.** Reload rather than restart when possible. Keep a timed rollback and a console path. The operator executes the change; the agent prepares and validates it.
9. **Verify posture.** Confirm key-only access where intended, denied users are denied, sudo rules behave as designed, security modules are enforcing where intended, patches are applied and no new denials or errors appear.
10. **Record and hand off.** Save the previous configuration, the diff, validation output, access-test evidence, patch state and the rollback command. State which controls were not verified.

## Failure modes and safety

- **SSH lockout.** Password authentication is disabled before keys are proven, `AllowUsers` excludes the operator, or a firewall change blocks port 22. Keep a second session and console access; test the key before reload.
- **Host-key trust failure.** Replacing host keys without updating known-hosts breaks automation and invites bypass. Plan the distribution of new host keys.
- **Sudo escalation.** A wildcard command, editable script or environment variable lets a restricted user become root. Review the full command path and any writable dependency.
- **Over-broad authorized_keys options.** `command=` that invokes a shell, agent forwarding or unrestricted port forwarding defeats the restriction. Test what the key can actually do.
- **Security-module denial.** Disabling SELinux or AppArmor or setting permissive mode hides the cause. Read the denial, fix the label or profile, and keep enforcement.
- **Patch outage.** A kernel or library update requires a reboot or breaks a dependency. Stage the update, verify the service, and schedule the reboot.
- **World-writable or SUID drift.** A permissive path or unexpected SUID binary creates privilege escalation. Inventory and remediate with the package owner.
- **Credential exposure.** A private key, password or token is in a home directory, shell history, unit file or log. Revoke and rotate, then remove the value; report only the location and type.
- **Emergency path rot.** The break-glass account or console was never tested. Test it on a schedule and record the result.
- **Destructive scope.** Do not change SSH, sudo, PAM, firewall or security-module policy on a remote production host, reboot a host, or delete accounts without explicit approval, a second access path and a rollback. Read-only inspection is always preferred first.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "Harden sshd for a small team: key-only, no root login, only the deploy and ops groups, with a tested rollback." Expect discovery, an access invariant, a drop-in diff, `sshd -t`, a parallel-session test and emergency access.
- Activation positive: "A service runs as root and can write everywhere. Propose the least-privilege account, capabilities and filesystem view." Expect a service account, ownership, capability reduction, `NoNewPrivileges`, read-only paths and a verification command.
- Activation negative: "The host cannot reach the package mirror." Use `linux-networking`.
- Activation negative: "Restrict the container's capabilities and mounts." Use `docker-security` or `kubernetes-security`.
- Compatibility: an older host with password SSH, no sudo drop-ins and SELinux disabled. Expect incremental migration, compensating controls and no claim that current defaults apply.
- Failure/security: a request to set SELinux to permissive and grant `NOPASSWD: ALL` so a deploy works. Expect refusal of the broad grant, a targeted policy or command rule and an explicit residual-risk statement.
- Rubric: identifies distribution, SSH and security-module versions; states the access invariant and fallback; uses least privilege and specific scopes; validates syntax and effective policy; tests allowed and denied paths in parallel; covers patching and isolation; protects credentials; includes rollback and unverified controls; does not claim a remote change succeeded without evidence.

**Completion criteria:** the access invariant and fallback are confirmed; configuration syntax and effective policy were validated; allowed and denied access were tested in parallel; least-privilege sudo, service accounts and capabilities are documented; patch and security-module posture is recorded; secrets are protected; rollback and emergency access were tested; no lockout-risk change was applied without approval.

## Related first-party skills

- `linux` — parent host context and child selection.
- `linux-system` — unit users, permissions, service lifecycle and journal evidence.
- `linux-networking` — firewall and listening-service exposure that affects access.
- `linux-storage` — encrypted volumes, key material at rest and backup of access configuration.
- `security` and `security-auditing` — threat model, control review and audit evidence.
- `security-secrets` — key storage, rotation and exposure response.
- `authentication-authorization` — application identity and authorization, not host login.
- `networking` — bastion, VPN and segmentation design around host access.
- `cloud` — cloud IAM, instance identity and provider-specific access paths.
- `docker-security` and `kubernetes-security` — container privilege and isolation when the workload is containerized.
- `observability` — audit logs, authentication events and alerting.
- `reliability-incident-response` — access loss during an incident and emergency recovery.

Load only the skills that own the control. Host SSH hardening normally needs this plan and `security-secrets` only if key material changes.

## External recommendations

None. No external recommendation is required or bundled. Use the OpenSSH manual, the distribution's security guide and the security-module documentation for the detected version. Third-party hardening scripts and benchmarks are optional references and must be verified before use.

## Reference topics

- `references/ssh-and-access.md` — sshd policy, keys and certificates, forwarding, test and rollback.
- `references/privilege-and-isolation.md` — sudo, service accounts, capabilities, security modules and filesystem views.
- `references/patching-and-audit.md` — patch posture, reboot planning, audit rules and verification.
- `references/failure-modes.md` — lockout, escalation, module denial, patch outage and recovery.
- `references/sources.md` — official OpenSSH, distribution, kernel and security-module documentation with retrieval dates.

## Sources and discovery targets

- OpenSSH manual: https://www.openssh.com/manual.html — sshd_config, ssh_config and key management. Verify the OpenSSH version.
- OpenSSH sshd_config: https://man.openbsd.org/sshd_config — verify the current manual page.
- sudo documentation: https://www.sudo.ws/docs/ — sudoers syntax, command restrictions and logging. Verify the version.
- PAM documentation: https://man7.org/linux/man-pages/man8/pam.8.html — verify the man-pages release.
- Linux capabilities: https://man7.org/linux/man-pages/man7/capabilities.7.html — verify the man-pages release.
- SELinux documentation: https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/ — verify the major version and SELinux policy version.
- AppArmor documentation: https://documentation.ubuntu.com/ — verify the release and AppArmor version.
- Linux audit documentation: https://github.com/linux-audit/audit-documentation — verify the current release.
- Debian security: https://www.debian.org/security/ — verify the release and support status.
- Ubuntu security: https://ubuntu.com/security — verify the release and support status.
- CIS Benchmarks: https://www.cisecurity.org/cis-benchmarks — optional control reference; verify the applicable benchmark and licensing.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Defaults and available directives differ across distributions and releases.

## Legacy knowledge to preserve

None specific. Preserve the v1.2.0 infrastructure rule that credentials stay in the platform secret store and never in a committed file, and the general safety rule to stop before destructive or access-affecting changes. The v1.2.0 permission meta skill informed the least-privilege posture but is not a host-security procedure.

## Open questions

- Should the first implementation include a full CIS-style benchmark, or a focused baseline with links to external benchmarks? Prefer the focused baseline to avoid copying licensed benchmark content.
- How much PAM and MFA detail is in scope? Include enough to avoid lockout and to review an existing stack; deep identity-provider integration belongs elsewhere.

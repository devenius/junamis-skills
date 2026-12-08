# Privilege separation, accounts and isolation

## When to load this reference

Load when designing or reviewing sudo rules, service accounts, PAM, Linux capabilities, security modules, or filesystem isolation for a service. It covers how privilege is granted and confined on one host; SSH login policy is in [SSH and access](ssh-and-access.md).

## Account model

| Type | Purpose | Properties |
|---|---|---|
| Login account | Human interactive access | Real shell, key or MFA, sudo policy |
| Service account | Runs one service | No shell or `nologin`, no password, owned files, minimal groups |
| System account | Package or daemon identity | UID in the system range, no interactive login |
| Break-glass account | Emergency access | Local, strongly protected, alerted, tested |
| Shared account | Multiple humans | Avoid; if unavoidable, document and compensate with per-user audit |

```bash
getent passwd <user>
passwd -S <user>
chage -l <user>
id <user>
getent group <group>
```

Checklist:

- [ ] Service account has no valid password hash and no interactive shell unless required.
- [ ] Home directory is owned by the account and not world-writable.
- [ ] Group membership is minimal and intentional.
- [ ] UID/GID are consistent across hosts that share storage.
- [ ] Departed staff accounts are locked and their keys removed.
- [ ] Shared accounts are documented with an owner and compensating audit.

## Sudo

```bash
sudo -l                 # current user's privileges
sudo -l -U <user>       # another user's privileges, if permitted
sudo -ll                # long form with command paths
visudo -c               # syntax check
```

`sudoers` is last-match-wins for a given user/host/command context. Read the full resolved policy, including drop-ins in the include directory, not a single line.

| Rule | Risk | Prefer |
|---|---|---|
| `ALL=(ALL) NOPASSWD: ALL` | Full root, no password, no friction | Specific commands for a specific group |
| `ALL=(ALL) /bin/systemctl` | systemctl can start arbitrary units, often root | A wrapper with an allowlist, or a specific unit and verb |
| `ALL=(ALL) /usr/bin/vi` | Shell escape | Not a restricted command |
| `ALL=(ALL) /bin/cat *` | Reads any file, including secrets | A specific file and a specific purpose |
| Wildcard with a user-writable path | Command substitution or replacement | Absolute root-owned path, no wildcard |
| `SETENV` | Environment injection into a privileged command | Do not grant unless required and reviewed |
| `runas` unrestricted | Pivot to any account | Restrict to the required target user |

Decision rules:

- Grant a command, not a shell. If the task needs several commands, write a reviewed wrapper that validates arguments.
- The command path must be root-owned and not writable by the invoking user; include every script it calls.
- Environment variables, `LD_PRELOAD`, `PATH` and shell functions can change behaviour; use `env_reset`, a safe `secure_path`, and no `SETENV`.
- `NOPASSWD` is an availability decision; use it only for automation with a scoped command and logging.
- Test with the actual target user: `sudo -l -U`, then the exact command, then a denied command.

## Capabilities

```bash
getcap -r / 2>/dev/null
capsh --print
systemctl show <unit> -p AmbientCapabilities -p CapabilityBoundingSet
```

| Capability | Grants | Caution |
|---|---|---|
| `CAP_NET_BIND_SERVICE` | Bind ports below 1024 | Narrow and common for web servers |
| `CAP_NET_RAW` | Raw sockets | Broad network capability |
| `CAP_SYS_ADMIN` | Many administrative operations | Effectively root-like; avoid |
| `CAP_DAC_READ_SEARCH` | Read any file, bypassing permissions | Data disclosure |
| `CAP_SETUID` / `CAP_SETGID` | Change identity | Privilege escalation path |

Rules:

- Prefer a service account with no capabilities over root with reduced capabilities.
- Prefer `AmbientCapabilities`/`CapabilityBoundingSet` in the unit over file capabilities on a binary.
- File capabilities on a user-writable or replaceable binary are an escalation path.
- `NoNewPrivileges=yes` prevents regaining privilege through exec; combine it with capability bounding.
- Removing capabilities can break a service; test the real workload, not just startup.

## systemd service confinement

```bash
systemctl cat <unit>
systemd-analyze security <unit>
```

Reviewable directives (verify names and availability against the installed systemd):

| Directive | Effect |
|---|---|
| `User=` / `Group=` | Drop to a service identity |
| `DynamicUser=yes` | Allocate a transient user; check state directory needs |
| `NoNewPrivileges=yes` | Block setuid/file-capability gains |
| `ProtectSystem=strict` | Read-only filesystem view except explicit paths |
| `ProtectHome=yes` | Hide home directories |
| `PrivateTmp=yes` | Private `/tmp` and `/var/tmp` |
| `PrivateDevices=yes` | Minimal device view |
| `ReadWritePaths=` | Explicit writable exceptions |
| `RestrictAddressFamilies=` | Limit socket families |
| `CapabilityBoundingSet=` | Limit capabilities |
| `SystemCallFilter=` | Limit syscalls; test carefully |

A read-only view plus explicit writable paths is usually safer than a broad writable filesystem. A service that needs to write logs should use the journal or an explicit directory, not a writable root.

## PAM basics

PAM is a stack of modules grouped by type: `auth`, `account`, `password`, `session`.

| Type | Answers |
|---|---|
| `auth` | Is the credential valid? |
| `account` | Is the account allowed now (expiry, time, access)? |
| `password` | How is the credential changed? |
| `session` | What setup/teardown runs for the session? |

```bash
ls /etc/pam.d/
cat /etc/pam.d/sshd
cat /etc/pam.d/sudo
```

Rules:

- Module order and control flags (`required`, `requisite`, `sufficient`, `optional`) determine the result; read the whole stack.
- MFA integration adds a module and often changes `AuthenticationMethods`. Test with a second session.
- Account lockout can lock out the emergency path. Keep a local break-glass account outside the central identity dependency.
- Changing PAM can affect console, SSH, sudo and screen unlock at once. Scope the change to the service file and test each path.
- Do not edit PAM to bypass a failing module; fix the account or the module configuration.

## Linux security modules

| Mode | SELinux | AppArmor |
|---|---|---|
| Enforcing | `getenforce` = `Enforcing` | `aa-status` shows profiles in enforce mode |
| Permissive / complain | Denials logged, not blocked | Complain mode logs |
| Disabled / unconfined | No policy enforcement | No profile |

```bash
getenforce
sestatus
aa-status
ausearch -m avc -ts recent
journalctl -k | grep -i -E 'avc|apparmor|denied'
```

Rules:

- Never set permissive or disable a module to make a service work. Read the denial, fix the label, context or profile, and re-test under enforcement.
- A denial names the source context, target and permission; use it to make a targeted change.
- Relabeling a whole filesystem is disruptive; scope it and back up first.
- Custom policy is code: review, version and test it.
- Enforcement state is evidence for the host's posture; record it per host.

## Filesystem isolation

| Control | Effect | Trade-off |
|---|---|---|
| `nosuid` | Ignore SUID/SGID | Breaks legitimate privileged tools |
| `nodev` | Ignore device nodes | Breaks workloads needing devices |
| `noexec` | Prevent execution | Breaks scripts and some runtimes |
| Read-only mount | Prevent writes | Needs explicit writable paths |
| `private` mount namespace | Isolate mount view | Setup complexity |
| Separate `/tmp` with `nosuid,nodev` | Limit tmp escalation | Some installers need exec |
| Bind mount a single path | Expose only what is needed | Must track source changes |

```bash
findmnt -no TARGET,SOURCE,FSTYPE,OPTIONS /tmp /home /var
```

Apply isolation where the workload allows and record the exceptions. Do not add `noexec` to a path that runs legitimate tooling just to raise a score.

## Reporting

State the account, the exact privilege path, the command or directive, the validation output, the allowed and denied test, and what remains. Never print a password, key or token. If a credential was exposed, revoke and rotate first.

## Sources

Opened 2026-12-08.

- `sudoers(5)` and `visudo(8)`: policy format, command restrictions, validation. https://www.sudo.ws/docs/man/sudoers.man/
- `capabilities(7)`, man-pages: capability sets and semantics. https://man7.org/linux/man-pages/man7/capabilities.7.html
- `systemd.exec(5)`, systemd manual: user, capabilities, `NoNewPrivileges`, filesystem sandboxing. https://man7.org/linux/man-pages/man5/systemd.exec.5.html
- `PAM(8)`, Linux-PAM manual: stack model and module types. https://man7.org/linux/man-pages/man8/pam.8.html
- SELinux, Linux kernel documentation (tree reported 7.4.0-rc6): enforcement and policy. https://docs.kernel.org/admin-guide/LSM/SELinux.html
- AppArmor, Ubuntu Server documentation: profile modes and denials. https://documentation.ubuntu.com/server/how-to/security/apparmor/

# Access failure modes and recovery

## When to load this reference

Load when SSH, sudo, PAM, a security module or a patch change has blocked access or created privilege risk. Each entry gives the signature, the confirming evidence and the recovery order. For prevention checklists see [SSH and access](ssh-and-access.md) and [Privilege and isolation](privilege-and-isolation.md).

## Recovery principles

1. Restore access before root-causing. Keep the old session open if it still exists.
2. Prefer console, serial or provider out-of-band access over blind retries.
3. Restore the previous configuration file, then reload; do not improvise a new policy under pressure.
4. Change one control at a time once access is back.
5. Never weaken authentication, PAM, sudo or an LSM to restore access without a named compensating control and an expiry.
6. Rotate any credential that may have been exposed during recovery.

## Failure table

| Failure | Signature | Confirm with | Recovery |
|---|---|---|---|
| SSH lockout | `Permission denied` for every user, or connection closes after auth | Console shows sshd running; `sshd -T`; auth log | Use console or an existing session, restore the prior config, `sshd -t`, reload, test a proven key |
| Key not proven before password disable | Password auth already off; key rejected | Client `-vvv`; server log; `authorized_keys` mode | Re-enable the old method only with approval, fix the key, then disable again |
| `AllowGroups` mismatch | All users denied after a group change | `getent group`, `sshd -T`, effective `AllowGroups` | Add the operator to the correct group or restore the rule via console |
| Host-key change | Automation aborts with a host-key warning | `ssh-keygen -F`, fingerprint | Verify out of band, update known-hosts, distribute the new key |
| PAM breakage | Login fails for SSH, console or sudo depending on the stack | `/etc/pam.d/`, auth log, `pam` errors | Restore the specific PAM file from backup; test each path separately |
| Account lockout | Correct key or password rejected; account locked or expired | `passwd -S`, `chage -l`, auth log | Unlock with approval; fix the lockout policy that caused it |
| Sudo escalation | Restricted user can become root | `sudo -l -U`, resolved sudoers, writable script or env | Remove the broad rule, fix the command path, test the denied command |
| `authorized_keys` bypass | Forced command can spawn a shell or run user code | Test the key; inspect the command and its dependencies | Replace with a fixed, root-owned command; disable forwarding |
| Module denial | Service fails under enforcing mode | AVC/AppArmor denial in kernel log or audit | Fix the label or profile; keep enforcement; re-test |
| Patch outage | Service fails after an update or reboot | Package log, service log, running kernel | Roll back the package or kernel, restore service, re-plan the update |
| SUID drift | Unexpected privileged binary | Package ownership, baseline diff | Preserve evidence, remove with approval, find the cause |
| Credential exposure | Key or password in home, history, unit or log | File location and type only | Revoke and rotate, remove the value, check for misuse |
| Emergency path rot | Break-glass account or console fails when needed | Test result | Fix and test on a schedule; record the result |

## Lockout recovery order

```text
1. Try a second existing session. Do not close it.
2. Try console, serial or provider out-of-band console.
3. If none: use rescue media or the provider's reboot-to-recovery path.
4. Mount the filesystem, restore the previous sshd/sudo/PAM file from backup.
5. Validate syntax offline where possible (sshd -t needs a running system context).
6. Reload, not restart, and keep the recovery session open.
7. Prove the intended path with a new session before closing recovery.
8. Record the cause, the restored file and the prevention step.
```

If the host is remote and no out-of-band path exists, the honest report is that recovery requires provider intervention. Do not instruct a blind reboot and hope.

## Sudo escalation detail

Common escalation shapes:

| Shape | Why it escalates |
|---|---|
| `sudo vim /etc/shadow` | Editor shell escape |
| `sudo systemctl start <user-unit>` | Arbitrary unit execution |
| `sudo /bin/bash script.sh` where script is user-writable | User controls the code |
| `sudo find ... -exec` | Arbitrary command execution |
| `sudo env ...` or `SETENV` | Environment injection |
| Wildcard over a directory | Path replacement or argument injection |

Review the full command path and everything it invokes. A wrapper is only safe if it is root-owned, non-writable by the caller, validates arguments, and does not pass through a shell.

## Module denial detail

- Read the denial: source context, target context, class and permission.
- For SELinux, fix the file label or add a narrow policy rule; do not relabel the entire filesystem.
- For AppArmor, fix the profile path or permission; do not switch the profile to complain mode permanently.
- Re-test the service under enforcement.
- Record the policy change and its owner; custom policy is code and needs review.

## Patch rollback detail

- Keep the previous kernel and package versions available until the new state is verified.
- Know the boot-time kernel selection method for the distribution.
- A rollback must include configuration and data compatibility, not just the binary.
- After rollback, confirm the service, the security posture and the advisory status; the vulnerability may still be present.
- Record the residual risk and the owner who accepted it.

## Credential exposure response

1. Stop using the credential.
2. Revoke or rotate it at the source; do not test it against a live service.
3. Check access logs for misuse.
4. Remove the value from the file, history, unit or log; do not reproduce it in the report.
5. Notify the owner and record location and type only.
6. Review how it got there and add a control.

A private key copied to a server is exposed even if the file is later deleted; rotate the key pair.

## Reporting

State:

- Which path failed and from where.
- What evidence proved the failure class.
- What was restored, when, and by whom.
- What access is now proven and what remains unverified.
- The residual risk and the prevention owner.

Never report an access change as applied or recovered without the command output and a successful login test from a separate session.

## Sources

Opened 2026-12-08.

- `sshd_config(5)`, OpenBSD manual pages: authentication, `Match`, allow/deny and forwarding. https://man.openbsd.org/sshd_config
- `ssh-keygen(1)`, OpenBSD manual pages: host keys, fingerprints and known-hosts. https://man.openbsd.org/ssh-keygen
- `sudoers(5)` and `visudo(8)`: policy resolution and validation. https://www.sudo.ws/docs/man/sudoers.man/
- `PAM(8)`, Linux-PAM manual: stack behaviour. https://man7.org/linux/man-pages/man8/pam.8.html
- SELinux, Linux kernel documentation (tree reported 7.4.0-rc6): denial and policy model. https://docs.kernel.org/admin-guide/LSM/SELinux.html
- AppArmor, Ubuntu Server documentation: profile modes. https://documentation.ubuntu.com/server/how-to/security/apparmor/
- OpenSSH 10.6p2 release notes, 2026-11-05: https://www.openssh.com/releasenotes.html

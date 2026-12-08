# SSH server, client and key policy

## When to load this reference

Load when you are changing sshd policy, restricting which users or groups may log in, moving to key-only authentication, designing host or user key trust, reviewing forwarding, or recovering from an SSH configuration mistake. It covers OpenSSH server and client behaviour; sudo and privilege separation are in [Privilege and isolation](privilege-and-isolation.md).

## Effective configuration first

```bash
ssh -V
sshd -T                 # effective server configuration, root
sshd -t                 # syntax test
sshd -T -C user=deploy,host=203.0.113.10,addr=192.0.2.10
```

`sshd -T` prints the merged result of the main file, includes and defaults. A file that looks correct can be overridden by a drop-in or a later `Match` block. Read the effective output for the specific user and source address, not only the default.

Record:

- Config files and drop-ins, with the include order.
- Listen addresses and ports.
- `PermitRootLogin`, `PasswordAuthentication`, `KbdInteractiveAuthentication`, `PubkeyAuthentication`, `AuthenticationMethods`.
- `AllowUsers`/`AllowGroups`/`DenyUsers`/`DenyGroups` and any `Match` blocks.
- `MaxAuthTries`, `MaxSessions`, `LoginGraceTime`, `ClientAliveInterval`.
- Forwarding: `AllowAgentForwarding`, `AllowTcpForwarding`, `X11Forwarding`, `PermitTunnel`.
- Host keys and their fingerprints.
- PAM usage (`UsePAM`) and the account source.

## Directive review

| Directive | Effect | Review point |
|---|---|---|
| `PermitRootLogin` | Root login method | `no` or `prohibit-password` is stronger than `yes`; key-only root still has full blast radius |
| `PasswordAuthentication` | Password auth | Disable only after keys or certificates are proven for every human and automation path |
| `KbdInteractiveAuthentication` | PAM interactive auth | Can still permit passwords or OTP; check what PAM does |
| `PubkeyAuthentication` | Public-key auth | Keep enabled for key or certificate access |
| `AuthenticationMethods` | Required method sequence | `publickey` or `publickey,keyboard-interactive` for MFA; test the exact stack |
| `AllowGroups` / `AllowUsers` | Login allowlist | Group-based is easier to maintain; an empty or misspelled group locks everyone out |
| `DenyUsers` / `DenyGroups` | Explicit denial | Deny wins; check for collisions with allow rules |
| `Match` | Conditional block | Must appear after global settings; a match can re-enable a globally disabled method |
| `MaxAuthTries` | Attempts per connection | Lower reduces brute force; too low breaks legitimate multi-key clients |
| `MaxSessions` | Multiplexed sessions | Limits fan-out; may break legitimate tooling |
| `AllowAgentForwarding` | Agent socket forwarding | Needed for some workflows; exposes the agent to the remote host |
| `AllowTcpForwarding` | Local/remote forwarding | `no` or `local` reduces tunnel abuse; breaks legitimate jump workflows |
| `X11Forwarding` | X11 forwarding | Rarely needed on servers |
| `PermitTunnel` | Tun/Tap device | Strongly restrict; enables network tunnels |

These are review points, not universal defaults. Confirm the installed OpenSSH behaviour with `sshd -T`.

## Keys and certificates

```bash
ssh-keygen -t ed25519 -a <rounds> -C "<comment>"
ssh-keygen -lf <key>.pub            # fingerprint and bits
ssh-keygen -F <host>                # known_hosts lookup
ssh-keygen -R <host>                # remove a stale host key
```

| Item | Requirement |
|---|---|
| Private key | User-only permissions, passphrase where the workflow allows, never copied to a server |
| Public key | Installed in the target account's `authorized_keys` with the right options |
| Host key | Verified out of band on first use; fingerprints recorded |
| Host key rotation | Distribute the new key before removing the old; update automation and known-hosts |
| Certificate authority | `TrustedUserCAKeys` on the server; short validity; principals map to accounts |
| Revocation | `RevokedKeys` or CA revocation list; tested |
| Key type | Use an algorithm supported by the installed client and server; avoid obsolete types |

A certificate is an authorization decision: the CA and principals determine which accounts a key may access. Protect the CA key more strongly than any single user key.

### authorized_keys restrictions

| Option | Restricts | Caveat |
|---|---|---|
| `from="..."` | Source addresses | Spoofable only within the network path's trust; use with network controls |
| `command="..."` | Forced command | Must not invoke a shell or a writable script; the user may still influence arguments |
| `no-port-forwarding` | TCP forwarding | Pair with `no-agent-forwarding`, `no-X11-forwarding` |
| `no-pty` | Interactive terminal | Does not prevent non-interactive command execution |
| `no-user-rc` | User rc files | Reduces persistence paths |
| `restrict` | Disables most features | Check the installed version's exact meaning; may disable pty |

Test what the key can actually do. A `command=` that calls a script the user can edit is not a restriction.

## Forwarding and jump hosts

- **Agent forwarding** exposes the agent socket to the remote host and to anyone who can reach it there. Prefer `ProxyJump` with agent forwarding disabled on untrusted hosts.
- **Local forwarding** (`-L`) exposes a remote service locally; **remote forwarding** (`-R`) exposes a local service on the remote side. Both can bypass network segmentation.
- **Jump hosts** should authenticate the user and restrict forwarding; a jump host that allows arbitrary `-R` becomes a pivot.
- **X11 forwarding** adds an attack surface and is rarely needed on servers.
- Restrict forwarding per group or per key when the workflow allows.

## Host-key trust

| Situation | Action |
|---|---|
| First connection | Verify the fingerprint through a trusted channel, not by typing `yes` |
| Host rebuilt | Confirm the new key out of band, then update known-hosts |
| Key rotation | Add the new host key, distribute, then remove the old |
| Automation | Pin the expected host key or use a managed known-hosts file; do not disable verification |
| Mismatch warning | Stop; treat as a possible interception or a legitimate rebuild, and verify |

Disabling host-key checking to make automation work removes the machine-identity check. Fix the trust distribution instead.

## Safe change sequence

```text
[ ] Access invariant: current session, second session, console/serial, automation, break-glass
[ ] Effective config recorded with sshd -T
[ ] Change written as a drop-in, reviewed as a diff
[ ] sshd -t passes
[ ] sshd -T for the target user and source shows the intended policy
[ ] Key or certificate tested in a second session before disabling passwords
[ ] Allowed user, denied user and emergency path tested
[ ] Rollback file and command ready; reload, not restart, where possible
[ ] Old session kept open until the new path is proven
[ ] Effective policy re-read after reload
```

If the operator cannot open a second session, the change is not ready. A reload that severs the only session is an outage, not a test.

## Troubleshooting without weakening policy

| Symptom | Check | Do not |
|---|---|---|
| `Permission denied (publickey)` | Client `-vvv`, server log, key offered, `authorized_keys` permissions, home directory mode | Re-enable passwords to "test" |
| Key accepted, then denied | Account locked, shell invalid, PAM/account module, `AllowGroups` | Unlock broadly or add to a privileged group |
| `Too many authentication failures` | Agent offers many keys; `IdentitiesOnly`, `MaxAuthTries` | Raise the limit without understanding the client |
| Host key changed | Fingerprint and known-hosts entry | Delete the entry without verification |
| Connection times out | Network, firewall, listen address, `ss -lntp` | Assume sshd policy |
| Works for one user, not another | `Match`, group membership, PAM, home permissions | Add a global allow rule |

Use `ssh -vvv` and the server's authentication log. The failure class (network, key, account, PAM) narrows the cause before any policy change.

## Boundaries

- Application authentication and authorization belong to the `authentication` family.
- Firewall and listening-port exposure belong to `linux-networking`.
- Secret storage and rotation belong to `security-secrets`.
- Cloud IAM and provider access belong to `cloud` (planned).
- Container runtime access belongs to `docker-security`.

## Sources

Opened 2026-12-08.

- OpenSSH 10.6p2 release notes, 2026-11-05: https://www.openssh.com/releasenotes.html
- `sshd_config(5)`, OpenBSD manual pages: directives, defaults, `Match`, authentication and forwarding. https://man.openbsd.org/sshd_config
- `ssh-keygen(1)`, OpenBSD manual pages: keys, fingerprints, known-hosts and certificates. https://man.openbsd.org/ssh-keygen
- `PAM(8)`, Linux-PAM manual: account and authentication stack interaction. https://man7.org/linux/man-pages/man8/pam.8.html

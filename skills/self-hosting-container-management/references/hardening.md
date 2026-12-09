# Hardening Portainer

Load when constraining socket access, exposing the UI, closing bootstrap or planning backup and update.

## The socket is host root

Docker's own documentation says anyone who can talk to the daemon can give it any instruction, "giving them root access to the machine hosting the daemon". Portainer's documented install mounts `/var/run/docker.sock`. Therefore:

- A Portainer compromise is usually a host compromise.
- `:ro` does not help: the API is read-write in effect because it can create a container that mounts the host read-write or runs privileged.
- Do not mount the socket into unrelated containers, and do not share a host between Portainer and untrusted workloads.

## Reducing socket privilege

In rough order of preference:

1. **Socket proxy with an allowlist.** A small proxy sits between Portainer and the socket and permits only the API endpoints Portainer needs. Choose one that supports explicit allow/deny lists; review its configuration, because a permissive proxy recreates the problem.
2. **Rootless Docker.** The daemon and containers run in a user namespace without root. Portainer documents limitations with rootless Docker and may need extra configuration.
3. **Read-only role and dedicated host.** Accept that the panel is powerful but isolate it: a host that runs only Portainer and the workloads it manages, reachable only privately.
4. **TLS-protected remote daemon.** Authenticate with client certificates instead of a raw socket; guard the keys like root passwords.

Whatever you choose, write down the residual privilege.

## Avoid privileged mode

`--privileged` is documented as needed only with SELinux. It disables most isolation: all capabilities, all devices, no seccomp/AppArmor confinement. Prefer keeping SELinux enforcing with correct labels, or a narrow capability/device set. Never grant it to a panel reachable from the internet.

## Exposure and TLS

- Bind `9443` to loopback or a private interface; use VPN/tailnet or an authenticating proxy for remote access.
- Use `--http-disabled` once HTTPS works; do not keep `9000` open.
- Keep Portainer's UI off public DNS unless there is a written, reviewed reason.
- Put private access *and* authentication in front; one does not replace the other.

## Reverse-proxy contract

| Setting | Why |
|---|---|
| `Host $http_host` | CSRF compares `Origin` with `Host`, including a non-standard port. |
| `X-Forwarded-Proto` | Must match the **browser-facing** scheme, or `Secure` cookies are dropped and login loops. |
| `--trusted-origins` | Needed when the public origin cannot be inferred from forwarded headers. |
| `--trusted-proxies` | Only then is `X-Forwarded-For` trusted for the auth log. |
| CSP | Portainer sends it by default; `frame-ancestors 'none'` breaks iframe embedding. `--no-csp` reduces security. |

Never trust forwarding headers from a client that is not the proxy.

## Bootstrap

1. Retrieve the setup token from the logs.
2. Create the admin immediately, within five minutes, with a strong unique password.
3. Enable MFA.
4. Remove unused users and close registration.
5. Confirm the instance is not reachable from an untrusted network during setup.

For automated installs, use `--admin-password-file` with a Docker secret rather than a password in the command line or history.

## Per-environment restrictions

For non-admins, disable privileged mode, host PID, device mappings, extra capabilities and bind mounts; restrict stacks. These settings are the difference between a UI and a root shell.

## Backup

- Quiesce or stop Portainer, then copy `/data` (or use a filesystem snapshot consistent with it).
- Include external secrets and the login method for restore.
- Restore into a scratch container of the same image version; log in; inspect an environment.
- Keep the backup offline or on an immutable target.

## Update

- Pin the image; know whether you run `:lts` or `:sts`.
- Read the release notes and back up the database before a major jump.
- Keep the previous image and backup until the new version is verified.
- Very old versions can corrupt the database when upgraded directly; do not skip the documented path.

## Final checklist

- Socket access minimized or justified; no unrelated mount.
- Private bind, HTTPS, HTTP disabled.
- Proxy headers correct and trusted only from the proxy.
- Admin created, MFA on, bootstrap closed.
- Non-admin restrictions set.
- Backup restored once; rollback image retained.

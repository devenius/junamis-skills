# Runtime hardening in layers

## When to load this reference

Load when you are choosing the container user, capabilities, seccomp profile, LSM profile, namespace mode or filesystem layout, or when you must prove that a hardening change still lets the workload run. Work top to bottom: a lower layer cannot compensate for a missing identity, and a capability cannot compensate for a writable host mount.

## Layer order

| Order | Layer | Question | Default recommendation |
|---|---|---|---|
| 1 | Image and process identity | Who is PID 1 and which UID/GID does it run as? | Non-root numeric user, exec-form entrypoint |
| 2 | Privilege gain | Can the process gain privileges after start? | `no-new-privileges` |
| 3 | Capabilities | Which kernel powers does it need? | Drop all, add the minimum |
| 4 | Syscalls | Which syscalls does it actually use? | Keep the built-in seccomp profile; tighten only with evidence |
| 5 | Mandatory access control | Does the host LSM confine the process? | Keep AppArmor or SELinux enforcing |
| 6 | Filesystem | What must be writable? | Read-only root, explicit `tmpfs` and narrow mounts |
| 7 | Namespaces and devices | What host view or device is exposed? | Private namespaces, no host device unless required |
| 8 | User namespace | Is container root mapped away from host root? | Rootless or `userns-remap` where operationally supported |
| 9 | Network | What can it reach and who can reach it? | User-defined network, narrow published ports |

Changing several layers at once makes a failure ambiguous. Change one, test, record, then continue.

## Identity and privilege gain

- Read the effective user from the running container, not from the Dockerfile alone: `docker inspect --format '{{.Config.User}}' <container>` shows the configured value, and the process UID is visible in the container's status.
- A numeric UID without a matching `/etc/passwd` entry is preferable to a named user that does not exist in the image; do not let the runtime create a home directory implicitly.
- Set `--security-opt no-new-privileges` for workloads that never need `su`, `sudo`, set-user-ID binaries or file capabilities. The kernel flag also lets seccomp filters apply after the privilege drop.
- Root inside a user namespace is not host root, but it still owns the container filesystem and any host path mapped into it. Combine the user namespace with a non-root process and narrow mounts.

## Capabilities

Docker applies a restricted default set. Read the effective set from `/proc/1/status` (`CapEff`, `CapBnd`) or from the OCI configuration rather than assuming a list. Then:

```text
--cap-drop=ALL --cap-add=<only-what-the-test-proves>
```

| Capability | What it grants | Typical legitimate use | Treat as |
|---|---|---|---|
| `CAP_NET_BIND_SERVICE` | Bind ports below 1024 | A server that cannot be reconfigured to a high port | Narrow and acceptable |
| `CAP_CHOWN` | Change file owner | An entrypoint that fixes volume ownership once | Narrow; prefer pre-set ownership |
| `CAP_SETUID`, `CAP_SETGID` | Change process UIDs/GIDs | A supervisor that drops privileges | High; prefer a non-root start |
| `CAP_DAC_OVERRIDE` | Bypass file permission checks | Rare, usually a packaging defect | High; fix file ownership instead |
| `CAP_DAC_READ_SEARCH` | Bypass read/execute checks and `open_by_handle_at` | Almost never in an application | Very high; reject by default |
| `CAP_SYS_CHROOT` | `chroot` and mount-namespace change | Niche packaging tools | High |
| `CAP_SYS_PTRACE` | Inspect and trace other processes | Debugging only, not production | Very high; keep out of production |
| `CAP_SYS_ADMIN` | Mount, namespace, many device and kernel operations | Almost never in an application | Host-equivalent; reject |
| `CAP_NET_ADMIN` | Interfaces, routes, firewall, sockets | A container that is itself a network appliance | Very high |
| `CAP_NET_RAW` | Raw and packet sockets | Some diagnostic or VPN workloads | High; enables spoofing |
| `CAP_MKNOD` | Create device nodes | Device-management workloads | High |
| `CAP_SYS_MODULE` | Load and unload kernel modules | Never in an application container | Host compromise |
| `CAP_SYS_TIME` | Set the system clock | Never in an application container | Host-wide effect |
| `CAP_SYS_BOOT` | Reboot and kexec | Never in an application container | Host-wide effect |

`CAP_SYS_ADMIN` is overloaded to the point that the Linux man page calls it "the new root". If a proposal needs it, the design is usually wrong: move the operation to a host service, a device, a sidecar with a narrow role or a prepared volume.

Bounding, permitted and ambient sets matter. Adding a capability to the bounding set but not the effective set still widens what a compromised child can acquire. Review the OCI `process.capabilities` sets, not only the CLI flag.

## Seccomp

- The built-in profile is an allowlist: a default deny action plus allowed syscalls. It is deliberately compatible rather than minimal.
- Keep it unless the workload proves a need for a tighter profile. A custom profile is code: version it, test all architectures used, and record the syscalls added and why.
- Diagnose a denial from the audit record and the failing syscall, then add the narrowest rule. Do not answer a denial with `seccomp=unconfined`.
- Seccomp does not replace capabilities: a syscall may be allowed but still fail because the capability is absent. Test the real operation.

## AppArmor and SELinux

| Host LSM | What Docker does | How to verify | Correct response to denial |
|---|---|---|---|
| AppArmor | Loads a generated `docker-default` profile; a custom profile is selected with `--security-opt apparmor=<profile>` | `aa-status`, `docker info` security options, audit lines in `dmesg` | Fix the profile rule or path; keep enforce mode |
| SELinux | Applies a process label; `--security-opt label=type:<type>` selects a type and `label=level:<level>` selects a level | `docker info`, `ps -eZ`, host audit log | Fix the label, volume relabel (`:z` or `:Z`) or policy; keep enforcing |

- `--security-opt label=disable` removes the SELinux process label. It is a deliberate reduction in isolation, not a debugging default.
- `:z` marks a volume shared between containers; `:Z` marks it private to one container. Relabelling a host directory changes host metadata; confirm ownership and scope first.
- Docker's own documentation notes that SELinux `AF_VSOCK` blocking depends on host SELinux userspace and policy versions. Confirm the host version before claiming the control exists.
- A container cannot manage the host LSM from inside. If `getenforce` looks disabled inside the container, check the host.

## Namespaces and devices

| Option | What it exposes | Decision rule |
|---|---|---|
| `--pid=host` | All host processes, signal and ptrace surface | Reject for workloads; use host telemetry or a debug copy |
| `--network=host` | Host interfaces, ports and traffic | Only for a documented network appliance; otherwise publish narrowly |
| `--ipc=host` | Host shared memory and semaphores | Reject unless a legacy workload proves the need |
| `--uts=host` | Host hostname and domain name | Reject; it allows host identity changes in some configurations |
| `--userns=host` | Disables daemon user-namespace remapping for that container | Only for a documented incompatibility; record the reason |
| `--device` | A host device node with `r`, `w`, `m` permissions | Grant the specific node with the minimum permission; never `--privileged` |
| `--device-cgroup-rule` | A broader device class | Avoid; it reopens the device surface the specific grant closed |

## Filesystem checklist

- [ ] Root filesystem read-only (`--read-only`) unless the image genuinely writes outside declared paths.
- [ ] Writable paths declared explicitly: `--tmpfs /tmp:rw,noexec,nosuid,size=<bound>` or a named volume.
- [ ] Host bind mounts are narrow, read-only where possible, and use `noexec`, `nosuid` and `nodev` when the content is data rather than executables.
- [ ] No bind mount of `/`, `/etc`, `/proc`, `/sys`, `/dev`, `/var/lib/docker` or a runtime socket.
- [ ] Volume ownership matches the runtime UID, including when `userns-remap` is enabled.
- [ ] Image layers contain no secret, private key or build credential; build secrets use a secret mount.
- [ ] Writable mounts have a size or quota boundary owned with `docker-operations` and `linux-storage`.

## Denied-path test matrix

Run these in a disposable environment, not production. Record the command, the expected failure and the actual result.

| Test | Expected with hardening | Evidence |
|---|---|---|
| Write outside declared paths | Read-only filesystem error | Exit status and message |
| `sudo`, `su` or a setuid binary | Blocked by `no-new-privileges` | Exit status |
| Mount a filesystem | `EPERM` without `CAP_SYS_ADMIN` | Exit status |
| Open a raw socket | Denied without `CAP_NET_RAW` or by seccomp | Exit status |
| Connect to the daemon socket | No socket present, or proxy denies the call | Connection error or proxy log |
| Read a host path outside the mount | Not present in the container | `ls`/open failure |
| Trigger a blocked syscall | `EPERM`/`ENOSYS` from seccomp | Application log |
| Required bind, read, write and connect | Success | Application health and a real request |

If an allowed-path test fails, the change is not complete regardless of how many denied tests pass.

## Rollout and rollback

1. Save the current run configuration, image digest and Compose file revision.
2. Apply one layer in a disposable environment and run the allowed-path test.
3. Add the denied-path tests and record the results.
4. Recreate the container; security options are mostly creation-time and are not changed by `docker update`.
5. Verify health, logs and one real request before removing the previous configuration.
6. If the workload breaks, restore the previous digest and configuration, then diagnose which layer caused it. Do not remove several controls at once.

## Sources

- Docker, *Docker Engine security* — capabilities, namespaces, daemon surface and user namespaces. <https://docs.docker.com/engine/security/> — accessed 2026-12-08.
- Docker, *Seccomp security profiles for Docker* — allowlist model, default profile and per-container selection. <https://docs.docker.com/engine/security/seccomp/> — accessed 2026-12-08.
- Docker, *AppArmor security profiles for Docker* — `docker-default`, custom profiles, `aa-status` and `dmesg`. <https://docs.docker.com/engine/security/apparmor/> — accessed 2026-12-08.
- Docker, *docker container run* — `--cap-add`, `--cap-drop`, `--security-opt`, `--read-only`, `--tmpfs`, `--device`, namespace flags, `:z`/`:Z`. <https://docs.docker.com/reference/cli/docker/container/run/> — accessed 2026-12-08.
- Docker, *Isolate containers with a user namespace* — remapping, subordinate ranges and incompatibilities. <https://docs.docker.com/engine/security/userns-remap/> — accessed 2026-12-08.
- Open Container Initiative, *Runtime specification — configuration* — capability sets, `noNewPrivileges`, `apparmorProfile`, `selinuxLabel`, read-only root. <https://github.com/opencontainers/runtime-spec/blob/main/config.md> — accessed 2026-12-08.
- Linux man-pages, *capabilities(7)* — capability definitions, sets and the `CAP_SYS_ADMIN` warning. <https://man7.org/linux/man-pages/man7/capabilities.7.html> — accessed 2026-12-08.

# Container security failure modes and containment

## When to load this reference

Load when a container is suspected of escaping, a privilege or socket exposure is found, a secret may have leaked, an LSM or seccomp denial is blocking a workload, or someone proposes deleting a container during an investigation. Preserve evidence before changing state.

## Triage table

| Symptom | Likely control | Immediate action | Evidence to preserve |
|---|---|---|---|
| Container can create or control other containers | Daemon socket mount or remote API access | Remove the socket from the workload; review containers and images created through it | Daemon audit or API logs, created object IDs, image list |
| Host files modified from a container | Writable host bind mount, `--privileged`, host namespace | Stop writes, narrow or unmount the path, identify the UID and process | File metadata, mount table, shell history if authorised, logs |
| Container has all capabilities | `--privileged` or broad `--cap-add` | Recreate with the minimum capability set; do not `docker update` a live security change | Inspect output, OCI config, process status |
| Host processes or interfaces visible | `--pid=host`, `--network=host`, `--ipc=host` | Remove the host namespace; use a host collector or proxy | Namespace links, process list, connection table |
| Secret printed in logs, inspect or history | Environment value, build argument, image layer | Stop using the value, revoke and rotate, then remove the source | Log location, image digest, access records — never the value |
| Application fails with `EPERM` after hardening | Capability, seccomp or LSM | Identify the specific denial; add the narrow rule or fix the label | Audit record, syscall, profile name, failing path |
| Container starts only with `--privileged` | Image assumes host access | Treat as a design defect; find the operation and move it out of the workload | Entrypoint, startup logs, required device or mount |
| Registry credential readable | Base64-encoded `config.json` credential or broad file mode | Move to a credential store, restrict access, rotate the token | File mode, owner, registry audit log |

## Escape scenarios

### Daemon socket

The socket is the highest-value target. A container with it can mount the host root into a new privileged container and read or modify anything. Removing the mount is the only reliable fix for an untrusted workload; a proxy is appropriate only when a narrow, reviewed API subset is genuinely needed.

### Privileged mode

`--privileged` enables all capabilities, disables the default seccomp and AppArmor profiles, disables the SELinux process label, grants all devices and makes `/sys` and cgroup mounts writable. It is not "root inside the container"; it is broad host-level access. Replace it with the specific capability, device or host service the workload needs.

### Host namespaces and mounts

- `--pid=host` exposes host processes and the signal/ptrace surface.
- `--network=host` exposes host interfaces, ports and traffic, and can bypass published-port isolation.
- `--ipc=host` exposes host shared memory and semaphores.
- `--uts=host` shares host identity and can allow hostname changes.
- A bind mount of `/`, `/etc`, `/proc`, `/sys`, `/dev`, `/var/lib/docker` or a runtime socket defeats the filesystem boundary.
- `--device` grants the node with read, write and `mknod` by default; narrow it with the `rwm` suffix.

### Kernel and runtime

Containers share the host kernel. A kernel vulnerability, a runtime vulnerability or a device driver bug can turn a confined container into a host compromise. This is why defence in depth matters: a non-root process, dropped capabilities, seccomp, LSM, a read-only filesystem and a user namespace each raise the cost. Patch the host through `linux-security`; do not treat a container as a virtual machine.

## Secret exposure

1. Do not repeat, test or paste the value. Report the location, type and time window.
2. Revoke or disable the credential first. Rotation before cleanup prevents the exposed value from remaining valid.
3. Check access logs for use from unexpected identities, addresses or times.
4. Remove the value from the image, build argument, environment, Compose file, CI variable and logs. Rebuild the image from a clean base; deleting a layer does not remove history.
5. Preserve non-secret evidence before deleting containers, images or logs.
6. Record the rotation, the denial check and the residual copies that could not be removed.

A secret found in a container environment is visible to every process in that container and to anyone who can inspect it. A secret found in an image layer is disclosed to anyone who can pull the image. Both require rotation, not just relocation.

## Seccomp and LSM denial

| Evidence | Meaning | Action |
|---|---|---|
| `seccomp` audit record naming a syscall | The profile denied the call | Add the narrowest rule for that syscall and argument set; retest |
| AppArmor `DENIED` line in `dmesg` | The profile blocked a path, capability or operation | Adjust the profile or the path; keep enforce mode |
| SELinux `avc: denied` in the host audit log | The label or policy blocked access | Fix the label, volume relabel or policy; keep enforcing |
| `Operation not permitted` with no audit record | Likely a missing capability or a read-only filesystem | Check the capability set and mount options before touching seccomp |
| Works as root but not as the runtime user | File ownership or permission problem | Fix ownership or use a group; do not add `CAP_DAC_OVERRIDE` |

Never respond by setting the host LSM to permissive, removing the container profile, adding `CAP_SYS_ADMIN` or disabling seccomp globally. Those changes hide the denial and remove a boundary.

## Compromise containment checklist

The user performs these actions. This skill defines the order and the evidence.

- [ ] Declare the incident owner and the communication channel.
- [ ] Isolate the container's network path without destroying its filesystem.
- [ ] Preserve container configuration, image digest, mounts, process list and logs.
- [ ] Capture host-side evidence: daemon events, audit records, network connections and file metadata.
- [ ] Identify other containers, volumes and host paths reachable from the compromised workload.
- [ ] Rotate credentials that the container could read.
- [ ] Do not remove, prune or recreate the container until the evidence is captured and the incident owner agrees.
- [ ] Rebuild from a known-good digest rather than patching a suspect container in place.
- [ ] Record the containment decision, the evidence location and the remaining risk.

## Destructive actions to refuse

- `docker system prune -a --volumes` during an incident or disk-pressure event; it removes stopped containers, unused networks, anonymous volumes, unused images and build cache.
- Deleting a container, image or volume that holds the only copy of evidence or state.
- `chmod 666 /var/run/docker.sock` or adding an application user to the `docker` group to "make it work".
- Disabling TLS verification, publishing the daemon on a public interface, or removing client-certificate checks.
- Adding `--privileged`, `CAP_SYS_ADMIN`, `--pid=host` or a host-root mount to satisfy a health check.
- Rotating a credential without confirming the old value is denied afterwards.

## Reporting

State: what was found, which control failed, what evidence was preserved, what was rotated, what the user must still do, and what could not be verified. Use locations and types, never secret values. Do not describe an unexecuted containment step or an unrun denial test as complete.

## Sources

- Docker, *Docker Engine security* — daemon surface, capability defaults, user namespaces and kernel sharing. <https://docs.docker.com/engine/security/> — accessed 2026-12-08.
- Docker, *Seccomp security profiles for Docker* — deny-by-default allowlist and per-container profile selection. <https://docs.docker.com/engine/security/seccomp/> — accessed 2026-12-08.
- Docker, *AppArmor security profiles for Docker* — `DENIED` records, `aa-status` and `dmesg`. <https://docs.docker.com/engine/security/apparmor/> — accessed 2026-12-08.
- Docker, *Protect the Docker daemon socket* — why socket and client keys are root-equivalent, and the TLS/SSH options. <https://docs.docker.com/engine/security/protect-access/> — accessed 2026-12-08.
- Docker, *docker container run* — `--privileged` effects, host namespaces, device permissions and security options. <https://docs.docker.com/reference/cli/docker/container/run/> — accessed 2026-12-08.
- Docker, *docker system prune* — exactly what `-a` and `--volumes` remove. <https://docs.docker.com/reference/cli/docker/system/prune/> — accessed 2026-12-08.

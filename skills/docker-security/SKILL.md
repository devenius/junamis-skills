---
name: docker-security
description: "Harden the Docker runtime boundary: daemon and socket trust, rootless and user namespaces, Linux capabilities, seccomp, AppArmor or SELinux, read-only root filesystems, device and host-namespace exposure, runtime secret injection and rotation, and image trust, provenance and scanning limits. Use when reducing a container's privilege, reviewing an escape surface, or deciding what a signature or scan actually proves."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: docker
  category: infrastructure-devops
  kind: capability
---

# Docker security

## Purpose and activation

Outcome: a container whose effective privilege matches the work it must do, whose escape surface is named, whose secrets are delivered and rotated outside the image, and whose image identity and provenance were verified to a recorded level. A container is a set of namespaces, cgroups, capabilities and LSM labels around a shared kernel. The boundary is real but thin: privileged mode, a host namespace, a writable host path or the daemon socket removes it.

Activate this skill when:

- A container runs as root, uses `--privileged`, mounts `/var/run/docker.sock` or can write a host path.
- You must design a least-privilege runtime for a workload that needs, for example, to bind a low port and read one secret.
- A workload needs a Linux capability or a device, and you must choose between a capability, a device, a sidecar and a host service.
- You must define image trust and pull policy: digest pinning, registry authentication, signature or attestation verification and failure behaviour.
- You are reviewing an escape surface, preparing containment for a suspected compromise, or checking a runtime against a hardening baseline.

## When not to use

- **Dockerfile structure, base image, layers or runtime user.** Use `docker-images`; this skill consumes the image contract.
- **Compose service wiring, networks, volumes, `depends_on` or overrides.** Use `docker-compose`; this skill reviews the security options applied there.
- **CPU, memory, pids, ulimits, logging, restart policy or backups.** Use `docker-operations`, even when the flag is set at run time.
- **Host SSH, sudo, users, patching or host-wide LSM policy.** Use `linux-security`; host kernel and cgroup evidence belongs to `linux-system`.
- **Secret storage design, rotation policy or leak response.** Use `security-secrets`; this skill covers the container injection boundary.
- **The organisation-wide SBOM, signing and vulnerability programme.** Use `security-supply-chain`; this skill verifies one image at the runtime boundary.
- **Kubernetes RBAC, Pod Security Admission or admission controllers.** Use `kubernetes-security` (planned).
- **An authorised penetration test or exploit development.** Out of scope without written authorisation, an isolated target and rules of engagement.
- **Changing the production daemon, recreating a container or rotating a live credential.** The user performs it; this skill produces the reviewed change and the evidence.

## Project discovery

Record what is actually running. Do not print secret values while inspecting.

| Area | Evidence to collect |
|---|---|
| Engine and client | `docker version`, `docker context show`, Engine API version, daemon rootless or rootful, remote context. |
| Host platform | Distribution and release, kernel, cgroup v1 or v2, active LSM and enforcement mode, user-namespace support. |
| Container runtime | `runc`, crun or another OCI runtime, orchestrator or Compose version, deployment mechanism. |
| Image identity | Registry, repository, tag, digest, signature or attestation, SBOM and scan result. Do not trust the tag alone. |
| Process privilege | Container user and group, `no-new-privileges`, effective and bounding capabilities, seccomp profile, AppArmor or SELinux label. |
| Filesystem | Read-only root or not, writable mounts, bind sources, mount options, volumes and ownership. |
| Namespaces and devices | `pid`, `ipc`, `network`, `uts` and user namespace mode; `--device` entries and device cgroup rules. |
| Network exposure | Published ports and bind addresses, user-defined networks, egress path, host networking. |
| Secrets | Environment variables, file mounts, orchestrator secrets, secret manager, rotation owner and last rotation. |
| Registry trust | Private registry TLS, credential helper or store, pull policy, tag immutability, mirror or proxy. |
| Acceptance | The required access list, the residual risk owner and the checks that will close the task. |

Reference version anchors verified 2026-12-08 (Engine 29.10.1, Compose 5.8.1, kernel 7.3.8/6.18.67) are orientation only. Confirm the installed versions, because distribution backports, Docker Desktop and managed platforms differ. Mark preview or release-candidate behaviour explicitly.

## Workflow

1. **Discover read-only.** Capture `docker inspect`, `docker info`, effective security options and the host LSM. Redact environment values and registry credentials before sharing output.
2. **Map required access.** List what the workload must read, write, connect to, bind and execute. Separate genuine requirements from defaults, inherited image behaviour and convenience flags.
3. **Name the escape surface.** Flag privileged mode, socket mounts, host namespaces, broad devices, writable host paths, added capabilities, disabled seccomp or LSM, and root with access to host resources.
4. **Apply least privilege in layers.** Non-root user first, then `no-new-privileges`, drop all capabilities and add only the needed one, keep the default or a tight seccomp profile, enforce the LSM, and make the root filesystem read-only with explicit writable mounts.
5. **Choose the smallest mechanism.** Use the table below before granting a capability or a host resource.
6. **Fix secrets.** Move values out of environment variables and image layers into a file mount or secret manager. Confirm the value is absent from `docker inspect`, process arguments, logs and image history. Rotate anything exposed.
7. **Verify provenance.** Pin the digest, verify the signature or attestation with the project's chosen mechanism, check the registry and record what was and was not verified. A signature is not a vulnerability assessment.
8. **Test both paths.** Attempt a write outside the allowed paths, a privileged operation, a socket connection and a capability use that should fail. Confirm the application's required operations still succeed.
9. **Review the host boundary.** Confirm the daemon socket is not exposed to untrusted users, remote API access uses TLS or SSH, user-namespace and LSM settings are intentional, and host paths are mounted read-only and narrowly.
10. **Plan containment and stop.** Define how to stop, isolate, snapshot and investigate a compromised container without deleting evidence. Report the delta, evidence, residual risk and the exact change the user must perform.

### Smallest mechanism for a requirement

| Requirement | Prefer | Avoid |
|---|---|---|
| Bind a port below 1024 | `CAP_NET_BIND_SERVICE`, or bind a high port behind a proxy | Running as root or `--privileged` |
| Read one configuration value | Read-only file mount or secret manager | `ENV`, build argument, image layer |
| Access a specific device | `--device` with the narrowest `rwm` permission | `--privileged`, broad device cgroup rule |
| Inspect host processes | Host-level metrics or a read-only diagnostic path | `--pid=host` in the workload |
| Mount a filesystem | Restructure the image or use a volume prepared by the host | `CAP_SYS_ADMIN` |
| Change time or network settings | Host service or sidecar with a narrow role | `CAP_SYS_TIME`, `CAP_NET_ADMIN` in the app |
| Debug a running app | A disposable debug container or a copied artefact | Long-lived debug tools in production |

### Capability and isolation defaults

- Docker starts containers with a restricted capability allowlist. Read the effective set from the container, OCI config or `docker inspect`; do not assume the default list.
- `--cap-drop=ALL` followed by the minimum `--cap-add` is the reviewable baseline. A capability is a privilege grant, not a configuration toggle.
- `--privileged` enables all capabilities, disables the default seccomp and AppArmor profiles, disables the SELinux process label, grants all devices, and makes `/sys` and cgroup mounts read-write. Treat it as host-level trust.
- `no-new-privileges` stops set-user-ID and file-capability gains such as `su` and `sudo`; it also lets seccomp filters apply after privilege drop.
- Seccomp's default profile is a compatibility-oriented allowlist. A custom profile must be tested against every workload path, including 32-bit and architecture-specific syscalls.
- AppArmor and SELinux are separate boundaries from capabilities. Diagnose the denial from the audit log and fix the label or profile; never switch the host LSM to permissive or remove the profile to make an image start.
- User-namespace remapping maps container root to an unprivileged host range. It is incompatible with `--pid=host`, `--network=host` and `--privileged` unless the container explicitly opts out with `--userns=host`; volume ownership must be planned.
- Rootless mode runs the daemon and containers without root, using subordinate UID/GID ranges and `newuidmap`/`newgidmap`. It changes port binding, cgroup delegation, volume ownership and some runtime features; verify the workload before recommending it.

## Correctness, security and performance

**Correctness**

- Review the effective configuration, not the intended one. The image may set a user, entrypoint or health check that the run command overrides.
- A hardening change is correct only when the required operation still works and the denied operation now fails. Record both results.
- Read-only root filesystems require explicit writable paths for caches, sockets, PID files and temporary data. Use `tmpfs` with `noexec`, `nosuid` and a size bound where appropriate.
- User-namespace remapping changes on-disk ownership. Verify image compatibility, volume access and backup/restore before enabling it on an existing host.
- Mounts are not isolated by default. A bind mount of `/`, `/etc`, a container runtime socket or a device node can defeat every other control.

**Security**

- The daemon socket is root-equivalent. A container that can reach it can start a privileged container, read host secrets or delete workloads. Remove the mount or use a narrowly scoped API proxy with an explicit allowlist.
- Remote daemon access over TCP is permitted if configured, but a listener without TLS is unauthenticated and effectively host root. Use mutual TLS with client authentication or SSH and restrict the network path. Remove any unauthenticated listener, and never disable TLS verification to make a client connect.
- Secrets in environment variables are visible in inspect output, child processes, crash dumps and some log drivers. Prefer a restricted file mount or runtime secret retrieval.
- Build-time secrets belong in BuildKit secret mounts, not `ARG` or `COPY`. Build arguments and layers are recoverable from the image.
- Never weaken isolation to satisfy a check: no `seccomp=unconfined`, no `label=disable`, no added `SYS_ADMIN`, no host namespace and no world-writable host mount as a shortcut.
- If a secret is exposed, stop, report the location and type without printing the value, and require rotation before cleanup.

**Performance**

- Seccomp and LSM checks are syscall-path costs; do not claim a latency impact without measuring the workload's syscall profile.
- Signature verification, SBOM generation and scanning add build or admission time. Measure the pipeline and cache safely rather than removing the gate.
- A debug sidecar, proxy or log agent consumes CPU, memory and file descriptors. Include it in the resource budget owned by `docker-operations`.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Socket escape | A workload container can create or control containers | Remove the socket mount, rotate any exposed credentials, review containers and images created through it, then scope a proxy if access is genuinely required. |
| Privileged container | `--privileged` in the run configuration or Compose file | Replace with the specific capabilities and devices; test the denied operations before redeploying. |
| Host namespace leakage | Host PIDs, interfaces or hostname visible in the container | Remove `--pid=host`, `--network=host` or `--uts=host`; use a collector or proxy outside the workload. |
| Root on a writable host mount | Container root can modify host files | Use a non-root UID, a narrow path, read-only mount and correct ownership; audit what was written. |
| Overly strict seccomp | Application crashes on a legitimate syscall | Identify the denied syscall from the audit or trace evidence, add the specific rule or use a maintained profile, and retest. |
| LSM denial | Permission denied only on one host or after relabel | Read the AppArmor or SELinux audit record, fix the label or profile, and keep enforcement on. |
| Secret in environment or layer | Value visible in inspect, history or logs | Treat as disclosed, rotate first, move to a file or manager, rebuild the image and purge the old artefact. |
| Trusted tag, untrusted content | Image is signed or official-looking but unpatched | Keep provenance and scanning separate; pin the digest and record the residual vulnerability decision. |
| Registry credential leak | Credential helper or `config.json` readable too broadly | Restrict permissions, move to a credential store, rotate the token and review registry audit logs. |
| Incident destruction | Container removed before evidence capture | Isolate the network, snapshot or preserve the filesystem and logs, then investigate; do not prune. |

Report a blocked control as blocked: name the missing host permission, kernel feature, registry capability or owner decision. Never present an unrun denial test as passed.

## Verification and completion criteria

- Effective user, groups, capabilities, seccomp profile and LSM label read from the running container and recorded.
- Privileged mode and daemon-socket exposure removed, or explicitly justified with compensating controls and an owner.
- Required binds, files, devices and network paths work; at least one forbidden write, capability use and socket connection fail.
- Root filesystem read-only where feasible, with each writable path justified and bounded.
- Secrets absent from the image, environment, inspect output, arguments and logs; exposed values rotated.
- Image pinned by digest; signature, attestation, SBOM and scan results recorded with the verification identity and the unverified gaps.
- `docker info` security options match the intended host configuration, including rootless or userns mode and LSM enforcement.
- Containment procedure and evidence-preservation steps documented.
- Residual risk, unavailable controls and every production action left to the user stated in the report.

Complete when the requester can answer from the record: what can this container reach, why does it need each privilege, what fails if it is compromised, and who accepts the remaining risk.

## Related first-party skills

- `docker` — container model, engine context and child selection.
- `docker-images` — image construction, base pinning and non-root runtime contract.
- `docker-compose` — service configuration where security options, secrets and networks are applied.
- `docker-operations` — resource limits, logging, graceful shutdown and incident recovery.
- `linux`, `linux-system`, `linux-security` — host kernel, cgroups, namespaces, LSM, SSH, patching and host hardening.
- `linux-storage`, `linux-networking` — volume backing store, host paths, published ports and egress segmentation.
- `security`, `security-auditing` — threat framing and independent evidence review.
- `security-secrets` — credential inventory, storage, rotation, revocation and redaction.
- `security-supply-chain` — SBOM, signing, provenance policy and vulnerability triage.
- `devops`, `devops-ci-cd`, `devops-deployment` — build, promotion and deploy gates around the verified image.
- `observability` — audit events, runtime detection and alerting.
- `reliability`, `performance` — containment, recovery and measured cost of controls.
- `kubernetes` (planned), `kubernetes-security` (planned), `cloud` (planned) — the equivalent boundary when the workload moves.

Load only the skills that own the control. A runtime-hardening change normally needs this skill; add `linux-security` when host policy must change.

## External recommendations

None. No third-party hardening script, seccomp profile, scanner image, policy bundle or hardened base image is recommended or bundled. The first-party fallback is this skill, its references and the official Docker, OCI, Linux and registry documentation cited below. Any third-party artefact is an unpinned dependency to review under `security-supply-chain`, and no external recommendation can carry authorisation for a production change.

## Sources

- Docker, *Docker Engine security* — namespaces, cgroups, daemon attack surface, capabilities and user namespaces. <https://docs.docker.com/engine/security/> — accessed 2026-12-08.
- Docker, *Seccomp security profiles for Docker* — default allowlist, custom profiles and blocked syscalls. <https://docs.docker.com/engine/security/seccomp/> — accessed 2026-12-08.
- Docker, *Isolate containers with a user namespace* — `userns-remap`, subordinate IDs and limitations. <https://docs.docker.com/engine/security/userns-remap/> — accessed 2026-12-08.
- Docker, *Rootless mode* — prerequisites, subordinate ranges and operational differences. <https://docs.docker.com/engine/security/rootless/> — accessed 2026-12-08.
- Docker, *docker container run* — `--cap-add`/`--cap-drop`, `--security-opt`, `--privileged`, `--read-only`, `--device`, namespace and stop options. <https://docs.docker.com/reference/cli/docker/container/run/> — accessed 2026-12-08.
- Docker, *AppArmor security profiles for Docker* — `docker-default`, custom profiles and denial diagnosis. <https://docs.docker.com/engine/security/apparmor/> — accessed 2026-12-08.
- Docker, *Protect the Docker daemon socket* — SSH and mutual-TLS access, certificate handling. <https://docs.docker.com/engine/security/protect-access/> — accessed 2026-12-08.
- Docker, *Content trust in Docker* — signing model and the documented Notary v1 retirement and 2026-12-08 service shutdown. <https://docs.docker.com/engine/security/trust/> — accessed 2026-12-08.
- Docker, *Build attestations* — provenance and SBOM attestations, in-toto format and image-store requirements. <https://docs.docker.com/build/attestations/> — accessed 2026-12-08.
- Open Container Initiative, *Runtime specification — configuration* — `root.readonly`, capabilities, `noNewPrivileges`, AppArmor profile and SELinux label. <https://github.com/opencontainers/runtime-spec/blob/main/config.md> — accessed 2026-12-08.
- Linux man-pages, *capabilities(7)* — capability meanings, bounding/ambient sets and the danger of `CAP_SYS_ADMIN`. <https://man7.org/linux/man-pages/man7/capabilities.7.html> — accessed 2026-12-08.

The pages above are living documentation. Flags, defaults, profile contents and retirement dates change; confirm them against the installed Engine, client and host distributions before making a version-specific claim. The version anchors in this revision were checked 2026-12-08 but were not verified on the target host.

## Reference map

| File | Load when |
|---|---|
| [Runtime hardening](references/runtime-hardening.md) | You are setting user, capabilities, seccomp, LSM, namespaces or read-only filesystems and need the layer order and denied-path tests. |
| [Socket and secrets](references/socket-and-secrets.md) | Daemon-socket trust, TLS, rootless or userns design, secret injection or rotation is the question. |
| [Provenance](references/provenance.md) | You need digest pinning, registry trust, signature or attestation verification, SBOM limits or pull policy. |
| [Failure modes](references/failure-modes.md) | An escape, privilege grant, secret exposure, LSM denial or suspected compromise is in front of you. |
| [Sources](references/sources.md) | You need the dated source register and the boundary between verified and assumed claims. |

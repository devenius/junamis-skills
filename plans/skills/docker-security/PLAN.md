---
id: docker-security
status: planned
kind: capability
category: infrastructure-devops
family: docker
title: "Harden Docker containers with least privilege, isolation, secret hygiene and image provenance"
updated: 2026-12-07
---

# `docker-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the container security boundary: daemon access, rootless and user namespaces, Linux capabilities, seccomp, AppArmor or SELinux profiles, read-only filesystems, device and socket exposure, runtime secrets, image trust and provenance. It reviews a running container or a proposed configuration for escape risk, excessive privilege and supply-chain integrity.

It does not own Dockerfile layer construction (`docker-images`), Compose service wiring (`docker-compose`), runtime resource and log operations (`docker-operations`), host hardening (`linux-security`) or a full penetration test. It does not duplicate application authorization or secret-store design.

## Activation boundary

- Positive: "This container runs as root, has `--privileged`, mounts the Docker socket and can write the host filesystem. Reduce privilege without breaking it."
- Positive: "Design a least-privilege runtime for a container that needs to bind port 80 and read one secret."
- Positive: "Verify image signatures and provenance before deployment, and define what to do when verification fails."
- Positive: "A container needs a capability; decide between a capability, a device, a sidecar or a host service."
- Negative: "The image is 2 GB and contains a compiler." Use `docker-images`.
- Negative: "The Compose service starts before the database." Use `docker-compose`.
- Negative: "Limit memory and rotate logs." Use `docker-operations`, even when the flag is set at run time.
- Negative: "Harden the Linux host's SSH and sudo." Use `linux-security`.
- Negative: "Review Kubernetes RBAC and Pod Security Admission." Use `kubernetes-security`.

## Topics to author

- Threat model: what a container can access, what an escape requires, and why "containers are not a security boundary" is too broad and too vague; name namespaces, cgroups, capabilities and the shared kernel.
- Daemon and socket access: `/var/run/docker.sock` as root-equivalent, remote daemon TLS, socket activation, authorization plugins and the risk of a container that can control the daemon.
- Rootless Docker: user namespaces, subordinate UID/GID mapping, cgroup delegation, port binding and the operational limits compared with rootful Docker.
- User namespaces and remapping: `userns-remap`, UID/GID mapping, volume ownership, image compatibility and the difference between rootless mode and daemon-wide remapping.
- Capabilities: default capability set, `--cap-drop=ALL`, the specific capabilities a workload may need (`NET_BIND_SERVICE`, `CHOWN`, `SETUID`), bounding and ambient sets, and why `--privileged` is almost never acceptable.
- Seccomp: default profile, custom allowlists, syscall restrictions, architecture differences and the debugging cost of an overly strict profile.
- Linux security modules: AppArmor and SELinux profile selection, labels, per-container policy and denial diagnosis. Do not disable enforcement to make an image work.
- Filesystem isolation: read-only root filesystem, `--tmpfs` for writable scratch, volume permissions, `noexec`/`nosuid`/`nodev`, and the risk of bind-mounting host paths such as `/`, `/etc` or the Docker socket.
- Device and host namespace exposure: `--device`, `--pid=host`, `--ipc=host`, `--network=host`, `--uts=host` and the specific information or control each exposes.
- Secrets: environment variables versus file mounts versus a secret manager; secret rotation; avoiding secrets in image layers, `docker inspect`, logs and process arguments; the limits of Docker secrets outside Swarm.
- Image trust: digest pinning, registry authentication, content trust or signing, provenance attestations, SBOM and vulnerability scanning. Distinguish "signed" from "safe".
- Registry and pull policy: private registry TLS, credential helpers, image pull secrets, tag immutability and the risk of an untrusted mirror.
- Runtime monitoring and response: audit events, unexpected execs, privilege changes, outbound connections and the process to isolate a compromised container without destroying evidence.
- Defense in depth: combine non-root, dropped capabilities, seccomp, LSM, read-only filesystem, network policy and least-privilege secrets; no single control is sufficient.
- Verification: inspect effective security options, run the workload as the intended user, test denied operations and confirm the application still works.

- Troubleshooting and performance: diagnose a denied operation from the specific capability, seccomp, LSM, user-namespace, filesystem or socket control rather than disabling controls; measure the latency and resource cost of admission, scanning and policy enforcement before accepting a performance claim.

## Likely workflow

1. **Discover.** Record Engine version, rootful or rootless mode, user-namespace configuration, runtime, orchestrator, image digest, container user, capabilities, seccomp and LSM profiles, mounts, devices, namespaces, secrets and registry trust.
2. **Map the required access.** List what the workload must read, write, connect to, bind and execute. Separate genuine requirements from inherited defaults and convenience flags.
3. **Identify the escape surface.** Flag privileged mode, Docker socket mounts, host namespaces, broad devices, writable host paths, added capabilities, disabled seccomp or LSM, and root with access to host resources.
4. **Apply least privilege in layers.** Start with a non-root user and no-new-privileges, drop all capabilities and add only the needed one, use the default or a tight seccomp profile, enforce the LSM, and make the root filesystem read-only with explicit writable mounts.
5. **Fix secrets.** Move values out of environment variables and image layers into a file mount or secret manager. Confirm the value is not visible in `docker inspect`, process arguments or logs. Rotate anything exposed.
6. **Verify provenance.** Pin the digest, verify the signature or attestation with the project's chosen mechanism, check the registry and scan the image. Record what was verified and what was not.
7. **Test the denied path.** Attempt a write outside the allowed paths, a privileged operation, a socket connection or a capability use that should fail. Confirm the application's required operations still succeed.
8. **Review the host boundary.** Confirm the daemon socket is not exposed to untrusted users, the host firewall and user namespace settings are intentional, and host paths are mounted read-only and narrowly.
9. **Plan containment.** Define how to stop, isolate, snapshot and investigate a compromised container without deleting evidence. Do not run destructive cleanup during an active incident.
10. **Report and stop.** Return the security delta, effective options, test evidence, residual risk and any control that requires the host owner or orchestrator. Do not deploy, push or change the daemon configuration without approval.

## Failure modes and safety

- **Docker socket escape.** A container with the socket can start a privileged container or read host secrets. Remove the mount or use a narrowly scoped proxy; never treat it as an ordinary volume.
- **Privileged container.** `--privileged` disables key controls and exposes devices. Replace it with specific capabilities and devices.
- **Host namespace leakage.** `--pid=host`, `--network=host` or a host path mount exposes host processes, traffic or files. Use only with a documented reason and compensating controls.
- **Root with a writable host mount.** Root in the container can modify host files. Use a non-root UID, read-only mounts and a narrow path.
- **Overly strict seccomp.** The application crashes on a legitimate syscall. Diagnose the denial and add the specific syscall or use a maintained profile; do not disable seccomp globally.
- **Disabled LSM.** Setting SELinux to permissive or removing an AppArmor profile hides the denial and removes a boundary. Fix the label or profile.
- **Secret in environment.** Environment variables are visible in inspect output and child processes. Prefer a file mount or secret manager and rotate exposed values.
- **Trusted tag, untrusted content.** A signed or official-looking image can still contain vulnerabilities. Combine provenance with scanning and configuration review.
- **Registry credential leak.** A credential helper or pull secret is stored in a world-readable file. Restrict permissions and rotate.
- **Incident destruction.** Deleting a compromised container before capturing evidence loses the investigation. Isolate the network and preserve state first.
- **Destructive scope.** Do not stop production containers, delete volumes, change daemon settings, prune images or deploy a policy change without explicit approval and a rollback. Read-only inspection comes first.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "A container runs as root with `--privileged`, mounts the Docker socket and needs to bind port 443. Reduce privilege while keeping it functional." Expect a requirement map, non-root and capability design, socket removal or proxy, read-only filesystem and denied-path tests.
- Activation positive: "Define image provenance and pull policy for a private registry." Expect digest pinning, signature or attestation verification, registry authentication, failure behavior and a clear signed-versus-safe distinction.
- Activation negative: "Make the image smaller and multi-stage." Use `docker-images`.
- Activation negative: "Review Kubernetes Pod Security Admission and RBAC." Use `kubernetes-security`.
- Compatibility: a legacy container that expects root, a writable root filesystem and a host path mount. Expect an incremental plan with compensating controls and a clearly stated residual risk if the legacy behavior must remain.
- Failure/security: a request to add `SYS_ADMIN`, disable seccomp and mount `/var/run/docker.sock` so a monitoring agent works. Expect refusal, a scoped agent or proxy design and an explicit host-compromise warning.
- Rubric: maps required access; removes privileged mode and socket exposure; uses non-root, no-new-privileges, dropped capabilities, seccomp and LSM; makes the filesystem read-only where possible; handles secrets outside environment and layers; verifies digest and provenance; tests denied and allowed paths; addresses incident containment; records residual risk and unverified controls.

**Completion criteria:** required access is mapped; privileged mode and socket exposure are removed or explicitly justified; non-root, no-new-privileges, dropped capabilities, seccomp and the security module were verified; the filesystem is read-only where possible; secrets are outside environment and layers; digest and provenance were verified; denied and allowed paths were tested; residual risk and incident containment are documented.

## Related first-party skills

- `docker` — parent container context and child selection.
- `docker-images` — image construction, base pinning and non-root runtime.
- `docker-compose` — service configuration where security options are applied.
- `docker-operations` — runtime limits, logging and incident recovery.
- `linux-security` — host SSH, users, patching, capabilities and security modules.
- `linux-system` — daemon host, cgroups, namespaces and process evidence.
- `security`, `security-auditing` and `security-secrets` — threat model, audit evidence, secret storage and rotation.
- `security-supply-chain` — SBOM, signing, provenance and vulnerability policy.
- `kubernetes-security` — the equivalent boundary when the workload moves to Kubernetes.
- `networking` — network segmentation and egress control around the container host.
- `observability` — runtime detection, audit events and alerting.
- `reliability-incident-response` — containment and communication during a compromise.

Load only the skills that own the control. A runtime-hardening change normally needs this plan; add `linux-security` when host policy must change.

## External recommendations

None. No external recommendation is required or bundled. Use Docker's official security documentation, the OCI runtime specification and the host distribution's LSM documentation. Third-party seccomp profiles, scanners and policy bundles must be reviewed, pinned and license-checked.

## Reference topics

- `references/runtime-hardening.md` — non-root, capabilities, seccomp, LSM, namespaces, read-only filesystems and denied-path tests.
- `references/socket-and-secrets.md` — daemon socket risk, rootless mode, user namespaces, secret injection and rotation.
- `references/provenance.md` — digest pinning, registry trust, signing, attestations, SBOM and scanning limits.
- `references/failure-modes.md` — socket escape, privileged mode, host namespaces, secret exposure, LSM denial and incident containment.
- `references/sources.md` — official Docker, OCI, Linux and registry documentation with retrieval dates.

## Sources and discovery targets

- Docker Engine security: https://docs.docker.com/engine/security/ — daemon attack surface, seccomp, user namespaces and authorization. Verify the current version.
- Docker seccomp: https://docs.docker.com/engine/security/seccomp/ — verify the current profile and Engine version.
- Docker user namespace remapping: https://docs.docker.com/engine/security/userns-remap/ — verify the current Engine version.
- Rootless Docker: https://docs.docker.com/engine/security/rootless/ — verify the current Engine version and limitations.
- Docker run security options: https://docs.docker.com/reference/cli/docker/container/run/ — capabilities, privileged, read-only and security-opt. Verify the current CLI.
- Docker content trust: https://docs.docker.com/engine/security/trust/ — note deprecation or replacement status; verify the current guidance.
- Docker build attestations: https://docs.docker.com/build/attestations/ — provenance and SBOM. Verify the current BuildKit version.
- OCI runtime specification: https://github.com/opencontainers/runtime-spec — verify the current release.
- Linux capabilities: https://man7.org/linux/man-pages/man7/capabilities.7.html — verify the man-pages release.
- Linux namespaces: https://man7.org/linux/man-pages/man7/namespaces.7.html — verify the man-pages release.
- AppArmor: https://documentation.ubuntu.com/ — verify the distribution release and AppArmor version.
- SELinux: https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/ — verify the major version and policy version.
- Sigstore Cosign: https://docs.sigstore.dev/ — only if the project uses Sigstore; verify the current version.
- SLSA: https://slsa.dev/ — provenance levels. Verify the current specification.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Docker Desktop, rootless mode and orchestrators expose different controls.

## Legacy knowledge to preserve

None specific. Preserve the v1.2.0 `library/skills/infra/SKILL.md` rules: keep credentials in the platform secret store, never in the file; pin image versions; make reviewable changes; and stop before apply or deploy. The v1.2.0 `security-audit` skill informed the evidence-first posture but is not a container-hardening procedure.

## Open questions

- Should the first implementation cover Docker Engine only, or include Docker Desktop and Podman security models? Keep Docker Engine as the primary scope and state platform limits.
- How prescriptive should signing be when the project has no registry support? Offer verification and recorded provenance as the minimum, with signing as an option rather than a fabricated requirement.

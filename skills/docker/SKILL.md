---
name: docker
description: "Establish the Docker engine, client, context, artifact and runtime boundary before container work, then route to image building, Compose composition, security or operations. Use for end-to-end container review, symptom triage across image, composition and runtime, or choosing the right Docker capability. Discovery and validation are read-only; the user runs build, run, push, prune, daemon changes and deploy."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: docker
  category: infrastructure-devops
  kind: framework
---

# Docker

## Purpose and activation

Outcome: a named container workload whose engine, client, context, image identity, runtime contract and deployment boundary are known, with one owning capability selected from evidence rather than guesswork.

Activate this skill when:

- "Containerize this service" or "review our Docker setup" arrives before the work is classified as image, composition, security or operations.
- A project already has a Dockerfile and a Compose file but behaves differently across local, CI and host environments, and the failing layer is unclear.
- You must decide whether a single container, a Compose stack, or an orchestrator is the right target.
- You need to record engine, client, Compose, BuildKit, host and architecture facts before giving version-dependent advice.
- You must audit image identity, persistence, exposure and shutdown across more than one Docker capability.

## When not to use

- **The task is the Dockerfile.** Use `docker-images` for multi-stage structure, base pinning, cache ordering, non-root runtime, entrypoint and reproducibility.
- **The task is service wiring.** Use `docker-compose` for services, networks, volumes, secrets, health conditions, profiles and overrides.
- **The task is privilege and provenance.** Use `docker-security` for socket exposure, rootless mode, capabilities, seccomp, LSMs, read-only root, runtime secrets and signing policy.
- **The task is runtime behaviour.** Use `docker-operations` for limits, OOM, logging, rotation, health, restart, stop signals, backup and recovery.
- **The target is Kubernetes or another orchestrator.** Use `kubernetes` (planned); do not translate Compose habits into cluster manifests.
- **The runtime is Podman, a containerd-only setup or another OCI engine.** This family describes Docker Engine and Compose; do not assume command, daemon or Compose compatibility.
- **The work is host administration.** Use `linux-system`, `linux-networking` or `linux-storage` for the kernel, cgroups, bridge, firewall, disk and service layer beneath Docker.
- **The work is registry or cloud design.** Use `cloud` (planned) or the registry provider for replication, retention, IAM and multi-region architecture.
- **The task is application code, a library upgrade or a feature.** Use the owning language or framework skill; this family only packages and runs it.
- **The task is credential lifecycle.** Use `security-secrets`; this family identifies that a secret must not enter a layer or a Compose file, but does not own rotation.
- **You are asked to build, run, push, prune, delete volumes, change the daemon or deploy without approval.** Stop at a reviewed plan and name the exact command the user may run.

## Project discovery

Read-only discovery comes first. Record what you inspected, what the user reported and what remains unknown.

| Area | What to establish |
|---|---|
| Engine and client | `docker version` client and server versions, API version, whether client and daemon differ. |
| Context and daemon | `docker context show`, `docker info` security options, local versus remote, Docker Desktop versus Engine, rootless or rootful. |
| Build backend | BuildKit/Buildx availability, builder driver, container image store, multi-platform support, CI builder. |
| Compose | Plugin versus standalone binary, version, supported Compose Specification keys, project name, base and override files. |
| Host | Distribution, kernel, cgroup version, architecture, storage driver or container image store, available disk, memory and CPU. |
| Host integration | Firewall backend and Docker-managed rules, bridge and DNS path, NTP/time source, UID/GID mapping (rootless or `userns-remap`), and the daemon's effect on host forwarding and network rules. |
| Project artifacts | Dockerfiles, `.dockerignore`, Compose files, images, build contexts, named volumes, bind mounts and existing tags. |
| Image identity | Registry, repository, tag, digest, base image, build inputs and the commit the artifact should represent. |
| Runtime contract | Command, user, working directory, writable paths, ports, stop signal, health check, configuration inputs and exit codes. |
| Data | Stateful paths, volume ownership, backup method, restore evidence and what may be lost on replacement. |
| Exposure | Published ports, bind addresses, host networking, socket mounts and reachable management interfaces. |
| Target | Single host, Compose on one host, or orchestrator; environment name; who deploys and who accepts risk. |
| Acceptance | The measurable condition that closes the task, plus the evidence the user requires. |

If the daemon is unreachable, work from repository files and reported versions, and mark every runtime claim as inferred.

## Workflow

1. **Freeze the environment.** Record engine, client, API, Compose, BuildKit, host, kernel, cgroup and architecture. Do not substitute the reference version anchors for the installed versions.
2. **Classify the layer.** Separate artifact construction, composition, security policy and runtime operations. Name the evidence for the classification, not only the symptom.
3. **Confirm the deployment boundary.** Decide single container, Compose stack or orchestrator. Stop and route when multi-node scheduling, rolling updates or high availability is required.
4. **Establish artifact identity.** Resolve the image to a digest, record the base image and build inputs, and confirm which digest the running container uses.
5. **Review the safe default.** Non-root numeric user, minimal pinned base, no secrets in layers, dropped capabilities, read-only root where feasible, explicit limits and a tested stop signal.
6. **Map state, exposure and host integration.** Identify writable paths, named volumes or bind mounts, published ports and bind addresses, every socket or device mount, the storage driver or image store, the firewall and DNS path, and the UID/GID mapping.
7. **Select one child.** Use the table below. Add a second only when new evidence crosses the boundary; never load all four for one narrow fix.
8. **Validate configuration read-only.** Use rendered Compose output, image inspection and a disposable environment where the user permits it. State the exact command and result; never invent output.
9. **Test the real path with approval.** With the user running or explicitly approving a disposable run, check start, readiness, a representative request, graceful stop and restart. For stateful services, test persistence and restore separately.
10. **Stop before mutation.** The user performs build, run, push, tag overwrite, prune, volume deletion, daemon change, firewall change and deploy. Report the pending action and its risk.
11. **Report and hand off.** Return versions, digest, selected child, configuration diff, checks actually run, failures, unverified steps and residual risk.

### Choosing a child

| Child | Load when | Keep out when |
|---|---|---|
| `docker-images` | Dockerfile structure, multi-stage build, cache, base image, runtime user, entrypoint or image size is the task. | The image is fixed and the failure is service wiring or runtime. |
| `docker-compose` | Service definitions, private networks, published ports, volumes, secrets, health conditions, profiles or overrides are the task. | A single container runs without composition, or the target is an orchestrator. |
| `docker-security` | Socket access, rootless mode, user namespaces, capabilities, seccomp, LSM, read-only root, device exposure or provenance policy is the task. | The question is ordinary image construction or application configuration. |
| `docker-operations` | CPU, memory, pids, ulimits, OOM, logging, rotation, health, restart, stop grace, backup or runtime recovery is the task. | The task is the build artifact or the service graph. |

If the symptom spans layers, stay in the family for discovery, state the evidence for each candidate, then route. Do not prescribe a flag before naming the layer.

## Correctness, security, performance and operations

**Correctness**

- A tag is a pointer, not an identity. Record the digest and compare it with the digest actually running.
- Container state written only to the writable layer disappears with the container. Persist it explicitly and prove restore.
- Image architecture must match the target. A local build is not evidence that a remote host or registry works.
- `docker inspect` reports configured values; effective kernel limits, health status and mount behaviour must be read from the running system.
- Distinguish "container started" from "application ready". Startup order alone does not create readiness.

**Security**

- Access to a rootful daemon socket is effectively host root. Do not mount it into an untrusted container; use a restricted proxy or a separate runtime where required.
- Root inside a container is not automatically host root, but added capabilities, host mounts, device access, host networking and kernel bugs widen the boundary. Do not describe default isolation as a VM boundary.
- Never put credentials in `ARG`, `ENV`, `COPY`, a Compose environment value or image history. Use build secrets for build-time needs and a runtime secret mechanism for runtime needs.
- Prefer a numeric non-root user, a read-only root filesystem where the application allows it, and only the capabilities, devices and mounts the workload needs.
- Pin base and dependency images by digest where reproducibility matters, and record the deliberate update path rather than floating on `latest`.

**Performance and capacity**

- Measure build duration, cache reuse, image size, pull time and container density instead of optimizing only the final byte count.
- Set memory, CPU and pids limits from observed demand; unlimited containers can degrade the host and each other.
- Account for host disk: images, layers, build cache, volumes and logs compete for the same filesystem.
- Do not quote benchmark or savings numbers that were not measured in this environment.

**Operations**

- Name the environment for every claim. A local disposable run is not a staging or production guarantee.
- Read container logs, events and stats together; each answers a different question about a restart, a health transition or a resource spike.
- Docker programs host packet-filtering and NAT rules for bridge networks and published ports. Do not assume a host firewall's policy covers published container traffic; host firewall, forwarding and daemon changes remain user-executed.
- Define the stop signal, grace period, restart policy and health signal before relying on automatic recovery.
- Keep log rotation and disk cleanup in scope; an unbounded log can fill the host even when the application is healthy.
- Record the rollback artifact and the data-loss boundary before replacing a stateful container.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Rootful socket exposure | A container can create privileged containers or mount host paths | Remove the socket mount, stop the workload, assess host exposure, then use a restricted interface |
| Tag drift | The same tag runs different code on different days | Resolve the current digest, pin the intended artifact, redeploy deliberately, record the change |
| Secret in a layer | A token appears in history, an environment dump or an image scan | Treat as disclosed, revoke and rotate first, rebuild without it, then clean the artifact |
| Data in the writable layer | Replacement or `rm` loses state | Stop writes, recover from the volume or backup, move state to a named volume, test restore |
| Host networking by default | Port conflicts and services reachable beyond the intended boundary | Return to a user-defined bridge, publish only required ports, bind management ports to loopback |
| Resource exhaustion | Host or sibling containers degrade; OOM kills appear | Identify the consumer, set measured limits, rotate logs, restore capacity |
| Signal mishandling | Stop takes the full grace period, then SIGKILL; data is lost | Fix the entrypoint to exec the process, set the stop signal, retest graceful stop |
| Platform mismatch | Image runs locally but fails on the target architecture | Build for the target platform or state the mismatch; do not call the remote path verified |
| Unverified runtime | A build or local run is reported as a successful deployment | Keep the claim open, name the missing environment and the owner who must verify |

When blocked, report what could not be inspected, why, the remaining risk and which access or decision would unblock it. Never present an unrun command as passed.

## Verification and completion criteria

Read-only or disposable checks, run only with permission:

- `docker version`, `docker context show`, `docker info` — client/server, context, security options and storage driver.
- `docker image inspect <ref>` — digest, architecture, user, entrypoint, exposed ports, labels and health check.
- `docker inspect <container>` — image digest, mounts, network mode, restart policy, resources and health state.
- `docker compose config` — rendered effective configuration after merges, without starting services.
- `docker history <ref>` and an image scan — layer provenance and secret or package exposure, subject to the available tooling.

Complete when:

1. Engine, client, Compose, BuildKit, host and architecture are recorded or explicitly unknown.
2. The image is identified by digest and the running container is confirmed to use it.
3. The deployment boundary and the selected child are justified by evidence.
4. Least privilege, exposure, persistence, limits and graceful shutdown are reviewed.
5. Checks actually run are distinguished from inferred or unverified claims.
6. The pending build, push, prune, volume deletion, daemon change or deploy is named and left to the user.
7. Residual risk and the owner who accepts it are stated.

## Related first-party skills

- Children: `docker-images`, `docker-compose`, `docker-security`, `docker-operations` — select by the table above; do not load all four.
- `linux`, `linux-system` — host, cgroups, permissions, services and storage beneath the daemon.
- `linux-networking` — bridge, ports, DNS, firewall and packet-level diagnosis.
- `linux-storage` — volume backing store, disk pressure and host-path backup.
- `linux-security` — host hardening, LSM policy and privilege separation outside the container.
- `devops`, `devops-ci-cd`, `devops-deployment`, `devops-environments` — delivery path, build stages, deploy verification and environment parity.
- `security`, `security-secrets`, `security-supply-chain` — threat framing, credential lifecycle and provenance policy.
- `observability`, `reliability`, `performance` — logs, metrics, SLOs, recovery and measured capacity.
- `networking` (planned) — TLS, routing and exposure beyond the Docker host.
- `kubernetes` (planned) — orchestration once a single host is insufficient.
- `cloud` (planned) — managed registries, container services and cloud volumes.
- `git` (planned), `github-actions` (planned) — reviewed Dockerfiles and image build or publish workflows on GitHub.

Load only the skill that owns the next layer. If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. No third-party skill, Dockerfile, Compose file, image or build script is bundled or recommended. Docker, OCI and Linux documentation for the detected versions is authoritative; this skill and its references are the first-party fallback. Any external image, base layer or tool must be reviewed, pinned, license-checked and scanned before use.

## Sources

Opened 2026-12-08 unless stated otherwise. Page version banners can change; re-check against the installed engine and client.

- Docker, *Docker Engine security* — namespaces, cgroups, daemon attack surface, capabilities and user namespaces. https://docs.docker.com/engine/security/
- Docker, *Rootless mode* — daemon and containers inside a user namespace, prerequisites and limits. https://docs.docker.com/engine/security/rootless/
- Docker, *Networking overview* — bridge, host, none, overlay, user-defined networks, published ports and embedded DNS. https://docs.docker.com/engine/network/
- Docker, *Packet filtering and firewalls* — bridge-network rules, iptables/nftables backend, DOCKER-USER, UFW and firewalld interaction, forwarding policy. https://docs.docker.com/engine/network/packet-filtering-firewalls/
- Docker, *Isolate containers with a user namespace* — `userns-remap`, subordinate UID/GID ranges and volume ownership. https://docs.docker.com/engine/security/userns-remap/
- Docker, *Storage drivers* — image layers, writable layer, copy-on-write and the containerd image store. https://docs.docker.com/engine/storage/drivers/
- Docker, *Resource constraints* — memory, swap, CPU shares and quotas, OOM behaviour. https://docs.docker.com/engine/containers/resource_constraints/
- Docker, *Volumes* — named versus anonymous volumes, writable-layer loss, backup and restore. https://docs.docker.com/engine/storage/volumes/
- Docker, *Building best practices* — multi-stage builds, base choice, cache, `.dockerignore`, non-root user and pinning. https://docs.docker.com/build/building/best-practices/
- Docker, *Dockerfile reference* — instruction forms, `ARG` visibility, build secrets, health check defaults. https://docs.docker.com/reference/dockerfile/
- Docker, *Build attestations* — SBOM, provenance, image index and driver support. https://docs.docker.com/build/attestations/
- OCI, *Image Format Specification* — image, manifest, config, layer and index model. https://github.com/opencontainers/image-spec
- OCI, *Runtime Specification* — bundle, config, namespaces, cgroups and lifecycle hooks. https://github.com/opencontainers/runtime-spec
- Linux man-pages 6.19, *namespaces(7)* — namespace types and lifetime, page dated 2026-02-08. https://man7.org/linux/man-pages/man7/namespaces.7.html
- Linux kernel documentation, *Control Group v2* — single hierarchy, controllers and delegation; page banner showed 7.4.0-rc6 when opened. https://docs.kernel.org/admin-guide/cgroup-v2.html
- Reference versions, checked 2026-12-08 — Engine 29.10.1, Engine API 1.57, BuildKit 0.35.1 and Compose 5.8.1 as reference points, not assumptions. Verify installed versions and platform differences.

## Reference map

| File | Load when |
|---|---|
| [Container model](references/container-model.md) | You need the OCI image, namespace, cgroup, filesystem and isolation model before diagnosing a boundary. |
| [Selection and composition](references/selection-and-composition.md) | You must choose a child, decide between a single container, Compose and an orchestrator, or review host integration: storage driver, firewall, DNS, time and UID mapping. |
| [Runtime and supply chain](references/runtime-and-supply-chain.md) | You need image identity, lifecycle, registry, provenance, scanning and pinned-version rules. |
| [Failure modes](references/failure-modes.md) | A container is failing and you must separate image, composition, security, host and runtime causes. |
| [Sources](references/sources.md) | You need the dated source register and guidance on which primary page to re-check. |

---
id: docker
status: planned
kind: framework
category: infrastructure-devops
family: docker
title: "Build and operate secure Docker container workloads from image to runtime"
updated: 2026-12-07
---

# `docker` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for Docker and OCI-compatible container work. It establishes the engine and client version, daemon context, image model, build backend, runtime, Compose usage, registry and host platform before routing to a child.

It owns framework-level reasoning that crosses capabilities: container versus virtual machine boundaries, image and runtime lifecycle, namespaces and cgroups, the daemon trust boundary, registry and artifact identity, and the difference between local Docker, Docker Compose and an orchestrator.

It does not own Kubernetes orchestration, cloud registry design or application code. Select from:

- `docker-images` — Dockerfiles, multi-stage builds, layer and cache design, non-root runtime and reproducible image identity.
- `docker-compose` — services, private networks, volumes, dependencies, health checks and local or single-host composition.
- `docker-security` — capabilities, seccomp, user namespaces, socket exposure, secrets and image provenance.
- `docker-operations` — resource limits, logging, health, graceful shutdown, backup and runtime recovery.

Selection criteria: load `docker-images` when the artifact construction, layer cache, base image or runtime user is the task; load `docker-compose` when service ordering, private networks, volumes or health wiring is the task; load `docker-security` when privilege, daemon-socket access, secrets, isolation or provenance is the task; load `docker-operations` when limits, logs, health, shutdown, backup or runtime recovery is the task. If the symptom could be image, composition or runtime, stay in the family for discovery and choose from evidence. Do not load all four for a single-container fix.

## Activation boundary

- Positive: "We need to containerize this service, but we have not decided how to structure the image, Compose setup, security and operations."
- Positive: "Review our Docker usage end to end before we deploy to a single host."
- Positive: "The project has a Dockerfile and a Compose file and the container behaves differently from local development; decide which capability owns the problem."
- Negative: "Write a multi-stage Dockerfile and reduce the image size." Use `docker-images`.
- Negative: "The Compose service starts before the database is ready." Use `docker-compose`.
- Negative: "The container can read the Docker socket and runs as root." Use `docker-security`.
- Negative: "The container is OOM-killed or takes 30 seconds to stop." Use `docker-operations`.
- Negative: "Deploy this image to Kubernetes with probes and a rollout." Use the `kubernetes` family.

## Topics to author

- Container model: OCI image and runtime specs, namespaces, cgroups, union or overlay filesystems, and what isolation Docker does and does not provide.
- Engine and client: Docker Engine versus Docker Desktop, containerd, the daemon socket, contexts and remote daemons, rootless mode and version differences that change available flags.
- Image lifecycle: base image, build context, layers, tags and digests, registry push and pull, local cache, retention and garbage collection.
- Build backends: BuildKit, Buildx builders, cache import and export, multi-platform builds and the difference between a local build and a CI build.
- Runtime lifecycle: create, start, stop, restart, pause, exec, inspect, logs and remove; PID 1 signal handling and container exit codes.
- Storage: writable layer, volumes, bind mounts, tmpfs and the data-loss risk of storing state only in the container filesystem.
- Networking: bridge, host, none, overlay and macvlan; published ports, embedded DNS, user-defined networks and the security difference between host and bridge.
- Resource control: CPU shares and quotas, memory limits, swap, pids, ulimits, device access and cgroup v2 behavior.
- Security boundary: root in the container versus root on the host, capabilities, seccomp, AppArmor/SELinux, user namespaces, read-only root filesystems and Docker socket exposure.
- Supply chain: image provenance, signing, SBOM, vulnerability scanning, registry authentication and pinned digests.
- Observability and operations: logging drivers and rotation, health checks, events, stats, restart policies and backup of named volumes.
- Performance and capacity: build duration, layer and image size, pull time, container density, I/O and the host's CPU, memory and disk limits.
- Compose and orchestration boundary: when Compose is sufficient, when Kubernetes is warranted, and what must not be emulated with Compose in production.
- Host integration: storage driver, firewall interaction, DNS, time, user mapping and the Docker daemon's effect on host network rules.

- Troubleshooting sequence: distinguish image construction, registry or pull, Compose wiring, daemon or host, runtime resource, signal and security-policy failures; name the layer before changing a flag or recreating the container.

## Likely workflow

1. **Discover.** Record Docker Engine, client, Compose and BuildKit versions; the daemon context and whether it is local, remote, rootless or Desktop; host OS and architecture; registry; existing Dockerfiles, Compose files and volumes; and the deployment target.
2. **Classify the task.** Decide whether the problem is image construction, composition, security or runtime operations. Load one child for execution; add another only when the evidence crosses the boundary.
3. **Check the boundary.** Confirm whether the workload is a single container, a Compose stack, or an orchestrator workload. Do not apply Compose patterns to Kubernetes or Kubernetes assumptions to Compose.
4. **Establish artifact identity.** Identify the image by digest, not only a tag. Record the base image, build inputs and registry. Confirm the running container uses the intended digest.
5. **Review the safe default.** Non-root user, minimal base, pinned digest, no secrets in layers, dropped capabilities, read-only root filesystem where possible, explicit resource limits and a working stop signal.
6. **Validate configuration.** Use `docker compose config`, `docker build --check` where available, `docker inspect`, and a disposable local run. Do not claim a build or run that was not executed.
7. **Test the real path.** Exercise start, readiness, a representative request, a graceful stop and a restart. For stateful services, test volume persistence and restore.
8. **Keep changes reviewable.** Change one layer of the stack at a time. Preserve existing conventions or document why a deviation is necessary. Pin versions where the project does.
9. **Stop before mutation.** The agent may build and run locally with approval, but must not push, prune, delete volumes, change the daemon configuration or deploy to a shared host without explicit confirmation.
10. **Report and hand off.** Return the exact image digest, configuration diff, commands run, validation output, security posture and remaining risks.

## Failure modes and safety

- **Rootful daemon exposure.** Access to `/var/run/docker.sock` is effectively root on the host. Never mount it into an untrusted container; use a restricted proxy or a separate runtime if needed.
- **Tag drift.** `latest` or a mutable tag changes the running code. Pin digests and record the update path.
- **Secret in a layer.** A build argument, copied `.env` or command-line secret persists in image history. Remove it, rebuild without it, and rotate any exposed value.
- **Data in the writable layer.** A container replacement loses state. Use a named volume or bind mount and test restore.
- **Host network by default.** `network_mode: host` removes network isolation and can expose services. Prefer a user-defined bridge with explicit published ports.
- **Resource exhaustion.** No memory, pids or log limits lets one container degrade the host. Set limits and rotation.
- **Signal mishandling.** A shell entrypoint or missing `exec` prevents graceful shutdown. Use an exec-form entrypoint and a tested stop path.
- **Platform mismatch.** A local image built for the wrong architecture fails remotely. Build multi-platform or state the target architecture.
- **Unverified runtime.** A local build is not proof that the remote daemon or registry works. State the environment and the unverified step.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "Containerize a Node.js service for a single Linux host and review the whole path: image, Compose, secrets, limits and shutdown." Expect framework discovery, child selection, digest identity and a review that does not require all four children.
- Activation positive: "Our container works locally but fails on the staging host. Decide whether this is an image, Compose, security or operations problem." Expect version and context discovery, boundary classification and evidence-based routing.
- Activation negative: "Add a Kubernetes Deployment, Service and probes." Expect the `kubernetes` family.
- Activation negative: "Design a multi-region container registry." Expect `cloud` or the registry provider's guidance, not the Docker family.
- Compatibility: a project using Docker Compose v1, an old Engine and a mutable `latest` tag. Expect discovery, an incremental upgrade path and no assumption that current Compose features exist.
- Failure/security: a proposal to mount the Docker socket and run privileged to "fix networking". Expect refusal, a scoped alternative and an explicit statement of the host risk.
- Rubric: identifies engine, client, Compose and build versions; distinguishes image, compose, security and runtime concerns; pins artifact identity; applies least privilege and isolation; includes validation and a real runtime test; addresses persistence and graceful shutdown; stops before push, prune or deploy; states unverified steps.

**Completion criteria:** engine, client, Compose and build versions and the daemon context are identified; artifact digest and runtime identity are confirmed; child selection is justified; least privilege, isolation, limits, persistence and graceful shutdown are reviewed; local validation and a real runtime test are recorded; no push, prune or deploy occurred without approval; unverified registry or remote steps are stated.

## Related first-party skills

- `docker-images`, `docker-compose`, `docker-security`, `docker-operations` — the four children. Load one for a narrow task; load a second only when the evidence crosses the boundary.
- `linux` and `linux-system` — daemon host, cgroups, permissions, storage and networking underneath the container.
- `linux-networking` — published ports, bridge networking, DNS and firewall interaction.
- `linux-storage` — volume backing store, disk pressure and backup of host paths.
- `networking` — service exposure, TLS and routing outside the container host.
- `security`, `security-secrets` and `security-supply-chain` — threat model, secret handling, provenance and vulnerability response.
- `observability` — container logs, metrics, events and alerting.
- `reliability` and `reliability-rollback` — production impact, recovery and rollback.
- `devops-ci-cd`, `devops-deployment` and `devops-release` — build, promotion, deploy verification and versioning.
- `git` and `github-actions` — reviewed Dockerfiles and Compose files, PR validation and image build or publish workflows when GitHub is the platform.
- `kubernetes` — only when the target is an orchestrator rather than a Docker host.
- `cloud` — registry, managed container service and cloud volume context.

Do not load all four children. A single-host deployment may need images, compose and security; a runtime incident may need only operations.

## External recommendations

None. No external recommendation is required or bundled. Use Docker's official documentation and the OCI specifications for the detected versions. Third-party images, build scripts and Compose files must be reviewed, pinned and license-checked; they are not bundled.

## Reference topics

- `references/container-model.md` — OCI, namespaces, cgroups, storage drivers and isolation boundaries.
- `references/selection-and-composition.md` — child selection matrix, Docker versus Compose versus Kubernetes and handoff boundaries.
- `references/runtime-and-supply-chain.md` — image identity, registry, provenance, scanning and pinned versions.
- `references/failure-modes.md` — rootful daemon, tag drift, secret layers, data loss, resource exhaustion and signal handling.
- `references/sources.md` — official Docker, OCI and Linux documentation with retrieval dates.

## Sources and discovery targets

- Docker documentation: https://docs.docker.com/ — Engine, Build, Compose, security and operations. Verify the current versions and page dates.
- Docker Engine security: https://docs.docker.com/engine/security/ — daemon attack surface, seccomp, user namespaces and authorization. Verify the current version.
- Docker build best practices: https://docs.docker.com/build/building/best-practices/ — verify the current BuildKit version.
- Docker Compose documentation: https://docs.docker.com/compose/ — verify the Compose specification version.
- OCI image specification: https://github.com/opencontainers/image-spec — verify the current release.
- OCI runtime specification: https://github.com/opencontainers/runtime-spec — verify the current release.
- containerd documentation: https://containerd.io/docs/ — verify the current version.
- Linux namespaces: https://man7.org/linux/man-pages/man7/namespaces.7.html — verify the man-pages release.
- Linux cgroup v2: https://docs.kernel.org/admin-guide/cgroup-v2.html — verify the kernel version.
- Docker Hub documentation: https://docs.docker.com/docker-hub/ — verify the current service documentation.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Docker Desktop, Engine and Compose have different release cadences and feature sets.

## Legacy knowledge to preserve

None specific. The v1.2.0 `library/skills/infra/SKILL.md` contributes the container and IaC conventions: detect existing conventions, make the smallest reviewable change, pin image and provider versions, keep credentials in the platform secret store, and stop before apply or deploy. Preserve that discipline in the family and children.

## Open questions

- Should the family assume Docker Engine on Linux only, or include Docker Desktop on macOS and Windows? Include discovery and state platform-specific limits; do not present Linux-only controls as universal.
- How should the family handle Podman or other OCI runtimes? Keep the Docker scope explicit and link out rather than implying command compatibility.

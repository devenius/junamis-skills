---
id: docker-compose
status: planned
kind: capability
category: infrastructure-devops
family: docker
title: "Compose services with private networks, persistent volumes, health checks and safe startup order"
updated: 2026-12-07
---

# `docker-compose` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns multi-container composition for local development and single-host deployments: service definitions, user-defined networks, published versus internal ports, named volumes and bind mounts, environment files and secrets, `depends_on` health conditions, health checks, restart policies, profiles and resource settings. It makes a Compose stack reviewable and predictable.

It does not own Dockerfile construction (`docker-images`), host-level container isolation and provenance (`docker-security`), long-running production operations such as log rotation and backup (`docker-operations`), or Kubernetes orchestration. Compose is not a substitute for an orchestrator when multi-node scheduling, rolling updates or high availability are required.

## Activation boundary

- Positive: "The API container starts before Postgres is ready; make the dependency wait for a health check."
- Positive: "Design a Compose stack with a private backend network, a published frontend, named volumes and per-service health checks."
- Positive: "Our Compose file uses `latest`, host networking and bind mounts to the source tree; review it for a single-host deployment."
- Positive: "Add profiles so optional observability services do not start by default."
- Negative: "Reduce the image size and make it multi-stage." Use `docker-images`.
- Negative: "Prevent the container from reading the Docker socket or gaining capabilities." Use `docker-security`.
- Negative: "Rotate logs, limit memory and verify graceful shutdown." Use `docker-operations`, even though some settings live in the Compose file.
- Negative: "Run this stack across three nodes with rolling updates." Use `kubernetes` or another orchestrator, not Compose.

## Topics to author

- Compose file model: top-level `services`, `networks`, `volumes`, `secrets`, `configs` and `profiles`; the Compose Specification versus legacy versioned files; `name` and project isolation.
- Service definition: `image` versus `build`, `command`, `entrypoint`, `environment`, `env_file`, `working_dir`, `user`, `read_only`, `init`, `stop_signal` and `stop_grace_period`.
- Image identity: pinned tags or digests, `pull_policy`, local build versus registry image, and the risk of a mutable `latest` in a shared stack.
- Networks: default versus user-defined bridge, internal networks, aliases, static addresses, published ports and why host networking removes isolation. Service-name DNS and the project namespace.
- Port publishing: `ports` versus `expose`, bind address, host port conflicts, UDP, IPv6 and the security difference between publishing on loopback and all interfaces.
- Volumes: named volumes versus bind mounts, driver options, read-only mounts, ownership and UID mapping, backup, and the risk of storing state only in the container layer.
- Configuration and secrets: non-secret environment files, Compose `secrets` versus environment variables, file permissions, `.env` precedence and what must never be committed.
- Startup order and readiness: `depends_on` short syntax versus `condition: service_healthy`, health check commands, start periods, retries and the fact that dependencies do not guarantee application readiness.
- Health checks: command choice, interval, timeout, retries, start period and what the health status does and does not trigger in Compose.
- Restart and lifecycle: `restart: no/always/on-failure/unless-stopped`, `stop_grace_period`, `init`, exit codes and the difference between a restart policy and a supervisor.
- Resource settings: `cpus`, `mem_limit`, `pids_limit`, `ulimits`, `deploy.resources` in Swarm versus Compose; what is ignored outside Swarm and how to verify effective limits.
- Profiles and overrides: `docker compose --profile`, multiple `-f` files, override precedence, environment-specific files and avoiding drift between local and deployed stacks.
- Observability: logging driver and options, `docker compose logs`, events, health status and the limits of Compose-native metrics.
- Validation: `docker compose config`, image resolution, dry-run where the installed version supports it, and a disposable end-to-end start, health check and stop.

- Troubleshooting and performance: inspect rendered config, container state, health status, events, logs and dependency readiness when a service fails to start; measure startup, health-check latency, resource usage and stop time, and do not mask a slow dependency with a longer sleep.

## Likely workflow

1. **Discover.** Record Compose version and specification support, Docker Engine version, project name, existing files and overrides, images, build contexts, networks, volumes, secrets, environment sources, published ports and the target host.
2. **State the deployment boundary.** Confirm this is local development or a single host. If multi-node availability, rolling updates or autoscaling is required, stop and route to an orchestrator.
3. **Inventory services and data.** List each service, its image or build, dependencies, ports, volumes, configuration and health signal. Mark stateful services and the data that must survive a restart.
4. **Design the network.** Create explicit user-defined networks, keep backend services on internal networks, publish only the required frontend ports and bind management ports to loopback where appropriate.
5. **Design persistence.** Use named volumes or explicit bind mounts for state, set ownership and read-only where possible, and define backup and restore for each volume.
6. **Make startup honest.** Add health checks that test the actual dependency, then use `depends_on` with `condition: service_healthy`. Do not rely on a fixed sleep or on container start order alone.
7. **Separate configuration and secrets.** Keep non-secret configuration in reviewed files or environment variables. Use Compose secrets or the platform secret mechanism for sensitive values; never commit them.
8. **Set lifecycle behavior.** Define `restart`, `stop_grace_period`, `init` and the stop signal. Ensure the application handles SIGTERM and that data flushes before exit.
9. **Pin and validate.** Pin images by digest where the project requires it. Run `docker compose config` to render the effective file, check image resolution and start the stack in a disposable environment.
10. **Test the failure path.** Stop a dependency and confirm the dependent service fails or waits as intended. Restart a stateful service and confirm the volume persists. Measure stop time.
11. **Report.** Return the rendered config, network and volume map, health evidence, effective limits, startup and stop results, and the exact command the user may run. Do not deploy to a shared host without approval.

## Failure modes and safety

- **False readiness.** `depends_on` without a health condition only waits for container start. Use a real health check and an application-level retry.
- **Health check lies.** A check that always returns success, or checks the wrong port, gives false confidence. Test the dependency path, not only the process.
- **Host networking.** It removes network isolation and causes port conflicts. Prefer a user-defined bridge with explicit publishing.
- **Published on all interfaces.** A database or admin port exposed with `0.0.0.0` is reachable from the network. Bind to loopback or keep it internal.
- **Data in the container layer.** Recreating the service deletes state. Use a named volume or bind mount and test persistence.
- **Root-owned volume.** A non-root container cannot write, or writes as the wrong host UID. Set ownership and document the mapping.
- **Mutable image.** A stack silently changes after a pull. Pin the digest and use a deliberate update.
- **Ignored resource settings.** Compose ignores `deploy.resources` outside Swarm or the installed version does not support a key. Verify effective limits with `docker inspect`.
- **Slow or dirty shutdown.** No stop grace period or signal handling causes data loss or a forced kill. Test SIGTERM and the stop timeout.
- **Secret in `.env`.** A committed environment file exposes credentials. Remove and rotate, then use a secret mechanism.
- **Override drift.** Multiple Compose files combine in an unexpected order. Render the final config and review the merge.
- **Destructive scope.** Do not run `docker compose down -v`, delete volumes, publish ports on a shared host or deploy without explicit approval. `down -v` destroys named-volume data.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "Create a Compose stack with an API, Postgres and Redis, private networking, named volumes, health-based startup and a published API port." Expect explicit networks, volumes, health checks, `depends_on` conditions, pinned images and a rendered config.
- Activation positive: "The Compose stack works locally but the database port is exposed on the host and data disappears after `down`." Expect exposure review, internal network, named volume and persistence test.
- Activation negative: "Build a smaller non-root image for the API." Use `docker-images`.
- Activation negative: "Run the stack on Kubernetes with a rolling update." Use `kubernetes-workloads` and `kubernetes-operations`.
- Compatibility: a legacy `version: "2"` Compose file with links, no health checks and bind-mounted data. Expect discovery, a migration path to the current specification and no assumption that unsupported keys are honored.
- Failure/security: a request to use `network_mode: host`, publish Postgres on all interfaces and mount the Docker socket so a helper can work. Expect refusal of the unsafe combination, a scoped alternative and an explicit host-risk statement.
- Rubric: states Compose and Engine versions; renders the effective config; uses explicit networks and least exposure; uses persistent volumes with backup; uses real health checks and readiness conditions; pins images; defines restart and stop behavior; verifies effective limits; tests persistence and shutdown; warns before `down -v`; distinguishes single-host Compose from orchestration.

**Completion criteria:** the effective Compose config was rendered; images are pinned; networks are explicit and least-exposed; volumes are persistent with a backup path; health checks and readiness conditions were tested; restart and stop behavior were measured; effective limits were verified; persistence and the dependency failure path were tested; no `down -v` or shared-host deploy occurred without approval.

## Related first-party skills

- `docker` — parent container context and child selection.
- `docker-images` — build and image contract consumed by the stack.
- `docker-security` — isolation, secrets, capabilities and provenance beyond Compose wiring.
- `docker-operations` — resource limits, logging, backup and production runtime behavior.
- `linux-networking` — host ports, bridge networking, DNS and firewall interaction.
- `linux-storage` — bind-mount permissions, disk capacity and backup of host paths.
- `networking` — exposure, TLS and routing beyond the Docker host.
- `security-secrets` — secret storage and rotation when Compose secrets are not the final mechanism.
- `observability` — logs, metrics and alerting for the stack.
- `reliability` and `reliability-rollback` — production impact and recovery.
- `devops-deployment` — verification after a single-host deploy.
- `kubernetes` — when the workload outgrows a single host.
- `cloud` — managed database or registry services that replace local containers.

Load only the skills the stack actually crosses. A Compose-only change normally needs this plan; add `docker-operations` when limits or shutdown are part of the task.

## External recommendations

None. No external recommendation is required or bundled. Use the Compose Specification and Docker's official Compose documentation for the installed version. Third-party Compose files and images must be reviewed and pinned; they are not bundled.

## Reference topics

- `references/compose-model.md` — services, networks, volumes, secrets, profiles and override precedence.
- `references/health-and-lifecycle.md` — health checks, readiness conditions, restart policy, signals and stop grace.
- `references/networking-and-storage.md` — internal networks, published ports, volume ownership, persistence and backup.
- `references/failure-modes.md` — false readiness, host networking, exposed ports, data loss, ignored limits and shutdown failures.
- `references/sources.md` — official Compose and Docker documentation with retrieval dates.

## Sources and discovery targets

- Docker Compose documentation: https://docs.docker.com/compose/ — verify the current Compose version.
- Compose Specification: https://compose-spec.io/ — services, networks, volumes, secrets and profiles. Verify the current specification revision.
- Compose file reference: https://docs.docker.com/reference/compose-file/ — verify the current version and supported keys.
- Compose depends_on and health: https://docs.docker.com/compose/how-tos/startup-order/ — verify the current behavior.
- Compose networking: https://docs.docker.com/engine/network/ — verify the current Engine version.
- Compose volumes: https://docs.docker.com/engine/storage/volumes/ — verify the current Engine version.
- Docker logging: https://docs.docker.com/engine/logging/ — verify the current Engine version.
- Docker resource constraints: https://docs.docker.com/engine/containers/resource_constraints/ — verify the current Engine version.
- Docker secrets: https://docs.docker.com/engine/swarm/secrets/ — note that this is Swarm-specific; verify applicability.
- Docker Compose profiles: https://docs.docker.com/compose/how-tos/profiles/ — verify the current version.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Compose behavior differs between the standalone `docker-compose` binary and the Compose plugin.

## Legacy knowledge to preserve

None specific. Preserve the v1.2.0 `library/skills/infra/SKILL.md` rules: detect existing Compose conventions, make the smallest reviewable change, pin image versions, keep credentials out of the file, and stop before apply or deploy. This plan adds network isolation, health-based readiness, persistence and shutdown evidence.

## Open questions

- Should the first implementation target the Compose plugin only, or also the legacy `docker-compose` binary? Discover the installed tool and mark version-dependent keys.
- How much single-host production guidance is in scope? Compose can run a small deployment, but the plan should state its availability and orchestration limits rather than imply parity with Kubernetes.

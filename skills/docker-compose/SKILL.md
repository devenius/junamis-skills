---
name: docker-compose
description: "Compose multi-container workloads for local development and single-host deployment: explicit private networks, least-exposed ports, persistent volumes, real health checks, dependency conditions, restart and stop behaviour, profiles and override precedence. Use when services start in the wrong order, a database port is exposed, data disappears after recreation, or a stack must be reviewed before a single-host run."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: docker
  category: infrastructure-devops
  kind: capability
---

# Docker Compose

## Purpose and activation

Outcome: a rendered Compose model whose services, networks, volumes, secrets, health signals and lifecycle settings are explicit, least-exposed and testable on one host. Compose is a composition tool, not an orchestrator.

Activate this skill when:

- A dependent service starts before its database, broker or migration is ready.
- You must design a stack with private backend networks, one published frontend and named volumes.
- A Compose file uses mutable tags, host networking, broad port publishing or source bind mounts in a deployment.
- Data disappears when a service is recreated or `docker compose down` is run.
- You need profiles for optional observability or debug services, or multiple override files with predictable precedence.
- A stack needs restart, stop grace, health checks, effective limits and a single-host deployment review.

## When not to use

- **Dockerfile structure, image size, build cache or non-root runtime.** Use `docker-images`.
- **Privilege, capabilities, seccomp, socket exposure or provenance.** Use `docker-security`.
- **Log rotation, OOM analysis, host-level resource policy or backup execution.** Use `docker-operations`; some keys live in the Compose file, but the operational procedure belongs there.
- **Multi-node scheduling, rolling updates, autoscaling or high availability.** Use `kubernetes` (planned) or another orchestrator. Do not emulate it with scripts and restart policies.
- **Host bridge, firewall, DNS or port diagnosis below Compose.** Use `linux-networking`.
- **Host path permissions, disk capacity or backup of a host directory.** Use `linux-storage`.
- **Secret storage, rotation and leak response.** Use `security-secrets`; Compose secrets are a delivery mechanism, not a complete secret manager.
- **Post-deploy production verification.** Use `devops-deployment` after the user deploys.
- **Executing `docker compose down -v`, deleting volumes, publishing on a shared host or deploying.** The user performs these actions with explicit approval.

## Project discovery

| Area | What to establish |
|---|---|
| Compose CLI | Plugin or standalone binary, version, project name, base and override files, profile defaults. |
| Engine | Engine version, context, rootless or Desktop, cgroup version and available resources. |
| Services | Each service's image or build, command, entrypoint, user, dependencies, ports, volumes and environment. |
| Images | Tag or digest, local build versus registry pull, pull policy and update path. |
| Networks | Default or user-defined, internal or external, aliases, published ports and bind addresses. |
| Storage | Named volumes, bind mounts, tmpfs, driver options, ownership and what must survive recreation. |
| Configuration | Environment files, `.env` precedence, Compose secrets and which values are sensitive. |
| Health | Health check command, interval, timeout, retries, start period and what consumes the status. |
| Lifecycle | Restart policy, stop signal, stop grace, init and exit behaviour. |
| Limits | Requested CPU, memory, pids and ulimits, and whether the installed Compose applies them. |
| Target | Local development, CI or a single production host; who runs the stack and who accepts risk. |
| Acceptance | The rendered config, startup, persistence and stop evidence the user requires. |

If Compose is unavailable, review the file statically and mark rendering, startup and persistence as unverified.

## Workflow

1. **Freeze the toolchain.** Record Compose version and implementation, Engine version, project name and every file that contributes to the model.
2. **State the boundary.** Confirm local development or a single host. If multi-node availability, rolling updates or autoscaling is required, stop and route to an orchestrator.
3. **Inventory services and data.** List each service, its artifact, dependencies, ports, volumes, configuration and health signal. Mark stateful services and the data that must survive.
4. **Render before editing.** Run `docker compose config` to see the effective merged model, including defaults and overrides. Review the merge, not only the base file.
5. **Design the network.** Create explicit user-defined networks, put backend services on internal networks, publish only required frontend ports and bind management ports to loopback where appropriate.
6. **Design persistence.** Use named volumes or explicit bind mounts for state, set ownership, mount read-only where possible, and define backup and restore for each stateful volume.
7. **Make readiness honest.** Add a health check that tests the actual dependency, then use `depends_on` with `condition: service_healthy`. Remember that plain `depends_on` waits only for the container to be running.
8. **Separate configuration and secrets.** Keep non-secret configuration in reviewed files or environment variables. Use Compose secrets or the platform secret mechanism for sensitive values; never commit them.
9. **Set lifecycle behaviour.** Define `restart`, `stop_grace_period`, `init` and the stop signal. Confirm the application handles SIGTERM and flushes data before exit.
10. **Pin and validate with the user.** Pin images by digest where the project requires it and render the final config. The user starts the stack in a disposable environment; review the rendered model, health, persistence and the dependency failure path with them.
11. **Report.** Return the rendered config, network and volume map, effective limits, health evidence, startup and stop results, and the exact command the user may run. Do not deploy to a shared host without approval.

### Readiness conditions

| Condition | Waits for | Use when |
|---|---|---|
| No `depends_on` | Nothing | Services are independent or the application retries |
| `depends_on` short syntax | Container started | Only start order matters and the application retries |
| `condition: service_started` | Container started | Same as short syntax, stated explicitly |
| `condition: service_healthy` | Health check passes | A dependency must accept work before the dependent starts |
| `condition: service_completed_successfully` | Dependency exits zero | A migration or one-shot init must finish |

A health condition improves ordering but does not make the application ready. Keep application-level retries and timeouts.

### Exposure decision rules

| Need | Default | Avoid |
|---|---|---|
| Frontend reachable from users | Publish one port on the intended interface | Publishing every service |
| Backend only inside the stack | Internal user-defined network, no `ports` | Publishing a database to the host |
| Admin or metrics on the same host | Bind to `127.0.0.1` | Binding to all interfaces |
| Host-level network features | A documented exception with review | `network_mode: host` as a convenience |
| Cross-stack communication | An explicit external network | Joining unrelated stacks to the default network |

## Correctness, security, performance and operations

**Correctness**

- `docker compose config` is the source of truth for the rendered model; the base file alone can mislead after merges and defaults.
- Plain `depends_on` does not wait for readiness. Use a health condition only when the health check tests the real dependency.
- A health check that always succeeds, checks the wrong port or depends on a removed shell creates false confidence.
- Service-name DNS works on user-defined networks. The default bridge does not provide the same name resolution.
- `deploy.resources` and some keys are applied differently across Compose versions and Swarm. Verify effective limits with `docker inspect` rather than trusting the file.

**Security**

- Keep backend services on internal networks and publish only the ports users need.
- Bind database, cache and admin ports to loopback or leave them unpublished. A host port on all interfaces is reachable beyond the host.
- Do not use `network_mode: host` to solve a networking problem; it removes isolation and creates port conflicts.
- Prefer Compose secrets or a runtime secret mechanism over environment values for sensitive data. Environment variables are visible to processes and often to inspection.
- Never commit `.env` files containing credentials. A leaked value must be rotated before the file is cleaned.
- Do not mount the Docker socket into a service unless the host-root risk is explicitly accepted and a restricted interface is not feasible.

**Operations**

- Use a restart policy for crash recovery, not as a scheduler or a substitute for health gating.
- Set `stop_grace_period` to match the application's real flush time and test SIGTERM.
- Keep log driver and rotation decisions explicit; an unbounded log can fill the host.
- Define backup and restore for each named volume, and test restore before relying on it.
- `docker compose down -v` removes named volumes declared by the project. Treat it as destructive and require explicit approval.

**Performance**

- Measure startup, health-check latency, resource use and stop time instead of masking a slow dependency with a longer sleep.
- Avoid mounting a large source tree or dependency directory into a service that does not need it.
- Set limits from observed demand and confirm the effective values; an ignored limit is worse than no documented limit.
- Keep optional observability services behind profiles so they do not consume resources by default.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| False readiness | Dependent starts, then fails to connect | Add a real health check and `condition: service_healthy`; keep retries |
| Health check lies | Status healthy while requests fail | Test the dependency path, port and credentials; fix the probe |
| Host networking | Port conflict or service reachable on host interfaces | Return to a user-defined bridge and publish explicit ports |
| Port exposed on all interfaces | Database or admin port reachable remotely | Remove `ports`, use an internal network, or bind to loopback |
| Data in the container layer | State disappears after recreation | Move state to a named volume or bind mount; restore and test |
| Root-owned volume | Non-root service cannot write | Align UID/GID ownership, use an init step or a named volume |
| Mutable image | Stack changes after a pull without a config diff | Pin the digest, record the update, redeploy deliberately |
| Ignored resource setting | Container exceeds the documented limit | Check the effective value with `docker inspect`; use supported keys |
| Slow or dirty shutdown | Stop times out, then SIGKILL; data loss | Fix signal handling, set grace, retest |
| Secret in `.env` | Credential in a committed file | Revoke and rotate, remove the file, move to a secret mechanism |
| Override drift | Rendered config differs from expectation | Render all `-f` files in order, review merge rules, reduce overrides |
| Destructive cleanup | `down -v` removes state | Stop, confirm backups, obtain approval, then run deliberately |

## Verification and completion criteria

Read-only or disposable checks, run only with permission:

- `docker compose config` — rendered model, including projects, networks, volumes, secrets and overrides.
- `docker compose ps` and `docker inspect` — service state, health and effective resources.
- `docker compose logs` — startup and dependency errors, with secrets redacted.
- `docker compose events` — health and lifecycle transitions where supported.
- A disposable start, health wait, representative request and graceful stop.

Complete when:

1. Compose and Engine versions and the contributing files are recorded.
2. The effective configuration was rendered and reviewed after merges.
3. Networks are explicit and least-exposed; only required ports are published.
4. Stateful data is on persistent storage with a documented backup and restore path.
5. Health checks and readiness conditions were tested, or marked unverified.
6. Restart and stop behaviour were measured, and effective limits were confirmed or marked version-dependent.
7. Persistence and the dependency failure path were tested, or explicitly left open.
8. No `down -v`, volume deletion, shared-host publish or deploy occurred without approval.

## Related first-party skills

- `docker` — parent context, engine discovery and capability selection.
- `docker-images` — the image contract consumed by the stack.
- `docker-security` — isolation, secrets, capabilities and provenance beyond Compose wiring.
- `docker-operations` — limits, logging, backup and production runtime behaviour.
- `linux-networking` — host ports, bridge, DNS and firewall interaction.
- `linux-storage` — bind-mount permissions, disk capacity and host-path backup.
- `security-secrets` — secret storage and rotation when Compose secrets are not the final mechanism.
- `observability` — logs, metrics and alerting for the stack.
- `reliability`, `reliability-rollback` — production impact and recovery.
- `devops-deployment` — verification after a single-host deploy.
- `networking` (planned) — TLS, routing and exposure beyond the Docker host.
- `kubernetes` (planned) — when the workload outgrows a single host.
- `cloud` (planned) — managed database or registry services that replace local containers.

Load only the skills the stack actually crosses. If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. No third-party skill, Compose file, image or stack template is bundled or recommended. Use the Compose Specification and Docker's official Compose documentation for the installed implementation. Third-party Compose files and images must be reviewed, pinned, license-checked and scanned before use. The first-party fallback is this skill and its references.

## Sources

Opened 2026-12-08. Compose behavior differs between the plugin and the standalone binary; confirm the installed implementation.

- Docker, *Compose file reference* — Compose Specification, legacy 2.x/3.x merge and top-level elements. https://docs.docker.com/reference/compose-file/
- Docker, *Control startup and shutdown order* — `depends_on`, conditions and health checks. https://docs.docker.com/compose/how-tos/startup-order/
- Docker, *Define and manage networks* — default, user-defined, internal, external, IPAM and driver options. https://docs.docker.com/reference/compose-file/networks/
- Docker, *Define and manage volumes* — named volumes, drivers, external volumes and lifecycle. https://docs.docker.com/reference/compose-file/volumes/
- Docker, *Secrets* — file and environment sources, service grants and Swarm limits. https://docs.docker.com/reference/compose-file/secrets/
- Docker, *Profiles* — service gating, `--profile` and dependency behaviour. https://docs.docker.com/compose/how-tos/profiles/
- Docker, *Merge Compose files* — file order, merge rules and relative paths. https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/
- Docker, *Networking overview* — bridge, host, internal networks, DNS and published ports. https://docs.docker.com/engine/network/
- Docker, *Volumes* — writable layer, persistence, backup and restore. https://docs.docker.com/engine/storage/volumes/
- Docker, *Resource constraints* — CPU, memory, swap and OOM semantics. https://docs.docker.com/engine/containers/resource_constraints/

## Reference map

| File | Load when |
|---|---|
| [Compose model](references/compose-model.md) | You need services, networks, volumes, secrets, profiles, project isolation and override precedence. |
| [Health and lifecycle](references/health-and-lifecycle.md) | You are designing health checks, readiness conditions, restart policy, stop signals or grace periods. |
| [Networking and storage](references/networking-and-storage.md) | You need internal networks, published ports, volume ownership, persistence or backup. |
| [Failure modes](references/failure-modes.md) | A stack starts out of order, exposes a port, loses data or ignores a limit. |
| [Sources](references/sources.md) | You need the dated source register and the Compose implementation boundary. |

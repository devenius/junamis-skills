# Compose networking and storage

## When to load this reference

Load when you must design or review connectivity and persistence: user-defined networks, internal versus external exposure, published ports, DNS, named volumes, bind mounts, ownership, backup and the data-loss boundary. Load before a single-host deployment review or a "the database is reachable from the internet" report.

## Network model

| Network | Connectivity | DNS | Use |
|---|---|---|---|
| Default bridge (no Compose network) | Containers can reach each other by IP; host access via publishing | No service-name resolution between containers | Avoid for multi-service stacks |
| Compose default network | All services on one user-defined bridge | Service name resolves | Small stacks with no isolation need |
| Explicit user-defined network | Only attached services can communicate | Service name and aliases resolve | Normal multi-service design |
| `internal: true` | No external connectivity | Service name resolves inside | Backend databases and internal APIs |
| `external: true` | Pre-existing network | Depends on that network | Shared or operator-managed networks |
| Host network | Shares the host stack | Host resolver | Only with a documented reason |
| Overlay | Multi-daemon Swarm | Service discovery | Swarm, not plain Compose |

Rules:

- Declare at least a frontend and a backend network when a proxy must reach both and a database must not.
- Attach a service only to the networks it needs.
- Internal networks remove external connectivity; a service that must pull updates or call the internet cannot live only on one.
- Service-name DNS works because the service is attached to a user-defined network. Static addresses and aliases are optional and add coupling.

## Published ports

| Form | Meaning | Exposure |
|---|---|---|
| `expose: ["5432"]` | Documents a container port | Not published to the host |
| `ports: ["5432:5432"]` | Publishes on all host interfaces by default | Reachable from the network |
| `ports: ["127.0.0.1:5432:5432"]` | Publishes on loopback | Reachable only from the host |
| `ports: ["8080:80"]` | Host 8080 to container 80 | Reachable from the network |
| `network_mode: host` | No separate network namespace | All container ports are host ports |

Decision rules:

- Publish only the frontend or proxy port that users need.
- Bind admin, metrics and database ports to loopback or do not publish them.
- Publishing a port overrides network isolation for that port; an internal network does not protect a published database port.
- Host port collisions are a host-level concern; check what already listens before publishing.
- UDP and IPv6 need explicit syntax and testing; do not assume a TCP rule covers them.
- A host firewall may not see container traffic the way it sees host processes; verify the actual path.

## DNS and service discovery

- On a user-defined network, a service is reachable by its service name and by network aliases.
- The embedded DNS server forwards external lookups to the host resolver.
- The default bridge does not provide the same automatic name resolution; use a user-defined network.
- A container's hostname defaults to its container ID unless set.
- Custom host entries on the host are not inherited by containers.
- DNS failures often look like application timeouts; test resolution separately from connectivity.

## Volume model

| Mount | Managed by | Lifecycle | Use |
|---|---|---|---|
| Named volume | Docker | Survives container removal | Persistent application data |
| Anonymous volume | Docker | Survives container removal unless removed with it | Temporary or image-populated data |
| Bind mount | Host path | Independent of Docker | Source code in development, host-managed data |
| `tmpfs` | Memory | Lost on stop | Scratch space, secrets at runtime where appropriate |
| External volume | Operator | Outside the project | Shared or pre-provisioned data |

Rules:

- State that must survive recreation belongs on a named volume or a deliberate bind mount.
- The writable layer is destroyed with the container; do not store state there.
- Use `read_only: true` for mounts a service only reads.
- A non-empty volume mounted over a directory obscures the image content; an empty volume can be pre-populated from the image by default.
- Volume drivers and options are platform-specific; confirm availability before relying on them.
- Anonymous volumes accumulate and are easy to lose track of; prefer named volumes.

## Ownership and permissions

| Symptom | Likely cause | Fix |
|---|---|---|
| Non-root service cannot write | Volume or bind path owned by root | Align UID/GID, set ownership, use an init step |
| Files created as the wrong host user | Container UID maps to a different host UID | Choose a numeric UID and document the mapping |
| Read-only mount rejects writes | Mount or root filesystem is read-only | Add a writable path only where needed |
| Permission changes lost after recreation | Ownership was changed only in the writable layer | Set ownership on the volume or host path explicitly |

Named volumes inherit ownership from the image only when first created. A later ownership change in the image does not automatically rewrite an existing volume. Document the UID/GID and the initialization step.

## Backup and restore

For each stateful volume:

1. Identify the service and the exact mount path.
2. Stop or quiesce writers, or use the application's consistent backup mechanism.
3. Copy the data to a separate location with enough space.
4. Record the volume name, driver, options and application version.
5. Restore into a disposable stack and verify the application reads the data.
6. Record the restore duration and any manual step.

The documented container-based pattern mounts the volume into a temporary container and archives it to a host path. It is an example, not a universal backup policy; database consistency and retention belong to the application and storage skills.

## Destructive operations

| Command | Effect | Precondition |
|---|---|---|
| `docker compose down` | Removes containers and networks | Safe only if state is on volumes or external storage |
| `docker compose down -v` | Also removes named volumes declared by the project | Explicit approval, verified backup, named data-loss boundary |
| `docker volume rm <name>` | Removes one volume | Confirm no service needs it and a backup exists |
| `docker volume prune` | Removes unused volumes | Confirm what is unused and what is retained |
| Changing a volume driver | May make existing data unreadable | Migrate data first; do not assume in-place conversion |

Never present `down -v`, volume prune or a driver change as routine cleanup.

## Review checklist

- [ ] Networks are explicit and least-connected.
- [ ] Backend services are internal or unpublished.
- [ ] Only required host ports are published, with bind addresses reviewed.
- [ ] Service-name DNS is used instead of static addresses where possible.
- [ ] State is on named volumes or deliberate bind mounts.
- [ ] UID/GID ownership is documented and tested as the runtime user.
- [ ] Read-only mounts and filesystems are used where the application allows.
- [ ] Backup and restore are defined and tested for each stateful volume.
- [ ] Destructive commands are flagged and left to the user.

## Sources

- Docker, *Networking overview* — bridge, host, none, user-defined networks, DNS and publishing. https://docs.docker.com/engine/network/ — opened 2026-12-08.
- Docker, *Compose networks* — default, internal, external, IPAM and driver options. https://docs.docker.com/reference/compose-file/networks/ — opened 2026-12-08.
- Docker, *Compose volumes* — named volumes, drivers, external lifecycle. https://docs.docker.com/reference/compose-file/volumes/ — opened 2026-12-08.
- Docker, *Volumes* — writable layer, volume lifecycle, backup and restore. https://docs.docker.com/engine/storage/volumes/ — opened 2026-12-08.

# Selection and composition

## When to load this reference

Load when the request is broad, when image, Compose, security and runtime concerns are entangled, or when someone proposes Docker Compose for a problem that needs an orchestrator. It gives the child-selection matrix, the single-container versus Compose versus orchestrator decision, and the handoff boundaries to Linux, security and delivery skills.

## Select one child first

| Evidence | Owning capability | Why not the family |
|---|---|---|
| Dockerfile stages, base image, cache misses, image size, runtime user, entrypoint | `docker-images` | The artifact is the unit of change. |
| Service graph, startup order, private networks, published ports, volumes, profiles, overrides | `docker-compose` | The relationship between containers is the unit of change. |
| Socket mount, rootless, capabilities, seccomp, LSM, device access, read-only root, signing policy | `docker-security` | Privilege and provenance policy is the unit of change. |
| Memory/CPU/pids limits, OOM, logs, rotation, health, restart, stop grace, backup, recovery | `docker-operations` | Runtime behaviour is the unit of change. |

Add a second child only when the first has produced evidence that crosses the boundary. Examples: a Compose fix that requires a new health-check binary in the image (`docker-compose` + `docker-images`); a runtime OOM that is caused by a memory limit the application cannot meet (`docker-operations` + application skill).

## Single container, Compose or orchestrator

| Requirement | Default | Stop and route when |
|---|---|---|
| One process, one host, no service graph | `docker run` or a single service | You are about to add orchestration concepts for one container. |
| Several services, one host, local development or a small deployment | Compose | Multi-node scheduling, rolling updates, autoscaling or HA is required. |
| Multi-node scheduling, self-healing, rollout control, service discovery across hosts | Orchestrator | Compose is being stretched with external scripts to emulate scheduling. |
| Managed container platform | Cloud container service | You need provider IAM, networking and registry design from `cloud` (planned). |
| Batch or scheduled job | The platform's job mechanism or a supervisor | You are using `restart: always` to fake a scheduler. |

Compose is a client-side composition tool for a single Docker host. It does not provide multi-node placement, rolling replacement with health gating, or high availability. Do not present it as a Kubernetes substitute.

## Container or virtual machine

| Constraint | Container | Virtual machine |
|---|---|---|
| Kernel isolation required | Shared kernel; not sufficient alone | Separate kernel and hardware virtualization boundary |
| Fast start and high density | Strong fit | Weaker fit |
| Different kernel or OS | Not available | Available |
| Untrusted multi-tenant code | Requires strong sandboxing and review | Often the simpler boundary |
| GPU, device or privileged access | Possible but widens the host boundary | Isolated by the hypervisor |

Choose from the threat model and the kernel requirements, not from familiarity.

## Platform matrix

| Platform | Discovery point | Common trap |
|---|---|---|
| Docker Engine on Linux | Native namespaces, cgroups and bridge networking | Treating Desktop defaults as Engine defaults |
| Docker Desktop | Managed VM, file-sharing and resource settings | Assuming host paths, networking or limits behave as on Linux |
| Rootless Engine | User namespace, different socket path, restricted ports and storage | Assuming rootful features or paths are available |
| Remote daemon or context | Client talks to another host | Building or inspecting the wrong daemon |
| Swarm | Services, overlay networks, deploy keys | Mixing Swarm semantics into a Compose-only stack |

Record the actual context before claiming a result. A `docker build` on a laptop proves the laptop's builder, not the remote host.

## Host integration

Container behaviour depends on host settings the image cannot see. Discover them before changing a container flag.

| Area | What to discover | Why it matters |
|---|---|---|
| Storage | Storage driver or containerd image store, backing filesystem, free space and inodes | Writable-layer I/O and disk exhaustion affect every container |
| Firewall | iptables or nftables backend, Docker-managed rules, DOCKER-USER chain where present, firewalld zone, UFW presence | Published ports and bridge traffic may not follow the host firewall's default path |
| DNS | Embedded DNS or host resolver copy, custom networks, search domains | Name resolution differs between default bridge and user-defined networks |
| Time | Host NTP/chrony source and clock offset, container timezone | Containers share the host clock; image timezone is configuration |
| User mapping | Rootless, `userns-remap`, subordinate UID/GID ranges, volume and bind ownership | Container UID 0 may map to a high, unprivileged host UID |
| Forwarding | `ip_forward`, bridge and veth interfaces, NAT, forwarded-packet policy | Docker may enable forwarding and set a drop policy for forwarded traffic |

### Read-only checks

- `docker info` for storage driver or image store, cgroup version and security options.
- `docker network inspect <net>` for driver, internal flag, subnet and gateway.
- `docker inspect <container>` for mounts, network mode, published ports and user.
- Host: forwarding sysctls, firewall backend and status, resolver configuration, time-sync status, `/etc/subuid` and `/etc/subgid`.
- Do not change these; report what the user must change and why.

### Firewall and forwarding

- Docker creates firewall rules for bridge networks to implement isolation, port publishing and NAT. The documented guidance is not to modify Docker-created rules.
- Published container traffic is diverted through NAT before the host `INPUT`/`OUTPUT` path. Docker's documentation describes Docker and UFW as incompatible in this respect: a UFW rule that appears to deny a port may not block published container traffic.
- On iptables-backed setups, `DOCKER-USER` is the supported place for user rules. Verify the actual chain, backend and rule set on the host rather than assuming a layout.
- firewalld integration creates a `docker` zone and a forwarding policy. Verify the live state.
- Setting the `iptables` or `ip6tables` daemon keys to `false` prevents most Docker rules, is documented as inappropriate for most users, and is likely to break container networking. Do not offer it as a quick firewall fix.
- Docker may enable IP forwarding and set a drop policy for forwarded packets. Router, VPN or cross-host use needs explicit design.
- Host firewall, forwarding, daemon and sysctl changes are user-executed. Cross-host policy, NAT, conntrack and packet capture belong to `linux-networking`.

### DNS and time

- User-defined networks use Docker's embedded DNS; containers on the default bridge receive a copy of the host resolver configuration. Service names resolve on user-defined networks, not through default-bridge name lookup.
- Test name resolution separately from connectivity; a DNS failure often presents as an application timeout.
- Container wall-clock time comes from the host kernel. Fix time on the host; do not run a second NTP daemon in every container.
- Timezone and locale are image or environment configuration, not the clock. The time namespace can offset boot or monotonic clocks for specific workloads; it is not a general time-sync mechanism.
- TLS, token expiry and log correlation fail in confusing ways when the host clock drifts.

### User mapping and storage

- Rootless mode runs the daemon and containers inside a user namespace.
- `userns-remap` maps container UID/GID ranges to subordinate host IDs from `/etc/subuid` and `/etc/subgid`; the daemon still runs as root.
- Bind mounts and volumes may show shifted ownership under either mode. Pre-arrange ownership and test as the runtime user; some features are incompatible with remapping.
- Classic storage drivers and the containerd image store differ. Discover which is active before discussing layer storage or performance.
- Writable-layer writes are slower than volumes for write-heavy workloads. Docker's storage area, images, build cache, volumes and logs share the host filesystem, so check space and inodes.
- Host user, permission, filesystem and backup decisions belong to `linux-security` and `linux-storage`.

### Decision rules

| Symptom | Check first | Do not |
|---|---|---|
| Published port reachable despite a host firewall deny | Docker NAT path, bind address and backend | Assume UFW or firewalld is authoritative for published ports |
| Container cannot reach the internet | Forwarding, NAT, DNS and host resolver | Disable the firewall or set `iptables: false` |
| Service name does not resolve | Network membership and user-defined DNS | Add a public resolver or `/etc/hosts` as the first fix |
| Timestamps or TLS fail | Host clock and time-sync status | Restart containers or disable verification |
| Permission denied on a bind mount | UID mapping and host ownership | `chmod 777` |
| Host disk full | Image store, layers, logs and volumes | Prune volumes without approval |

## Handoff boundaries

| Question | Hand off to |
|---|---|
| Kernel, cgroup, process, service, permission or host filesystem behaviour | `linux`, `linux-system` |
| Bridge, port, DNS, conntrack, nftables or packet diagnosis | `linux-networking` |
| Disk, inode, mount, LVM, encryption or host-path backup | `linux-storage` |
| Host hardening, sshd, sudo, LSM, patch posture | `linux-security` |
| Credential storage, injection, rotation and leak response | `security-secrets` |
| SBOM, signing, provenance and dependency trust policy | `security-supply-chain` |
| Build/test/publish stages and pipeline identity | `devops-ci-cd` |
| Post-deploy verification and rollback readiness | `devops-deployment` |
| Logs, metrics, traces and alerting | `observability` |
| SLOs, failure isolation, incident and rollback execution | `reliability`, `reliability-rollback` |
| TLS, routing and cross-host exposure | `networking` (planned) |
| Cluster workloads, probes and rollout | `kubernetes` (planned) |
| Registry replication, IAM and managed services | `cloud` (planned) |

## Anti-patterns

- **Four children at once.** Loading images, Compose, security and operations for one narrow fix produces conflicting advice and hides the actual layer.
- **Compose as an orchestrator.** Do not fake rolling updates, leader election or multi-node placement with scripts and restart policies.
- **Kubernetes habits in Compose.** Probes, resource keys and networking models do not map one-to-one; verify each key against the Compose Specification.
- **Security as a final flag.** Dropping capabilities or switching to non-root after the image and Compose contract are fixed often breaks writes, ports or health checks.
- **Host work inside the container.** Package, kernel, firewall and storage changes belong to the Linux skills unless the task is explicitly about the image contract.

## Selection record

Write down:

1. The symptom and the evidence for the suspected layer.
2. The selected child and the reason.
3. Any second child and the boundary it crosses.
4. What was inspected versus inferred.
5. The pending action the user must perform.

A short, evidence-backed selection beats a broad review that touches every layer superficially.

## Sources

- Docker, *Networking overview* — bridge, host, none, overlay, user-defined networks and DNS. https://docs.docker.com/engine/network/ — opened 2026-12-08.
- Docker, *Rootless mode* — daemon and container privilege model, socket path and prerequisites. https://docs.docker.com/engine/security/rootless/ — opened 2026-12-08.
- Docker, *Resource constraints* — CPU, memory, swap and OOM controls. https://docs.docker.com/engine/containers/resource_constraints/ — opened 2026-12-08.
- Docker, *Docker Engine security* — daemon attack surface, capabilities and user namespaces. https://docs.docker.com/engine/security/ — opened 2026-12-08.
- Docker, *Packet filtering and firewalls* — bridge-network rules, iptables/nftables backend, DOCKER-USER, UFW and firewalld interaction, forwarding policy. https://docs.docker.com/engine/network/packet-filtering-firewalls/ — opened 2026-12-08.
- Docker, *Isolate containers with a user namespace* — `userns-remap`, subordinate UID/GID ranges and volume ownership. https://docs.docker.com/engine/security/userns-remap/ — opened 2026-12-08.
- Docker, *Storage drivers* — image layers, writable layer, copy-on-write, classic drivers and the containerd image store. https://docs.docker.com/engine/storage/drivers/ — opened 2026-12-08.
- Docker, *Compose startup order* — dependency ordering and readiness conditions. https://docs.docker.com/compose/how-tos/startup-order/ — opened 2026-12-08.
- Docker, *Merge Compose files* — override order and merge rules. https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/ — opened 2026-12-08.

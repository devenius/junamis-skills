# Container model

## When to load this reference

Load when you must explain what a container is before changing one: the OCI artifact model, which kernel features isolate a process, where the writable layer and volumes sit, and why a container is not a virtual machine. Load before diagnosing a "container breakout" claim, a resource-limit surprise or a data-loss report.

## The artifact model

An OCI image is content-addressed. The pieces you will encounter:

| Piece | Role | Identity |
|---|---|---|
| Image index | Optional list of platform-specific manifests, plus attestation manifests | Digest |
| Manifest | Points to one config and an ordered set of layers | Digest |
| Config | Architecture, OS, command, entrypoint, user, environment, labels, health check | Digest |
| Layers | Filesystem changes applied in order | Digest per layer |
| Tag | Human-readable pointer to an index or manifest | Mutable |

A tag can be moved; a digest cannot. Record the digest of the exact platform variant that runs. A multi-platform index digest and a platform manifest digest are different identifiers, so state which one you recorded.

Docker uses the image model but stores and runs it through its own engine and containerd integration. OCI defines the image and runtime formats, not Docker's CLI, Compose model or daemon policy.

## Kernel isolation

A container is a process tree with restricted views and accounted resources, sharing the host kernel.

| Namespace | Isolates | Typical container effect |
|---|---|---|
| PID | Process IDs | Container process can be PID 1 and cannot see host processes |
| Network | Interfaces, addresses, routes, ports | Separate stack and loopback; published ports bridge to the host |
| Mount | Mount points | Own root filesystem view; bind mounts pierce it deliberately |
| UTS | Hostname and domain name | Container hostname differs from host |
| IPC | System V IPC and POSIX message queues | Separate shared-memory namespace |
| User | UID/GID mapping | Root in the container can map to non-root on the host when enabled |
| Cgroup | Cgroup root view | Hides the host cgroup path |
| Time | Boot and monotonic clocks | Rarely used; relevant to time-sensitive workloads |

Namespaces restrict visibility, not CPU, memory or I/O. Cgroup v2 supplies accounting and limits through a single hierarchy; controllers are enabled top-down and a non-root cgroup cannot both hold processes and distribute domain resources to children. Docker maps its flags onto cgroup settings, so the effective value must be read from the running container, not inferred from the command line.

## Filesystem model

- Image layers are read-only and shared between containers.
- Each container gets a writable layer managed by the storage driver.
- Removing the container removes the writable layer.
- A named volume or bind mount lives outside that lifecycle.
- `tmpfs` mounts avoid persistent storage but consume memory.

Consequences:

1. Data written only inside the container is not durable.
2. Replacing a container does not automatically carry the old writable layer forward.
3. Mounting an empty named volume over a non-empty image directory copies the image content into the volume by default; a non-empty volume obscures the image content.
4. Backup must target the volume or host path, and restore must be tested, not assumed.

## What isolation does and does not provide

| Boundary | Provided by default | Not provided |
|---|---|---|
| Process visibility | PID, mount, IPC, UTS and network namespaces | Protection from kernel vulnerabilities |
| Resource fairness | Cgroup accounting and optional limits | Limits unless you set them |
| Filesystem | Separate mount view and writable layer | Encryption, immutability or backup |
| Privilege | Capability allowlist, seccomp profile, optional LSM | A guarantee that root in the container is harmless |
| Network | Separate stack and user-defined networks | A firewall or TLS |
| Host access | Devices, sockets and privileged mode are opt-in | Safety when they are opted in |

Root in a container is constrained by capabilities, seccomp and LSMs, but it is still root in the same kernel. Added capabilities, host mounts, device access, host networking, privileged mode or a mounted daemon socket can collapse the boundary. Describe the actual configuration, never "containers are secure" in general.

## Decision rules

| Question | Rule |
|---|---|
| Is this a VM replacement? | No. Containers share the kernel; use a VM or sandboxed runtime when the threat model requires a hardware boundary. |
| Is state durable? | Only if it is on a volume, bind mount or external service with a tested backup. |
| Is the workload isolated from the host network? | Only if it uses a bridge or other network namespace without host networking or broad publishing. |
| Is root in the container acceptable? | Only with a documented reason, minimal capabilities, no host mounts, and a review of the runtime user. |
| Is the daemon socket safe to mount? | No for untrusted workloads; access to a rootful socket is effectively host root. |
| Are limits active? | Read the effective cgroup values in `docker inspect` or the host cgroup, not only the requested flags. |

## Common misconceptions

- "The container has its own kernel." False; it has its own namespaces and cgroup view.
- "A read-only root makes the container immutable." False; volumes, tmpfs and writable mounts may still change.
- "User namespaces are on by default." False in the documented Docker Engine model; verify the daemon's security options.
- "Memory limit means the application sees that limit." Runtime and language heuristics may read host values; verify application behaviour.
- "A digest proves the image is safe." It proves content identity, not absence of vulnerabilities or malicious content.

## Sources

- Docker, *Docker Engine security* — namespaces, cgroups, daemon surface, capabilities, user namespaces. https://docs.docker.com/engine/security/ — opened 2026-12-08.
- Docker, *Volumes* — image versus writable layer, volume lifecycle, backup and restore. https://docs.docker.com/engine/storage/volumes/ — opened 2026-12-08.
- Docker, *Networking overview* — bridge, host, none, overlay and user-defined networks. https://docs.docker.com/engine/network/ — opened 2026-12-08.
- OCI, *Image Format Specification* — index, manifest, config, layer and descriptor model. https://github.com/opencontainers/image-spec — opened 2026-12-08.
- OCI, *Runtime Specification* — bundle, config, namespace, cgroup and lifecycle model. https://github.com/opencontainers/runtime-spec — opened 2026-12-08.
- Linux man-pages 6.19, *namespaces(7)* — namespace types, `/proc/pid/ns`, lifetime; page dated 2026-02-08. https://man7.org/linux/man-pages/man7/namespaces.7.html — opened 2026-12-08.
- Linux kernel documentation, *Control Group v2* — single hierarchy, controllers, weights, limits, delegation; page banner 7.4.0-rc6. https://docs.kernel.org/admin-guide/cgroup-v2.html — opened 2026-12-08.

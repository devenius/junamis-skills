# Docker source selection

## When to load this reference

Load when you need to justify a Docker claim, choose the authoritative page for a detected version, or record what was actually opened. It is a source-selection guide, not a duplicate of the skill's source list.

## Selection rules

1. Prefer first-party documentation for the detected engine, client and Compose version.
2. Use the OCI specifications for artifact and runtime semantics, not a blog summary.
3. Use `man7.org` and kernel documentation for namespace, cgroup and capability behaviour.
4. Use the base-image publisher and application toolchain for their own build guidance.
5. Record the page, the retrieval date and any version banner visible on the page.
6. Do not cite a page as reviewed unless it was opened; do not cite a version you did not verify.
7. Treat Docker Desktop, Docker Engine, BuildKit and Compose as separate release trains.

## Topic map

| Topic | Primary page | Verify |
|---|---|---|
| Daemon attack surface, namespaces, capabilities, user namespaces | Docker, *Docker Engine security* | Page current; distribution and daemon security options |
| Rootless operation | Docker, *Rootless mode* | Prerequisites, socket path and feature limits |
| Bridge, host, overlay and DNS | Docker, *Networking overview* | Engine version and driver availability |
| Host firewall and forwarding | Docker, *Packet filtering and firewalls* | Backend, chain layout and version |
| User namespace remapping | Docker, *Isolate containers with a user namespace* | Subordinate UID/GID ranges and feature limits |
| Storage driver and image store | Docker, *Storage drivers* | Active driver or image store and backing filesystem |
| CPU, memory, swap and OOM | Docker, *Resource constraints* | Kernel cgroup support and effective values |
| Volumes, backup and restore | Docker, *Volumes* | Storage driver and backup procedure |
| Dockerfile instructions and build secrets | Docker, *Dockerfile reference* | Dockerfile syntax and BuildKit version |
| Multi-stage, cache and base pinning | Docker, *Building best practices* | Builder and base-image tags |
| Provenance and SBOM | Docker, *Build attestations* | Driver, image store and build flags |
| Compose keys and specification | Docker, *Compose file reference* | Compose CLI version |
| Compose startup order | Docker, *Compose startup order* | `depends_on` condition support |
| Compose networks | Docker, *Compose networks* | `internal`, driver and IPAM support |
| Compose volumes | Docker, *Compose volumes* | Driver options, `external`, lifecycle |
| Compose secrets | Docker, *Compose secrets* | `file` versus `environment`, Swarm limits |
| Compose profiles | Docker, *Compose profiles* | CLI profile flags and dependency behaviour |
| Compose overrides | Docker, *Merge Compose files* | Merge rules and relative-path behaviour |
| Image format | OCI, *Image Format Specification* | Spec revision and media types |
| Runtime format | OCI, *Runtime Specification* | Bundle, config and platform features |
| Namespaces | `namespaces(7)` | man-pages release |
| Cgroup v2 | Linux kernel, *Control Group v2* | Kernel version and controller availability |

## Version-anchor discipline

Version anchors recorded during authoring on 2026-12-08: Engine 29.10.1, Engine API 1.57, BuildKit 0.35.1 and Compose 5.8.1. Treat those as starting points, not as the user's installation. Before a version-dependent statement:

- Run or request `docker version`, `docker context show` and `docker info`.
- Request the Compose version and whether the plugin or standalone binary is used.
- Check the builder and image store for BuildKit-only features.
- Check the host kernel and cgroup version for resource behaviour.
- Mark preview, release-candidate or platform-only features explicitly.

If the version cannot be discovered, phrase the advice conditionally and say what must be checked.

## Evidence labels

Use consistent labels in a report:

- **Inspected** — output you saw or the user pasted, with the command and environment.
- **Reported** — a fact the user stated but you did not verify.
- **Inferred** — a conclusion from repository files or conventions.
- **Unverified** — a required check that could not run.
- **Blocked** — a decision or access is missing.

Do not promote inferred or reported facts to inspected without new evidence.

## Pages opened for this review

All opened 2026-12-08:

- https://docs.docker.com/engine/security/
- https://docs.docker.com/engine/security/rootless/
- https://docs.docker.com/engine/network/
- https://docs.docker.com/engine/network/packet-filtering-firewalls/
- https://docs.docker.com/engine/security/userns-remap/
- https://docs.docker.com/engine/storage/drivers/
- https://docs.docker.com/engine/containers/resource_constraints/
- https://docs.docker.com/engine/storage/volumes/
- https://docs.docker.com/build/building/best-practices/
- https://docs.docker.com/reference/dockerfile/
- https://docs.docker.com/build/attestations/
- https://docs.docker.com/compose/how-tos/startup-order/
- https://docs.docker.com/compose/how-tos/profiles/
- https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/
- https://docs.docker.com/reference/compose-file/
- https://docs.docker.com/reference/compose-file/networks/
- https://docs.docker.com/reference/compose-file/volumes/
- https://docs.docker.com/reference/compose-file/secrets/
- https://github.com/opencontainers/image-spec
- https://github.com/opencontainers/runtime-spec
- https://man7.org/linux/man-pages/man7/namespaces.7.html
- https://docs.kernel.org/admin-guide/cgroup-v2.html

## Sources

- The pages listed above, opened 2026-12-08; Docker pages carry no fixed edition, the OCI repository is versioned by release, `namespaces(7)` is man-pages 6.19 dated 2026-02-08, and the kernel cgroup page showed 7.4.0-rc6.

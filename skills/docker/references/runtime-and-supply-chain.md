# Runtime and supply chain

## When to load this reference

Load when you need to identify an artifact beyond its tag, reason about container lifecycle and exit behaviour, describe registry and pull mechanics, or state what provenance, signing and scanning do and do not prove. Load before a promotion, incident review or "is this image the one we built?" question.

## Image identity

| Reference form | Stable | Use |
|---|---|---|
| `repo:latest` | No | Local experiments only; never a deploy identity |
| `repo:1.4.2` | No by default; the publisher may move the tag | Human-readable release label |
| `repo@sha256:...` | Yes, content-addressed | Deploy, audit, rollback and reproducibility records |
| Index digest | Yes | Multi-platform image set; may not equal the platform manifest |
| Platform manifest digest | Yes | Exact architecture variant that runs |

Record both the tag and the digest. Confirm the running container's image digest from `docker inspect`, not only the tag used at start. If a registry or runtime reports an index digest, note the platform variant resolved on the host.

Pinning a digest stops silent change but also stops automatic base updates. Pair it with a deliberate update mechanism and a rebuild cadence so security fixes are not frozen out.

## Lifecycle and exit behaviour

| Operation | What it changes | Safety note |
|---|---|---|
| `create` | Creates a container and writable layer | No process yet |
| `start` | Starts PID 1 | Readiness is not implied |
| `stop` | Sends the stop signal, waits, then kills | Grace depends on the signal and the process tree |
| `restart` | Stop and start the same container | Writable-layer changes persist; image changes do not |
| `pause` | Freezes processes via the freezer cgroup | Not a stop; connections may time out |
| `exec` | Starts another process in the container | Not a shell into PID 1; changes may be lost on replacement |
| `logs` | Reads the configured logging path | Rotation and driver determine what is retained |
| `rm` | Removes the container and writable layer | Named volumes remain unless explicitly removed |

PID 1 has special signal semantics. A shell-form entrypoint or a wrapper that does not `exec` the application may not forward SIGTERM, so `stop` waits for the grace period and then kills the process. Verify the stop path with a disposable container.

Exit codes are application-defined unless the runtime or orchestrator assigns meaning. Do not infer "OOM" from a nonzero code alone; check events, cgroup memory events and kernel logs.

## Registry and pull path

The pull path is: resolve reference, authenticate, fetch the index or manifest, select the platform, fetch layers, verify digests, unpack into the local store.

| Question | Evidence |
|---|---|
| Which registry and repository? | Image reference and `docker info` registry configuration |
| Is authentication scoped? | Credential helper or login context; never print the credential |
| Is the tag mutable? | Compare resolved digest over time or inspect the registry |
| Is the platform available? | Manifest list or index for the target architecture |
| Is the layer cached locally? | Pull output and local image store |
| Is the registry trusted? | Policy, TLS, content trust or signature verification where configured |

Do not claim a push, pull, signature verification or scan happened because a command exists. State the command and whether it was run.

## Provenance, SBOM and scanning

- **Provenance attestation** records how an image was built. BuildKit adds a default minimal provenance attestation in the documented build flow; the maximum mode records more detail. Driver and image-store support determine whether attestations can be attached.
- **SBOM attestation** lists software artifacts in the image or used to build it. It is evidence, not a vulnerability verdict.
- **Signing** binds an identity to a digest. It does not prove the code is vulnerability-free, and verification policy must exist at admission or deploy time to matter.
- **Scanning** reports known vulnerabilities in the database and configuration of the moment. It misses unknown vulnerabilities, misconfiguration, secrets, supply-chain compromise and runtime behaviour.
- **Reproducibility** is not the same as provenance. A reproducible build can still contain a vulnerable dependency; a provenance record can describe a non-reproducible build.

| Claim | What it needs |
|---|---|
| "This is the artifact we built" | Digest plus build record or provenance |
| "This artifact is signed" | Signature and verified identity, not only a key |
| "No known vulnerabilities" | Scan scope, database date, severity policy and exceptions |
| "The base is current" | Base digest, update date and comparison with the vendor's current release |
| "The image is reproducible" | A second clean build and a comparison method |

Never invent CVE identifiers, severity counts or scanner output. If no scan was run, say so.

## Supply-chain checklist

1. Base images come from a trusted publisher and are pinned by digest.
2. Build inputs, lockfiles and toolchain versions are recorded.
3. Build secrets use a secret mount, not `ARG`, `ENV` or a copied file.
4. The final image excludes build tools, package caches, VCS data and test fixtures.
5. The runtime user is numeric and non-root unless documented otherwise.
6. Provenance and SBOM generation are enabled where the builder supports them.
7. A scan and an exception policy exist; findings have an owner.
8. Registry authentication is scoped and short-lived where possible.
9. The deployed digest matches the reviewed digest.
10. A rollback digest and retention window exist before promotion.

## Version-aware notes

- BuildKit features such as cache mounts, secret mounts and attestations depend on the builder and frontend version. Discover before using them.
- The classic image store and the containerd image store differ in index and attestation support.
- Compose v2 and later implement the Compose Specification; legacy 2.x/3.x file versions were merged into it. Do not assume a key exists because an old example used it.
- Docker Desktop, Docker Engine and Compose have separate release cadences. A feature present in one is not proof of the others.

## Sources

- Docker, *Dockerfile reference* — `ARG` visibility in history, build secret mounts, cache mounts. https://docs.docker.com/reference/dockerfile/ — opened 2026-12-08.
- Docker, *Building best practices* — digest pinning, base choice, rebuild cadence, cache and `.dockerignore`. https://docs.docker.com/build/building/best-practices/ — opened 2026-12-08.
- Docker, *Build attestations* — SBOM, provenance, in-toto, image index and driver support. https://docs.docker.com/build/attestations/ — opened 2026-12-08.
- Docker, *Volumes* — volume lifecycle, writable-layer loss and restore. https://docs.docker.com/engine/storage/volumes/ — opened 2026-12-08.
- Docker, *Compose file reference* — Compose Specification and legacy version merge. https://docs.docker.com/reference/compose-file/ — opened 2026-12-08.
- OCI, *Image Format Specification* — content-addressed index, manifest and layers. https://github.com/opencontainers/image-spec — opened 2026-12-08.

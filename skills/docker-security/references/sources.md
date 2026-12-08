# Source selection for Docker security

## When to load this reference

Load when you need the provenance behind a security claim, when two sources disagree about a default or flag, or when you must state which parts of a review were verified against documentation and which were inferred from the local host.

## Authority order

| Rank | Source | Use for | Do not use for |
|---|---|---|---|
| 1 | The running Engine, client, kernel and registry | Effective configuration, installed version, actual profile and label | General capability or default behaviour across versions |
| 2 | Official Docker documentation for the installed release line | Flags, defaults, daemon behaviour, retirement notices | Host distribution policy or kernel specifics |
| 3 | OCI runtime and image specifications | Neutral container configuration fields and runtime contract | Docker CLI syntax or a specific daemon default |
| 4 | Linux man-pages and kernel documentation for the installed kernel | Capability meanings, namespace and cgroup semantics, LSM interfaces | Docker defaults or registry behaviour |
| 5 | Distribution documentation for the detected release | AppArmor/SELinux policy, package versions, backports | Docker CLI flags or OCI field names |
| 6 | Project-local policy, threat model and incident record | Accepted risk, ownership, exceptions | Public technical facts |

If ranks 1 and 2 conflict, the running system wins for "what is true here"; the documentation wins for "what the release intends". Record the discrepancy instead of averaging it.

## Dated register

| Topic | Source | Retrieved | Version note |
|---|---|---|---|
| Engine security model | <https://docs.docker.com/engine/security/> | 2026-12-08 | Living page; confirm the installed Engine |
| Seccomp | <https://docs.docker.com/engine/security/seccomp/> | 2026-12-08 | Default profile contents change with Engine releases |
| User-namespace remapping | <https://docs.docker.com/engine/security/userns-remap/> | 2026-12-08 | Availability and limitations are kernel- and storage-driver-dependent |
| Rootless mode | <https://docs.docker.com/engine/security/rootless/> | 2026-12-08 | Prerequisites and feature gaps vary by distribution |
| Run-time security options | <https://docs.docker.com/reference/cli/docker/container/run/> | 2026-12-08 | CLI and API version matter; the page lists API-gated options |
| AppArmor profiles | <https://docs.docker.com/engine/security/apparmor/> | 2026-12-08 | Mentions Engine 29.8 for custom daemon templates |
| Daemon socket protection | <https://docs.docker.com/engine/security/protect-access/> | 2026-12-08 | TLS and SSH behaviour; confirm client and daemon versions |
| Content trust and retirement | <https://docs.docker.com/engine/security/trust/> | 2026-12-08 | Notary v1 shutdown documented for 2026-12-08 |
| Build attestations | <https://docs.docker.com/build/attestations/> | 2026-12-08 | Builder driver and image-store support matter |
| OCI runtime configuration | <https://github.com/opencontainers/runtime-spec/blob/main/config.md> | 2026-12-08 | Specification `main`; pin a released version for a formal claim |
| Linux capabilities | <https://man7.org/linux/man-pages/man7/capabilities.7.html> | 2026-12-08 | Man-pages release and kernel version matter |

## Version gating

Check and record before giving version-specific advice:

- `docker version` for client, Engine and API.
- `docker info` for rootless mode, cgroup version, security options, logging driver and storage driver.
- `docker context show` and `DOCKER_HOST` for the actual daemon.
- Kernel release and distribution release for available LSMs, user namespaces and cgroup controllers.
- Registry and orchestrator versions for signature, attestation and secret features.

Reference anchors checked 2026-12-08 — Engine 29.10.1, Compose 5.8.1, kernel 7.3.8/6.18.67 — are orientation for this revision. They are not facts about the target host, and Docker Desktop, rootless mode and managed platforms expose different controls.

## Claims not to make

- Do not state that a container is "secure" from a configuration list. State which boundary was tested and what remains.
- Do not claim a signature, attestation or scan proves safety; state identity, digest, predicate and scan date.
- Do not assert a CVE, fixed version or affected range without opening the advisory itself.
- Do not claim a seccomp, LSM or userns control is active because it was configured; read the effective state.
- Do not claim a denial test passed if it was not run in a disposable environment.
- Do not cite a source as reviewed unless it was opened and its retrieval date recorded.

## Sources

- Docker, *Docker Engine security* — <https://docs.docker.com/engine/security/> — accessed 2026-12-08.
- Docker, *Seccomp security profiles for Docker* — <https://docs.docker.com/engine/security/seccomp/> — accessed 2026-12-08.
- Docker, *Isolate containers with a user namespace* — <https://docs.docker.com/engine/security/userns-remap/> — accessed 2026-12-08.
- Docker, *Rootless mode* — <https://docs.docker.com/engine/security/rootless/> — accessed 2026-12-08.
- Docker, *docker container run* — <https://docs.docker.com/reference/cli/docker/container/run/> — accessed 2026-12-08.
- Docker, *AppArmor security profiles for Docker* — <https://docs.docker.com/engine/security/apparmor/> — accessed 2026-12-08.
- Docker, *Protect the Docker daemon socket* — <https://docs.docker.com/engine/security/protect-access/> — accessed 2026-12-08.
- Docker, *Content trust in Docker* — <https://docs.docker.com/engine/security/trust/> — accessed 2026-12-08.
- Docker, *Build attestations* — <https://docs.docker.com/build/attestations/> — accessed 2026-12-08.
- Open Container Initiative, *Runtime specification — configuration* — <https://github.com/opencontainers/runtime-spec/blob/main/config.md> — accessed 2026-12-08.
- Linux man-pages, *capabilities(7)* — <https://man7.org/linux/man-pages/man7/capabilities.7.html> — accessed 2026-12-08.

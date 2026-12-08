---
name: docker-images
description: "Write and review reproducible Dockerfiles: multi-stage structure, pinned base images, cache-aware layer order, non-root runtime, exec-form entrypoint and secret-free image history. Use when building, shrinking, hardening or debugging an image, when cache reuse or reproducibility is poor, or when the runtime contract must be made explicit. Produces a reviewed Dockerfile and build plan; the user builds, tags and pushes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: docker
  category: infrastructure-devops
  kind: capability
---

# Docker images

## Purpose and activation

Outcome: a Dockerfile whose build inputs are traceable, whose final stage contains only what the application needs, whose runtime user and entrypoint are explicit, and whose identity can be recorded by digest. The image contract drives the file, not the other way round.

Activate this skill when:

- "Write a multi-stage Dockerfile" for a compiled, interpreted or static service.
- The image is large, contains compilers, shells, package caches or test data, and the attack surface must shrink.
- A source change rebuilds dependencies every time and cache reuse is poor.
- The base image floats, the build is not reproducible, or the digest must be pinned.
- The container runs as root, cannot write its data directory, or does not stop gracefully.
- A build fails at a multi-stage copy, a missing library, a user permission or an architecture mismatch.

## When not to use

- **Compose service wiring, networks, volumes or health conditions.** Use `docker-compose`.
- **Runtime limits, logging, rotation, restart policy, backup or recovery.** Use `docker-operations`.
- **Capabilities, seccomp, LSM, socket exposure, signing or provenance policy.** Use `docker-security`; this skill removes build-time risk but does not set runtime privilege policy.
- **The target is Kubernetes and the question is pod security or probes.** Use `kubernetes-workloads` (planned) after the image contract is fixed.
- **Registry deployment, promotion or rollback.** Use `devops-ci-cd` for the pipeline and `devops-deployment` for verification.
- **Application build logic, dependency selection or framework configuration.** Use the language or framework skill; this skill wires that logic into an image.
- **The request is to push, overwrite a shared tag, prune images or change registry policy.** The user performs those actions with explicit approval.

## Project discovery

| Area | What to establish |
|---|---|
| Application | Language, runtime version, build tool, package manager, lockfile, native dependencies and generated assets. |
| Existing build | Dockerfile, `.dockerignore`, build command, target stage, build arguments and CI builder. |
| Builder | BuildKit/Buildx availability, frontend syntax, driver, image store, cache backend and multi-platform support. |
| Base image | Publisher, tag, digest, libc, shell, CA certificates, time zone data, package manager and update path. |
| Target platform | `linux/amd64`, `linux/arm64` or another platform, and whether CI builds multi-platform. |
| Image contract | Expected command, entrypoint, user, working directory, writable paths, config inputs, port, stop signal and health behaviour. |
| Runtime dependencies | Shared libraries, certificates, locale, time zone, fonts, media tools and anything the final stage must retain. |
| Registry | Repository, tag policy, digest pinning, authentication scope and retention. |
| Constraints | Size budget, startup budget, non-root enforcement, read-only root, orchestrator expectations. |
| Acceptance | The command, user, size, scan and stop behaviour the user will accept. |

If the application cannot be built in the current environment, state that the Dockerfile is reviewed but unbuilt and name the missing toolchain.

## Workflow

1. **Write the image contract.** State the command, user, working directory, writable paths, configuration inputs, exposed port, stop signal and health behaviour. Resolve conflicts with the deployment target before editing the Dockerfile.
2. **Choose stages.** Separate dependency resolution, compilation or asset build, and runtime. Keep only runtime artifacts, certificates and required libraries in the final stage.
3. **Choose the base.** Prefer a trusted publisher and the smallest base that supports the application's libc, CA and debugging needs. Record the tag and digest; note the update mechanism.
4. **Pin inputs.** Pin base images by digest, pin package versions where practical, and keep lockfiles authoritative. Do not pin to a mutable minor tag and call it reproducible.
5. **Order for cache.** Copy dependency manifests and lockfiles first, install, then copy source. Use BuildKit cache mounts only where the builder supports them and the package manager benefits.
6. **Exclude the context.** Add or review `.dockerignore` for VCS data, secrets, local dependencies, build output, tests not needed at build time and editor state.
7. **Create a non-root runtime.** Add a system user and group with fixed numeric UID/GID, copy files with the right ownership, create only required writable directories and set `USER`.
8. **Harden the final stage.** Use exec-form `ENTRYPOINT`/`CMD`, remove shells and build tools where feasible, delete package caches in the same layer, and avoid setuid binaries the application does not need.
9. **Handle configuration correctly.** Build-time values in `ARG` only when non-secret and stable; runtime configuration through environment or mounted files. Never place a credential in `ARG`, `ENV` or a copied file.
10. **Build and inspect with the user.** The user runs the build with the project's builder for the target platform. Review the command and result, run the image as configured only with approval, and inspect `id`, ownership, process tree, listening ports and image history. Do not claim a build that did not run.
11. **Test reproducibility and stop.** Rebuild from a clean cache where possible and compare the functional result; state whether the digest is identical. Send the stop signal and confirm graceful exit.
12. **Scan and report.** Scan the base and installed packages, confirm no secret is present, record the digest, size, user and entrypoint, and list every unverified platform or registry step.

### Stage patterns

| Pattern | Use when | Watch out for |
|---|---|---|
| Single stage | Trivial static binary or a base that is already minimal | Build tools ship to production |
| Builder plus runtime | Compiled languages, asset pipelines, native modules | Missing shared library or CA bundle in the final stage |
| Named common base | Several images share tooling | A change to the common stage rebuilds all children |
| Distroless or scratch | Static binary with no shell or package manager | No shell for debugging; certificates and time zone data must be copied |
| Alpine or musl | Small base and compatible dependencies | glibc-only binaries and DNS or locale differences |

### Base-image decision rules

| Need | Prefer | Avoid |
|---|---|---|
| Smallest runtime with package manager | Slim distribution image | Full distribution with compilers |
| No shell, minimal attack surface | Distroless or scratch | Assuming a shell exists for health checks or entrypoints |
| glibc compatibility | Debian/Ubuntu slim or a vendor runtime | musl base with glibc-only binaries |
| Vendor-supported runtime | Official language image pinned by digest | Community image with unclear update policy |
| Debuggability in production | A documented debug variant or ephemeral debug container | Shipping a compiler and shell to every instance |

## Correctness, security, performance and operations

**Correctness**

- The final stage must contain every runtime dependency: shared libraries, CA certificates, time zone data, locale and media tools.
- `COPY --from` paths and stage names must match; test the final stage, not the builder.
- Exec-form `ENTRYPOINT` and `CMD` avoid shell parsing; a wrapper script must `exec` the application so signals reach it.
- A numeric `USER` is stable across rebuilds; a name-only user can resolve to a different UID.
- Exposed ports describe intent; publishing and binding belong to the runtime or Compose layer.

**Security**

- `ARG` values are visible in image history and can appear in provenance; never pass credentials this way. Use a build secret mount for build-time credentials and a runtime secret mechanism for runtime credentials.
- Deleting a secret in a later layer does not remove it from the earlier layer; rebuild from a clean context after any exposure.
- Remove package caches, build tools, VCS data, test fixtures and unnecessary setuid binaries from the final stage.
- Use a non-root user, a read-only root where the application allows it, and only the writable paths the application needs.
- A pinned digest proves content identity, not safety. Keep a rebuild and scan cadence.

**Reproducibility**

- Deterministic inputs include base digests, lockfiles, package versions, build arguments and toolchain versions.
- Timestamps, build metadata, network fetches and unpinned package mirrors can change the output.
- Bit-identical output is a stronger claim than functional reproducibility; state which one was tested.
- Cache mounts improve speed but are not portable build inputs and may start empty on a fresh CI builder.
- Multi-platform builds need per-platform base digests and a check that the final stage runs on each target.

**Performance**

- Measure build duration, cache reuse, image size and pull time before and after a change.
- Copy manifests before source; keep rarely changing layers early.
- Squashing layers is not a substitute for removing content; it can also hurt cache reuse.
- Do not quote size or speed improvements that were not measured in this environment.

**Operations**

- Record the build command, builder, platform and digest so a later rebuild starts from the same inputs.
- Keep the scanning and base-update cadence explicit; a pinned digest without updates accumulates known vulnerabilities.
- Treat a shared tag or registry policy as an operational control; changes need approval and a rollback digest.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Secret in a layer | Token in history, environment dump or scan | Revoke and rotate first, rebuild without it, verify history, then clean artifacts |
| Mutable base | Rebuild changes behaviour without a source diff | Resolve the current digest, pin the intended version, record the update path |
| Cache never hits | Dependency install reruns after each source edit | Copy manifests and lockfiles first, add `.dockerignore`, use cache mounts where supported |
| Broken multi-stage copy | Runtime is missing a binary, library or certificate | Inspect the final stage, copy runtime dependencies explicitly, run the final image |
| Root runtime | `id` shows uid 0, or the process cannot write | Create a numeric user, fix ownership, restrict writable paths, set `USER` |
| Permission mismatch | Non-root user cannot read or write a path | Align UID/GID, `COPY --chown`, create directories with the right mode |
| Signal swallowed | Stop waits for the grace period, then kills | Exec-form entrypoint, `exec` in wrappers, retest stop |
| Architecture mismatch | `exec format error` on the target | Build for the target platform or state the mismatch |
| Oversized image | Compilers, caches, docs or tests in the final stage | Minimal runtime stage, remove build-only content, measure |
| Unverified reproducibility | "Reproducible" without a second clean build | State the limitation or run the comparison |
| Unverified build | A Dockerfile is reported as working without a build | Keep the claim open and name the builder and command needed |

## Verification and completion criteria

Checks to run with permission, recording the environment and result:

- Build for the target platform with the project's builder; record the command and digest.
- `docker image inspect <ref>` — user, entrypoint, command, architecture, labels, exposed ports and health check.
- Run the image as configured and inspect `id`, writable paths and listening ports.
- Send the stop signal and measure whether the process exits gracefully within the grace period.
- `docker history <ref>` and a scan — build steps, secret exposure and package findings.
- Rebuild from a clean cache or a second builder where reproducibility is claimed.

Complete when:

1. The image contract is written and matches the Dockerfile.
2. The final stage builds, starts and runs as the intended non-root user.
3. Base images are pinned by digest and the update path is recorded.
4. The entrypoint is exec-form and graceful stop was tested or marked unverified.
5. Secrets and build-only tools are absent from the final image.
6. Cache, size and scan evidence is recorded, or its absence is stated.
7. The image digest is recorded and the platform is named.
8. No push, tag overwrite or registry policy change occurred without approval.

## Related first-party skills

- `docker` — parent context, engine discovery and capability selection.
- `docker-compose` — service wiring that consumes the image.
- `docker-security` — capabilities, seccomp, provenance, signing and registry trust beyond the Dockerfile.
- `docker-operations` — limits, logging, shutdown and backup after the image starts.
- `devops-ci-cd` — build, cache and publish stages in CI.
- `devops-release` — image versioning and changelog when a release is prepared.
- `security-supply-chain` — SBOM, signing and provenance policy.
- `security-secrets` — runtime secret injection and exposure response.
- `linux` — libc, user and filesystem behaviour when the host matters.
- `performance` — measured build, size and pull-time trade-offs.
- `kubernetes-workloads` (planned) — non-root, read-only root and probe expectations for cluster workloads.
- `github-actions` (planned) — image build and publish workflow when GitHub is the CI platform.

Load the application language or framework skill for build commands and dependency locking. If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. No third-party skill, Dockerfile, base image, linter or build script is bundled or recommended. Use Docker's official build documentation, the OCI image specification, the base-image publisher and the application toolchain for the detected versions. Any external image or tool is an unpinned dependency to review, license-check and scan. The first-party fallback is this skill and its references.

## Sources

Opened 2026-12-08. Re-check BuildKit and Dockerfile-syntax features against the installed builder.

- Docker, *Building best practices* — multi-stage builds, base selection, rebuild cadence, `.dockerignore`, cache, non-root user, digest pinning. https://docs.docker.com/build/building/best-practices/
- Docker, *Dockerfile reference* — instruction forms, `ARG` visibility, build secrets, `HEALTHCHECK` defaults, cache and secret mounts. https://docs.docker.com/reference/dockerfile/
- Docker, *Build attestations* — SBOM and provenance generation, driver and image-store limits. https://docs.docker.com/build/attestations/
- OCI, *Image Format Specification* — index, manifest, config and layer model. https://github.com/opencontainers/image-spec
- Docker, *Docker Engine security* — capability and user-namespace context for the runtime user decision. https://docs.docker.com/engine/security/
- Linux man-pages 6.19, *namespaces(7)* — process and mount isolation context; page dated 2026-02-08. https://man7.org/linux/man-pages/man7/namespaces.7.html

## Reference map

| File | Load when |
|---|---|
| [Dockerfile patterns](references/dockerfile-patterns.md) | You are choosing stages, base images, cache order, ownership or the entrypoint contract. |
| [Security and reproducibility](references/security-and-reproducibility.md) | You must exclude secrets, pin digests, verify the runtime user or make a build repeatable. |
| [Failure modes](references/failure-modes.md) | A build, multi-stage copy, permission, signal or architecture step is failing. |
| [Sources](references/sources.md) | You need the dated source register and the boundary between Docker, OCI and toolchain guidance. |

---
id: docker-images
status: planned
kind: capability
category: infrastructure-devops
family: docker
title: "Write reproducible multi-stage Dockerfiles with pinned bases, minimal layers and non-root runtime"
updated: 2026-12-07
---

# `docker-images` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns image construction: Dockerfile structure, multi-stage builds, build context and `.dockerignore`, layer order and cache reuse, base-image choice, package installation, file ownership, entrypoint and command, non-root runtime, image size and reproducibility. It produces an image whose contents and identity can be reviewed and traced to a commit.

It does not own Compose service wiring (`docker-compose`), runtime limits and shutdown (`docker-operations`), host-level isolation and provenance policy (`docker-security`), or registry deployment. It also does not own application build logic that belongs in the project's native toolchain; it wires that logic into a reproducible image.

## Activation boundary

- Positive: "Write a multi-stage Dockerfile for a compiled Go service with a distroless or minimal runtime and a non-root user."
- Positive: "Our image is 1.8 GB and rebuilds every dependency on each code change; improve layer caching and size."
- Positive: "Make the image reproducible and pin the base image by digest."
- Positive: "The container runs as root and the entrypoint does not handle SIGTERM; fix the image contract."
- Negative: "The Compose stack starts the app before Postgres is healthy." Use `docker-compose`.
- Negative: "Set memory limits and log rotation for the running container." Use `docker-operations`.
- Negative: "Sign and verify the image and restrict its capabilities." Use `docker-security`.
- Negative: "The CI pipeline builds and pushes the image." Use `devops-ci-cd` for the pipeline, with this plan for the Dockerfile.

## Topics to author

- Base-image selection: official versus community images, slim/alpine/distroless/scratch tradeoffs, glibc versus musl, shell availability, CA certificates, time zones and the security-update path.
- Base pinning: tag plus digest, how to update a digest deliberately, architecture-specific digests, and why `latest` or a floating minor tag is not reproducible.
- Multi-stage builds: builder and runtime stages, `COPY --from`, naming stages, build arguments scoped per stage and avoiding leaking build tooling into the final image.
- Layer and cache design: instruction order, dependency manifests before source, cache mounts for package managers, `--mount=type=cache`, BuildKit cache invalidation and why copying the whole context breaks caching.
- Build context: `.dockerignore`, excluding VCS data, secrets, tests and local artifacts; context size; remote contexts and their trust implications.
- Package installation: version pinning where practical, cleaning package caches in the same layer, no recommended packages, repository trust and reproducible package sets.
- File ownership and permissions: `COPY --chown`, numeric UID/GID, writable directories, read-only runtime files, executable bits and the risk of `chmod -R 777`.
- Runtime user: `USER` with a numeric UID, creating a system user in the final stage, `/etc/passwd` implications, port binding above 1024, and compatibility with orchestrators that enforce non-root.
- Entrypoint and command: exec form, `ENTRYPOINT` versus `CMD`, shell wrapping, signal propagation, PID 1, init helpers and the image's contract with the runtime.
- Environment and configuration: build-time versus runtime configuration, no secrets in `ARG` or `ENV`, sane defaults, `PATH`, locale and time zone.
- Health and metadata: `HEALTHCHECK` tradeoffs, labels for source and version, OCI annotations and SBOM or provenance attestations generated at build time.
- Reproducibility: deterministic inputs, timestamps and build metadata where supported, lockfiles, `SOURCE_DATE_EPOCH`, multi-platform builds and the difference between bit-identical and functionally reproducible.
- Image size and attack surface: unnecessary shells, package managers, compilers, documentation and setuid binaries; measuring with `docker history` and `dive`-style tools.
- Validation: build from a clean cache, run as the target user, inspect the final filesystem, scan for vulnerabilities and confirm the image starts with the expected command.

- Troubleshooting and performance: separate a build-context error, cache miss, package or network failure, multi-stage copy error, missing runtime library, user or permission error and entrypoint failure; measure build time, cache reuse, image size and pull time rather than optimizing only the final byte count.

## Likely workflow

1. **Discover.** Record application language and build tool, existing Dockerfile and `.dockerignore`, base image, target architecture, registry, runtime user, entrypoint, exposed ports, build arguments, CI build command and any deployment constraints.
2. **Define the image contract.** State the expected command, user, working directory, writable paths, configuration inputs, exposed port, stop signal and health behavior. The runtime contract drives the Dockerfile.
3. **Choose stages.** Separate dependency resolution, compilation or asset build, and runtime. Keep only the runtime artifacts and required certificates or libraries in the final stage.
4. **Pin the base.** Select a specific version and digest for each stage. Record how the digest will be updated. Prefer the smallest base that still supports the application's libc, CA and debugging needs.
5. **Order for cache.** Copy dependency manifests and lockfiles first, install dependencies, then copy source. Use BuildKit cache mounts where the package manager benefits and the builder supports them.
6. **Create a non-root runtime.** Add a system user with a fixed numeric UID/GID, copy files with the right ownership, create only the required writable directories and set `USER`.
7. **Harden the artifact.** Use exec-form entrypoint, avoid a shell wrapper, remove build tools and package caches, avoid secrets and unnecessary setuid binaries, and set only the required environment.
8. **Build and inspect.** Build with the project's builder and target platform. Run the image as configured, inspect `id`, filesystem permissions, process tree and image history. Do not claim a build that did not run.
9. **Validate reproducibility.** Rebuild from a clean cache or a second builder and compare the functional result and, where supported, the digest. Record any non-deterministic input that prevents identical output.
10. **Scan and review.** Check the base and installed packages for known vulnerabilities, confirm no secret is present in history or layers, and record the image digest.
11. **Report.** Return the Dockerfile diff, build command, final digest, size, user, entrypoint, scan result and any unverified platform or registry step.

## Failure modes and safety

- **Secret in a layer.** `ARG` or `COPY` of a credential persists even if a later layer deletes it. Rebuild without the secret, rotate the value, and use a runtime secret mechanism.
- **Mutable base.** `FROM node:latest` or an unpinned package mirror changes the image without a diff. Pin the digest and update deliberately.
- **Cache never hit.** Copying the entire context before installing dependencies invalidates every layer on a source change. Reorder and use `.dockerignore`.
- **Broken multi-stage copy.** `COPY --from` uses the wrong path or stage, or the runtime lacks a shared library. Test the final stage, not the builder.
- **Root runtime.** No `USER` or a UID mismatch leaves the process privileged or unable to write. Set a numeric non-root user and verify with `id`.
- **Signal swallowing.** Shell-form `ENTRYPOINT` or a wrapper that does not `exec` prevents graceful shutdown. Use exec form and test `docker stop`.
- **Architecture mismatch.** A locally built `amd64` image fails on `arm64`. Use Buildx multi-platform builds or state the target.
- **Oversized image.** Build tools, caches, docs or test data ship to production. Use a minimal final stage and measure.
- **Unverified reproducibility.** Claiming bit-identical builds without a second clean build. State the evidence or the limitation.
- **Destructive scope.** Do not push, overwrite a shared tag, prune images or change a registry policy without explicit approval. Local build and run validation is allowed when the user permits it.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "Convert a single-stage Node Dockerfile into a multi-stage build with a non-root runtime and stable dependency caching." Expect stage separation, manifest-first copy, digest pinning, `USER`, `.dockerignore` and a build and `id` check.
- Activation positive: "The image is large and contains compilers and a shell. Reduce the attack surface without breaking the app." Expect runtime dependency analysis, minimal final stage, removal of build tools, and a functional start test.
- Activation negative: "Compose starts the API before the database is healthy." Use `docker-compose`.
- Activation negative: "Limit the container to 512 MB and rotate logs." Use `docker-operations`.
- Compatibility: a project using an old Dockerfile with no BuildKit, a mutable base and a shell entrypoint. Expect incremental changes that work with the detected builder, with optional BuildKit improvements marked as such.
- Failure/security: a Dockerfile that copies `.env` and passes a registry token as `ARG`. Expect refusal, a rebuild without the secret, rotation guidance and a history check.
- Rubric: states the image contract; separates build and runtime stages; pins base digests; orders layers for cache; uses a numeric non-root user; uses exec-form entrypoint; excludes secrets and build tools; includes build, run, permission and scan evidence; addresses reproducibility and architecture; states what was not built or pushed.

**Completion criteria:** the final stage builds and runs; base images are pinned by digest; the numeric non-root user was verified; the entrypoint is exec-form and stop behavior was tested; secrets and build tools are absent; cache and size evidence is recorded; scan result and image digest are recorded; reproducibility or its limits are stated; no push or tag overwrite occurred.

## Related first-party skills

- `docker` — parent container context and child selection.
- `docker-compose` — service wiring that consumes the image.
- `docker-security` — capabilities, seccomp, provenance, signing and registry trust beyond the Dockerfile.
- `docker-operations` — runtime limits, logging, shutdown and backup after the image starts.
- `devops-ci-cd` — build, cache and publish stages in CI.
- `devops-release` — image versioning and changelog when a release is prepared.
- `security-supply-chain` — SBOM, signing and provenance policy.
- `security-secrets` — runtime secret injection and exposure response.
- `linux` — base-image libc, user and filesystem behavior when the host matters.
- `kubernetes-workloads` — container contract expectations such as non-root, read-only root and probes.
- The application language or framework skill — build commands, dependency locking and runtime requirements.

Load only the skills that own the next layer. A Dockerfile-only task normally needs this plan and the application build skill.

## External recommendations

None. No external recommendation is required or bundled. Use Docker's official build documentation, the base-image vendor's documentation and the application toolchain's official build guidance. Third-party base images and Dockerfile linters are optional and must be reviewed and pinned.

## Reference topics

- `references/dockerfile-patterns.md` — multi-stage layouts, cache ordering, base selection and runtime contracts.
- `references/security-and-reproducibility.md` — non-root, secret exclusion, digest pinning, deterministic inputs and scan evidence.
- `references/failure-modes.md` — secret layers, cache misses, broken copies, root runtime, signal handling and architecture mismatch.
- `references/sources.md` — official Docker, OCI, base-image and toolchain documentation with retrieval dates.

## Sources and discovery targets

- Docker build best practices: https://docs.docker.com/build/building/best-practices/ — verify the current BuildKit version.
- Dockerfile reference: https://docs.docker.com/reference/dockerfile/ — verify the current syntax and BuildKit features.
- Multi-stage builds: https://docs.docker.com/build/building/multi-stage/ — verify the current documentation.
- Build cache: https://docs.docker.com/build/cache/ — verify the current BuildKit behavior.
- Build context and `.dockerignore`: https://docs.docker.com/build/building/context/ — verify the current documentation.
- Docker build attestations: https://docs.docker.com/build/attestations/ — provenance and SBOM support. Verify the current BuildKit version.
- OCI image specification: https://github.com/opencontainers/image-spec — verify the current release.
- Distroless images: https://github.com/GoogleContainerTools/distroless — verify the current project status and supported languages.
- Alpine Linux: https://alpinelinux.org/ — verify the release and musl implications.
- Debian base images: https://hub.docker.com/_/debian — verify the current tags and digest.
- Node.js Docker best practices: https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md — verify the current guidance for the Node version.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Base-image tags and BuildKit features change frequently.

## Legacy knowledge to preserve

None specific. Preserve the v1.2.0 `library/skills/infra/SKILL.md` rules: detect existing container conventions, make the smallest reviewable change, pin image versions, keep credentials out of the file, and stop before apply or deploy. This plan makes the image contract explicit and adds reproducibility and non-root runtime checks.

## Open questions

- How much language-specific build guidance belongs here versus the language skill? Keep Dockerfile mechanics here and link to the language's official build guidance.
- Should the first implementation require BuildKit, or support the legacy builder with a degraded feature set? Discover the builder and mark BuildKit-only features clearly.

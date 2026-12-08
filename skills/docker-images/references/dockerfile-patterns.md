# Dockerfile patterns

## When to load this reference

Load when you are designing stage layout, choosing a base image, ordering instructions for cache reuse, setting file ownership, or defining the entrypoint and command contract. It assumes the image contract is already written.

## Start from the contract

| Contract item | Dockerfile expression | Verify with |
|---|---|---|
| Main process | Exec-form `ENTRYPOINT` plus default `CMD` | `docker image inspect` and a real run |
| Runtime user | `USER <numeric-uid>:<numeric-gid>` | `id` inside the running container |
| Working directory | Absolute `WORKDIR` | Process working directory and relative paths |
| Writable paths | Named volume, bind mount or explicit directory ownership | Write test as the runtime user |
| Configuration | Runtime environment or mounted file, not a baked secret | Inspect environment and mounts |
| Port | `EXPOSE` as documentation | Actual bind address and published port |
| Stop behaviour | Exec-form process, optional `STOPSIGNAL` | Send the signal and measure exit |
| Health | `HEALTHCHECK` only if the runtime or Compose will use it | Health status and event stream |
| Metadata | `LABEL` for source, version and contact; OCI annotations where supported | `docker image inspect` and registry display |

`EXPOSE` does not publish a port. Publishing belongs to `docker run -p` or Compose `ports`. Labels and annotations are metadata, not a security control; never put a credential in either.

## Stage layout

| Stage | Responsibility | Final-stage content |
|---|---|---|
| Dependencies | Resolve lockfiles and download packages | Nothing, unless a package manager is needed at runtime |
| Build | Compile, bundle, generate assets | Only copied artifacts |
| Test (optional) | Run unit or integration checks | Nothing |
| Runtime | Minimal base, certificates, artifacts, user | Application and required runtime libraries |

Rules:

- Name stages when more than one is referenced.
- Copy from a stage with `COPY --from=<stage> <src> <dst>`; use absolute or unambiguous paths.
- Do not copy an entire build tree when only one artifact is needed.
- Keep build arguments scoped to the stage that uses them.
- A stage referenced only by `COPY --from` does not contribute its labels or metadata to the final image.

## Cache order

BuildKit invalidates a layer when its inputs change. Order from least to most volatile:

1. Base image digest.
2. System packages and OS-level dependencies.
3. Dependency manifests and lockfiles.
4. Dependency installation.
5. Application source.
6. Build output and asset generation.
7. Runtime metadata, user and entrypoint.

Practical rules:

- Copy `package.json`/lockfile, `go.mod`/`go.sum`, `requirements.txt`/lock, `Cargo.toml`/`Cargo.lock` or equivalents before the source tree.
- Keep `RUN` commands that install dependencies in one layer with the cleanup of that package manager's cache.
- Use `RUN --mount=type=cache` for package caches where the builder supports it; do not treat the cache as a build input.
- Use `.dockerignore` to keep the context small and prevent an unrelated file from invalidating a `COPY`.
- Cache mounts are local to the builder and are not exported with normal build cache; a fresh CI builder starts empty.

## Base-image selection

| Base | Strengths | Costs |
|---|---|---|
| Distribution slim | Familiar package manager, glibc, certificates, shell | Larger than distroless; more packages to patch |
| Alpine | Small, simple package manager, musl | glibc-only binaries fail; DNS and locale differences |
| Distroless | No shell or package manager, small attack surface | Harder to debug; certificates and time zone data must be handled |
| Scratch | Smallest possible | You supply everything, including CA certificates and user files |
| Vendor runtime | Supported runtime and libraries | Image size and vendor update cadence |

Decision rules:

- Match libc to the application binary. A statically linked binary can use scratch or distroless; a glibc-linked binary should not move to musl without a rebuild and test.
- Keep CA certificates if the application makes TLS calls.
- Keep time zone data if the application formats local time.
- A shell is a debugging convenience and an attack surface; decide explicitly.
- Pin the digest and record how the digest is updated.

## Package installation

- Combine repository refresh and install in one `RUN` so the cache cannot serve a stale package index.
- Use the distribution's no-recommends or minimal-install option where documented.
- Remove package lists and caches in the same layer.
- Pin versions where the ecosystem and repository support it; otherwise record the resolved versions or use a lockfile.
- Verify repository keys and use HTTPS where the distribution documents it.
- Do not add a package merely to make an interactive debugging session convenient.

## Ownership and permissions

| Goal | Mechanism | Check |
|---|---|---|
| Non-root process owns application files | `COPY --chown=<uid>:<gid>` | `ls -ln` and `id` |
| Writable data directory | Create it and set ownership before `USER` | Write as the runtime user |
| Read-only application files | Default root ownership, non-root read access | Application starts without writing |
| Executable bit | Preserve mode or set it explicitly | Run the binary as the runtime user |
| No setuid surprises | Remove or avoid unnecessary setuid binaries | Filesystem audit |

Avoid `chmod -R 777`. It hides ownership mistakes, widens write access and is difficult to review.

## Entrypoint and command

- `ENTRYPOINT` sets the executable; `CMD` supplies default arguments that a user can override.
- Prefer exec form for both. Shell form introduces a shell as PID 1 and changes signal handling.
- A wrapper script must end with `exec "$@"` so the application becomes PID 1.
- Do not use `sudo` inside the image; it has unpredictable TTY and signal behaviour and usually indicates a design problem.
- If the application needs an init process for child reaping, use the runtime's documented init option rather than embedding a supervisor without review.
- Set `STOPSIGNAL` only when the application expects a signal other than the runtime default, and verify the runtime honours it.

## Health checks

`HEALTHCHECK` is useful only when a consumer reads the health status. Documented defaults are interval 30s, timeout 30s, start period 0s and retries 3; the start interval option requires a newer engine than older releases. A health check should test the dependency path the service needs, not merely that a process exists. It must not require a shell or tool that the final stage removed.

## Sources

- Docker, *Building best practices* — multi-stage, base choice, cache, `.dockerignore`, instructions and user. https://docs.docker.com/build/building/best-practices/ — opened 2026-12-08.
- Docker, *Dockerfile reference* — `FROM`, `COPY`, `RUN --mount`, `USER`, `ENTRYPOINT`, `CMD`, `HEALTHCHECK`, `STOPSIGNAL`. https://docs.docker.com/reference/dockerfile/ — opened 2026-12-08.
- OCI, *Image Format Specification* — image config and layer model. https://github.com/opencontainers/image-spec — opened 2026-12-08.

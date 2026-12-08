# Image build failure modes

## When to load this reference

Load when a Dockerfile build or image runtime fails at the context, cache, package, multi-stage copy, permission, entrypoint or architecture layer. It separates build-time and run-time evidence so you do not "fix" an image for a runtime problem.

## Triage order

1. **Context** — what was sent to the builder, and what `.dockerignore` excluded.
2. **Resolve** — base image availability, pin, platform and registry access.
3. **Install** — repository refresh, package names, versions, network and certificates.
4. **Copy** — stage names, source paths, ownership and file presence.
5. **Final stage** — runtime libraries, certificates, user, workdir and command.
6. **Run** — `id`, permissions, ports, environment and signal handling.

## Diagnostic table

| Failure | Evidence | Cause | Recovery |
|---|---|---|---|
| Context too large or leaks | Slow transfer; secrets or VCS data visible in build | Missing or weak `.dockerignore` | Exclude VCS, secrets, dependencies and build output; rebuild |
| Base not found | Pull error or denied | Wrong reference, registry auth or platform | Correct the reference, authenticate, check the manifest |
| Package install fails | Repository or package error in one layer | Stale index, wrong name, network, certificate or architecture | Refresh and install in one layer, verify names and mirrors |
| Cache never hits | Dependencies reinstall after a source edit | Source copied before manifests | Copy manifests first, source later, add `.dockerignore` |
| Cache serves stale packages | Old package version after adding a package | Repository refresh cached | Combine update and install; pin or bust the cache deliberately |
| `COPY --from` fails | Path not found or stage unknown | Wrong stage name or path | Inspect the builder stage, use the exact artifact path |
| Runtime library missing | `not found` or loader error at start | Build and runtime base differ, or library not copied | Copy runtime libraries or use a compatible runtime base |
| CA certificate missing | TLS verification fails at runtime | Minimal final stage lacks CA bundle | Copy the CA bundle and set the expected path |
| Time zone or locale wrong | Dates or formatting differ | Minimal base lacks tzdata or locale | Install or copy only what the application needs |
| Root runtime | `id` shows uid 0 | No `USER` or entrypoint resets it | Add numeric user, fix ownership, set `USER` |
| Cannot write | Permission denied at runtime | Directory owned by root or wrong UID | Create and own writable paths, use `COPY --chown` |
| `exec format error` | Container exits immediately | Image built for another architecture | Build for the target platform |
| Stop hangs | Grace period expires, then SIGKILL | Shell-form entrypoint or wrapper without `exec` | Exec-form entrypoint, `exec` in wrappers, retest |
| Health check fails | `unhealthy` though the process runs | Check uses a missing shell or tool, or wrong port | Use an available probe and the real dependency path |
| Secret found | History, environment or scan finding | Credential in `ARG`, `ENV` or copied file | Revoke and rotate, rebuild clean, verify history |
| Unverified build | No digest or run evidence | Dockerfile reviewed but not built | State the gap and the builder needed |

## Cache-specific traps

- A `COPY . .` before dependency installation invalidates the dependency layer on every source change.
- `apt-get update` in one layer and `apt-get install` in another can reuse a stale index; combine them.
- Cache mounts are builder-local and may start empty in CI; the build must work with any cache content.
- Changing a build argument used by an early instruction invalidates everything after it.
- Multi-stage builds share cache but not filesystem state; a file not copied does not exist in the final stage.
- `--no-cache` rebuilds instructions but does not necessarily refresh the base image; a fresh pull is a separate action.

## Multi-stage traps

| Trap | Symptom | Fix |
|---|---|---|
| Copying from the wrong stage | Missing or wrong binary | Name stages and copy the exact path |
| Copying a dynamically linked binary without libraries | Loader error | Copy libraries or use a compatible runtime base |
| Copying a directory with the wrong ownership | Permission denied | Use `--chown` and verify as the runtime user |
| Assuming build-time tools exist at runtime | Health check or entrypoint fails | Do not depend on a shell or package manager in the final stage |
| Labels or metadata from a discarded stage | Expected label missing | Put labels in the final stage or inherit through `FROM` |

## Architecture traps

- A local build defaults to the host platform; the target host may differ.
- Multi-platform builds need base images that publish the target platform.
- A manifest index can exist even when one platform variant is missing or broken.
- Emulation can make a foreign-platform build succeed slowly but does not prove native performance.
- Record the platform with the digest; "the image" is ambiguous across architectures.

## Signal and permission traps

- Shell-form `ENTRYPOINT` or `CMD` makes a shell PID 1; the application may not receive SIGTERM.
- A wrapper that starts the application without `exec` leaves the wrapper as PID 1.
- A non-root user cannot bind a port below the host's unprivileged threshold without a capability or a higher port.
- A read-only root filesystem breaks applications that write to their working directory, `/tmp` or a cache path.
- `chmod -R 777` masks ownership errors and widens the attack surface.
- A named volume initialized from the image inherits image ownership only on first creation; later ownership changes require an explicit step.

## Reporting an unbuilt or unverified image

State:

1. The Dockerfile and stage reviewed.
2. The builder, platform and command that would be used.
3. What could not be built or run and why.
4. Which claims are static review only.
5. The evidence needed to close the task.

Do not describe a reviewed Dockerfile as a working image, and do not report a scan or digest that was not produced.

## Sources

- Docker, *Building best practices* — cache, context, instructions and rebuilds. https://docs.docker.com/build/building/best-practices/ — opened 2026-12-08.
- Docker, *Dockerfile reference* — `FROM`, `COPY`, `RUN --mount`, `USER`, `ENTRYPOINT`, `HEALTHCHECK`, cache invalidation. https://docs.docker.com/reference/dockerfile/ — opened 2026-12-08.
- Docker, *Build attestations* — driver and image-store requirements. https://docs.docker.com/build/attestations/ — opened 2026-12-08.
- OCI, *Image Format Specification* — platform-specific manifests and layers. https://github.com/opencontainers/image-spec — opened 2026-12-08.

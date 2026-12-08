# Docker failure modes

## When to load this reference

Load when a container is failing and you must decide whether the cause is the image, the registry, the Compose graph, the daemon or host, a resource limit, a signal or a security policy. Use it to name the layer before changing a flag or recreating the container.

## Triage order

Work from the outermost fact you can verify to the innermost guess.

1. **Can the client reach the intended daemon?** Context, socket, TLS, permissions and API version.
2. **Does the image exist where the container runs?** Registry, digest, platform and pull policy.
3. **Did the container start?** Exit code, events, logs, entrypoint and command.
4. **Did it become ready?** Health status, dependency reachability and application logs.
5. **Did it stay up?** Restart policy, OOM, disk, limits, permissions and crash loop.
6. **Is it reachable?** Network mode, published port, bind address, DNS, firewall.
7. **Is it safe?** Privilege, socket, mounts, capabilities, secrets and provenance.

Record the evidence at each step. Do not skip to a fix because a symptom resembles a previous incident.

## Diagnostic table

| Failure | Tell-tale evidence | Layer | Recovery |
|---|---|---|---|
| Wrong daemon | Client and server versions or context differ from the expected host | Client/context | Select the correct context or host; repeat the check |
| Image not found or denied | Pull error, 401/403, wrong registry or repository | Registry/auth | Correct the reference, authenticate with a scoped identity, verify access |
| Platform mismatch | `exec format error` or an image for another architecture | Image/registry | Build or pull for the target platform; confirm the manifest |
| Build context too large | Slow context transfer; secrets or VCS data in context | Image build | Add `.dockerignore`, narrow the context, rebuild |
| Cache never hits | Dependency install reruns after every source change | Image build | Copy manifests first, source later, use cache mounts where supported |
| Broken multi-stage copy | Runtime misses a binary, library or certificate | Image build | Inspect the final stage, copy runtime dependencies explicitly, test the final image |
| Root runtime | `id` shows uid 0 or a UID mismatch blocks writes | Image/security | Set a numeric non-root user, fix ownership, create only required writable paths |
| Signal swallowed | Stop waits the full grace period, then kills; data loss | Runtime/image | Exec-form entrypoint; `exec` in wrappers; retest stop |
| Data lost on replacement | State only in the writable layer | Runtime/storage | Stop writes, restore from volume or backup, move state to a volume, test restore |
| Host networking conflict | Port already in use; service reachable on host interfaces | Networking | Return to bridge, publish only required ports, bind management ports to loopback |
| Published on all interfaces | Port reachable from remote clients unexpectedly | Networking/security | Bind to loopback or a private address; restrict with firewall |
| DNS failure | Service name does not resolve | Networking | Use a user-defined network and service name; check embedded DNS and aliases |
| Resource exhaustion | OOM kill, CPU throttling, pids limit, disk full | Runtime/host | Identify the consumer, set measured limits, free disk, rotate logs |
| Permission denied on volume | Container UID cannot write the host path | Storage/security | Align UID/GID, set ownership, use a named volume or an init step |
| Secret in image | Token in history, environment or scan result | Image/security | Revoke and rotate first, rebuild without the secret, clean the artifact |
| Socket exposure | Container can control the daemon | Security | Remove the mount, stop the workload, assess host exposure, use a restricted interface |
| Unverified remote path | Local build or run is treated as a host or registry success | Process | Keep the claim open and name the missing environment |

## Rootful daemon exposure

Access to `/var/run/docker.sock` on a rootful daemon is effectively root on the host: the client can create a privileged container, mount the host filesystem and change host state. Do not mount the socket into an untrusted container or expose the daemon API over plain TCP. The documented API path requires TLS and certificates when exposed, and should be limited to a trusted network or VPN.

If exposure is suspected: stop the workload, remove the mount or network path, review host access and container creation history, and treat host integrity as suspect until reviewed. Do not "test" the exposure by creating a privileged container.

## Tag drift and rollback

A mutable tag can point to different content over time. When the running digest differs from the reviewed digest:

1. Stop the rollout or replacement.
2. Record the running digest, tag and creation time.
3. Restore the known-good digest if the current artifact is not approved.
4. Pin the intended digest and define who updates it.
5. Do not overwrite a shared tag without explicit approval and a rollback digest.

## Data-loss boundary

Before any `rm`, `down -v`, volume prune or volume driver change:

- List the volumes and the services that mount them.
- Confirm which volumes hold state and which are disposable.
- Confirm a backup exists and has been restored at least once.
- Prefer stopping writers and taking a consistent backup over copying live files.
- State the data that will be lost if the action proceeds.

## Reporting a blocked diagnosis

State:

1. The environment and exact target.
2. The commands or inspections attempted and their result.
3. The layer still unknown and the evidence needed.
4. The risk of acting without that evidence.
5. The access or decision that would unblock the next step.

Never present an unrun command as passed. A precise blocked report is more useful than a speculative fix.

## Sources

- Docker, *Docker Engine security* — daemon attack surface, socket and API exposure, capabilities. https://docs.docker.com/engine/security/ — opened 2026-12-08.
- Docker, *Networking overview* — bridge, host, published ports, DNS. https://docs.docker.com/engine/network/ — opened 2026-12-08.
- Docker, *Resource constraints* — memory, swap, CPU, OOM behaviour. https://docs.docker.com/engine/containers/resource_constraints/ — opened 2026-12-08.
- Docker, *Volumes* — writable layer, volume lifecycle, backup and restore. https://docs.docker.com/engine/storage/volumes/ — opened 2026-12-08.
- Docker, *Dockerfile reference* — `ARG` visibility, secret mounts, `HEALTHCHECK` defaults and exit codes. https://docs.docker.com/reference/dockerfile/ — opened 2026-12-08.
- Docker, *Compose startup order* — start versus healthy conditions. https://docs.docker.com/compose/how-tos/startup-order/ — opened 2026-12-08.

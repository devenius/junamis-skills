# Daemon socket, identity modes and runtime secrets

## When to load this reference

Load when a container needs Docker API access, when the daemon is remote, when you are choosing rootless mode or user-namespace remapping, or when a secret must reach a container and later be rotated. The daemon socket and a runtime secret are the two places where a "container-only" change quietly becomes a host-level trust decision.

## What the daemon socket really is

The Docker API can create containers, bind host paths, add devices, read images and delete volumes. A caller who can reach it can usually become host root, even if the caller is an unprivileged user on the host.

| Access path | Trust level | Rules |
|---|---|---|
| `/var/run/docker.sock` (rootful default) | Root-equivalent | Restrict membership of the `docker` group; never mount it into an application container |
| Rootless socket, commonly `unix:///run/user/<uid>/docker.sock` | The owning user's privileges, plus the user namespace | Still sensitive; do not share across trust boundaries |
| SSH context (`ssh://user@host`) | The remote SSH identity's rights | Prefer over exposed TCP; the SSH user must be authorised for the socket |
| TCP with `--tlsverify` and client certificates | Root-equivalent for any holder of a valid client key | Keep keys at `0400`, rotate them, restrict the network path |
| TCP without TLS | Permitted only if explicitly configured; unauthenticated and effectively host root | Remove it, or replace it with mutual TLS/SSH and a restricted network path |
| Read-only API proxy in front of the socket | Whatever the proxy allows | Allowlist specific endpoints and methods; log and alert on use |

Rules:

1. Do not bind-mount the socket into a workload. "It only reads container lists" is not a property the socket enforces.
2. If an agent genuinely needs a narrow read, put a proxy on the host, expose only the required GET endpoints, and run the agent without host namespaces or devices.
3. A container that can start another container can mount the host filesystem. Treat socket access as equivalent to granting `CAP_SYS_ADMIN` plus host file access.
4. Remote API access uses TLS with client authentication, or SSH. Port 2376 is the conventional TLS port; confirm the actual listener.
5. Certificate private keys and `config.json` credentials are root-equivalent material. Use a credential store or helper; do not bake credentials into images, Compose files or CI variables that are printed.

## Rootless mode versus user-namespace remapping

| Property | Rootless mode | `userns-remap` |
|---|---|---|
| Who runs as root | Neither the daemon nor the containers | The daemon still runs as root; container UIDs are remapped |
| Host requirement | `newuidmap`/`newgidmap` and at least 65,536 subordinate UIDs/GIDs for the user | Subordinate ranges in `/etc/subuid` and `/etc/subgid`, non-overlapping |
| Existing state | New daemon instance and socket | Enabling masks existing images and layers; best on a new installation |
| Common breakage | Port publishing and low-port handling, cgroup delegation, some volume and network features | Host PID/NET sharing, `--privileged` without `--userns=host`, volume ownership, external volume drivers |
| Best fit | Developer machines, build hosts, low-risk services, defence in depth | Existing rootful fleets that cannot move to rootless |

Both modes reduce the impact of a container-root escape; neither removes the need for a non-root process, dropped capabilities, seccomp, LSM and narrow mounts.

Rootless installation is a host change: the user runs the set-up tool, enables lingering if the service must survive logout, and verifies the client context. Do not install or switch the daemon as part of a read-only review.

## Secret delivery

| Mechanism | Visibility | Rotation | Use when |
|---|---|---|---|
| `ENV` / `--env` | Inspect output, child processes, `/proc/<pid>/environ`, crash dumps, some log drivers | Recreate the container | Non-secret configuration only |
| Build `ARG` or `COPY` | Image history and layers; recoverable | Rebuild and republish | Never for a secret |
| BuildKit secret mount | The build step only; not written to the image layer | Rebuild with a new value | Private registry token, package credential, signing key during build |
| Read-only file mount | The mounted path and the process that can read it | Replace the file and restart or signal the app | Single-container deployments, Compose file secrets |
| Orchestrator secret | A file in the container, commonly under `/run/secrets` | Update the secret object and redeploy | Swarm or an orchestrator with a secret object |
| External secret manager | Runtime fetch by workload identity | New version, overlap, then revoke | Multi-service systems with an audited store |

Additional rules:

- A secret in an environment variable is a delivery mechanism, not a storage boundary. Prefer a file with mode `0400` owned by the runtime UID, or a runtime fetch.
- Docker secrets are an orchestrator feature. Outside Swarm, use a file mount or a manager; do not assume a `docker run` secret object exists.
- Do not put secrets in image labels, health-check commands, process arguments or log messages. Arguments are visible in the process table and may reach audit logs.
- Mount secret files read-only and as narrowly as possible. Do not mount a whole directory of unrelated credentials.
- A secret that was ever in a layer or a build argument is disclosed even if a later layer deletes the file. Rebuild from a clean base; do not rely on deletion.

## Rotation sequence

1. Create the new value in the store and record its version and owner.
2. Deploy consumers that accept both old and new, where the application supports overlap.
3. Switch the primary value and verify successful use with the new credential.
4. Revoke the old value and confirm the old credential is denied.
5. Update the inventory, rotation date and dependent systems.
6. If the value was exposed, revoke first; cleanup of logs, images or history comes after containment.

For a signing key, publish a key set with a key identifier, sign with the new key, accept both during the overlap, then retire the old key. For a database password, use the engine's supported dual-role or dual-password mechanism; do not rotate by editing a live file with no rollback.

## Verification

- Inspect the container configuration in a controlled session. Confirm secret **key names** are present only where expected and redact values before sharing output.
- Confirm the secret is not present in `docker history --no-trunc`, image labels, the build log, the Compose file or the repository.
- Confirm the runtime UID can read the secret file and no broader group or world permission exists.
- Exercise the application path that uses the secret; a mounted file that is never read is not verification.
- After rotation, confirm the new value works and the old value is rejected. Record both results.
- Confirm the socket is absent from the container, or that the proxy denies an endpoint outside the allowlist.
- Record which checks required the user's environment and which were not run.

## Sources

- Docker, *Docker Engine security* — daemon attack surface, root-equivalent control and user namespaces. <https://docs.docker.com/engine/security/> — accessed 2026-12-08.
- Docker, *Protect the Docker daemon socket* — SSH contexts, mutual TLS, port 2376 and key handling. <https://docs.docker.com/engine/security/protect-access/> — accessed 2026-12-08.
- Docker, *Rootless mode* — prerequisites, subordinate UID/GID ranges, set-up and context. <https://docs.docker.com/engine/security/rootless/> — accessed 2026-12-08.
- Docker, *Isolate containers with a user namespace* — `userns-remap`, masking of existing layers and incompatibilities. <https://docs.docker.com/engine/security/userns-remap/> — accessed 2026-12-08.
- Docker, *docker login* — credential stores, helpers and `--password-stdin`. <https://docs.docker.com/reference/cli/docker/login/> — accessed 2026-12-08.
- Docker, *Dockerfile reference* — `RUN --mount=type=secret` and its non-persistence in the image. <https://docs.docker.com/reference/dockerfile/> — accessed 2026-12-08.
- Docker, *docker container run* — `--env`, `--env-file`, `--mount`, `--read-only` and security options. <https://docs.docker.com/reference/cli/docker/container/run/> — accessed 2026-12-08.

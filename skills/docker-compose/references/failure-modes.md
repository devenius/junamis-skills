# Compose failure modes

## When to load this reference

Load when a Compose stack starts in the wrong order, a health check misleads, a port is reachable beyond the host, data disappears, a limit is ignored, shutdown loses data or overrides drift. It gives the evidence to name the layer before editing the file.

## Triage order

1. **Render** — what does `docker compose config` say the model is?
2. **Resolve** — which image or build, tag or digest, and did it pull?
3. **Create** — did every service create, or did a dependency or volume fail?
4. **Start** — did the process start and stay up?
5. **Ready** — did the health check pass, and does it test the right thing?
6. **Reach** — is the port published on the intended interface, and does DNS resolve?
7. **Persist** — is the data on a volume, and did it survive recreation?
8. **Stop** — did the application receive the signal and exit within grace?

## Diagnostic table

| Failure | Evidence | Likely cause | Recovery |
|---|---|---|---|
| Dependent starts too early | Application connection refused, then recovery | No health condition or no retry | Add a real health check and `service_healthy`; keep retries |
| Health check always passes | `healthy` while requests fail | Probe checks the process, wrong port or always exits zero | Probe the dependency path and the real port |
| Health check always fails | `unhealthy`, process running | Missing tool, wrong path, credentials or start period too short | Use an available probe, fix the target, tune start period |
| Health check needs a shell | Probe fails only in a minimal image | Shell removed from the final stage | Use an exec-form probe with an available binary |
| Host networking | Port conflict or service visible on host interfaces | `network_mode: host` | Return to a bridge network and publish explicit ports |
| Database exposed | Port reachable from another host | `ports` on all interfaces | Remove the publish, use an internal network, or bind loopback |
| Port conflict | Create fails because the host port is taken | Another process or stack uses it | Change the host port or stop the conflicting service |
| DNS failure | Service name does not resolve | Default bridge, wrong network or alias | Attach to a user-defined network and use the service name |
| Data lost after recreation | State missing after `up`, `rm` or `down` | Data in the writable layer or anonymous volume | Move state to a named volume; restore from backup |
| Cannot write to volume | Permission denied as non-root | Root-owned volume or bind path | Align UID/GID, set ownership, test as the runtime user |
| Image changed silently | Different behaviour after a pull | Mutable tag | Pin the digest, record the update, redeploy deliberately |
| Limit ignored | Container exceeds the file value | Unsupported key or Swarm-only semantics | Verify effective value; use a supported key |
| Stop takes the full grace period | SIGKILL after timeout, data loss | Shell entrypoint or no signal handling | Exec-form command, `exec` in wrappers, retest |
| Restart loop | Service repeatedly exits and restarts | Crash, bad config, missing dependency | Inspect logs and exit code; fix the cause, not the restart count |
| Secret in `.env` | Credential in a committed file | Env file used for sensitive values | Revoke and rotate, remove, move to a secret mechanism |
| Override drift | Rendered config differs from the base file | Merge order, implicit override or relative paths | Render all files, review order and merge rules |
| Destructive cleanup | `down -v` removed state | Volume deletion treated as routine | Stop, restore backup, require explicit approval |

## False readiness in detail

`depends_on` without a condition waits only for the dependency container to be running. A database process can be running while it is still initializing, replaying logs or refusing connections. A health check improves the gate, but it can still be wrong:

- It checks the port but not authentication.
- It checks a different database or schema than the application uses.
- It uses a short timeout that fails under load.
- It passes during a partial outage.
- It depends on a tool that is not in the image.

Use the dependency's own documented readiness command where possible, and keep the application's retry and timeout logic. A longer sleep hides the problem and slows every start.

## Exposure in detail

- `ports` publishes on all host interfaces by default. `127.0.0.1:<host>:<container>` limits it to loopback.
- `expose` documents a port but does not publish it.
- An internal network blocks external connectivity but does not block a published port on an attached service.
- A host firewall may not filter container-published traffic the way it filters host processes; verify the actual path.
- Host networking removes network isolation and shares the host port space.
- A database on the default network with a published port is reachable by anyone who can reach the host.

## Data loss in detail

| Action | Containers | Named volumes | Bind mounts |
|---|---|---|---|
| `stop` / `start` | Kept | Kept | Kept |
| `rm` / `up --force-recreate` | Replaced | Kept | Kept |
| `down` | Removed | Kept | Kept |
| `down -v` | Removed | Removed | Kept |
| `volume prune` | — | Unused volumes removed | Kept |

The writable layer is not a data store. Anonymous volumes are easy to orphan. A bind mount survives Compose operations but is still subject to host deletion, permissions and backup policy.

## Override drift in detail

- Files merge in the order given to `-f`; later values replace or extend earlier ones.
- Single values replace, lists concatenate, mappings merge by key, and volume entries merge by container path.
- Relative paths resolve against the base file, not the override file.
- An implicit `compose.override.yaml` can change a local run without appearing in a deployment command.
- `docker compose config` is the only reliable view of the effective model.

## Reporting a blocked stack

State:

1. The project name, files and `-f` order.
2. The rendered config or the reason it could not be rendered.
3. Which services started, which are healthy and which failed.
4. What could not be tested and why.
5. The destructive action that would be required, and who must approve it.

Do not claim a stack is healthy because containers are running, and do not run `down -v` to "clean up" without approval.

## Sources

- Docker, *Compose startup order* — dependency ordering, conditions and health checks. https://docs.docker.com/compose/how-tos/startup-order/ — opened 2026-12-08.
- Docker, *Compose networks* — internal, external and published ports. https://docs.docker.com/reference/compose-file/networks/ — opened 2026-12-08.
- Docker, *Compose volumes* — named volumes and lifecycle. https://docs.docker.com/reference/compose-file/volumes/ — opened 2026-12-08.
- Docker, *Volumes* — writable layer, backup, restore and prune. https://docs.docker.com/engine/storage/volumes/ — opened 2026-12-08.
- Docker, *Merge Compose files* — merge order and relative paths. https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/ — opened 2026-12-08.
- Docker, *Resource constraints* — memory, CPU and OOM. https://docs.docker.com/engine/containers/resource_constraints/ — opened 2026-12-08.

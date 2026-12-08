# Compose model

## When to load this reference

Load when you need the effective Compose model: top-level elements, service fields, project isolation, profiles, override precedence and the difference between a base file and what the CLI actually renders. Load before editing a stack that has more than one file or an environment-specific override.

## Top-level elements

| Element | Purpose | Rule |
|---|---|---|
| `services` | Containers, their image or build, command, dependencies, ports, mounts and policy | One concern per service; keep core services unprofiled |
| `networks` | User-defined connectivity and isolation | Declare explicitly for anything beyond a trivial stack |
| `volumes` | Named persistent storage | Declare stateful volumes explicitly; never rely on anonymous volumes |
| `secrets` | Sensitive file or environment content granted to services | Grant explicitly per service; not a full secret manager |
| `configs` | Non-sensitive configuration content | Keep separate from secrets |
| `profiles` | Optional service groups | Apply to debug, test and observability services |
| `name` | Project name and resource namespace | Set deliberately when multiple stacks share a host |

Compose prefixes resources with the project name by default. Two stacks with the same service names but different project names are isolated; `name`, `external` and explicit resource names can break that isolation.

## Service fields

| Need | Field | Note |
|---|---|---|
| Use a prebuilt artifact | `image` | Pin by digest where reproducibility matters |
| Control when a pull happens | `pull_policy` | Behaviour and supported values vary by Compose version |
| Build locally | `build` | Context and Dockerfile path; build args are not secrets |
| Override the process | `command`, `entrypoint` | Exec form preserves signal handling |
| Set the runtime user | `user` | Numeric UID/GID is stable |
| Provide non-secret config | `environment`, `env_file` | Environment is visible to the process and inspection |
| Provide sensitive data | `secrets` or a runtime secret mechanism | Do not commit an env file with credentials |
| Set the working directory | `working_dir` | Use an absolute path |
| Make the root read-only | `read_only` | Add tmpfs or writable mounts for required paths |
| Reap child processes | `init` | Uses the runtime's init where supported |
| Stop signal and grace | `stop_signal`, `stop_grace_period` | Match the application's real flush time |
| Restart on failure | `restart` | Recovery policy, not a scheduler |
| Health signal | `healthcheck` | Test the dependency path, not only process existence |
| Resource limits | `cpus`, `mem_limit`, `pids_limit`, `ulimits` | Verify effective values in the installed version |

When both `image` and `build` are set, Compose builds and tags with the `image` reference. With only `build`, it uses a project-scoped default image name. In a deployment, prefer an already-built digest so the host does not compile.

## Image versus build

| Situation | Use | Risk |
|---|---|---|
| Local development, source changes frequently | `build` | Build context and cache differ from CI |
| CI-built artifact promoted to a host | `image` pinned by digest | Must ensure the host can pull it |
| Single-host deployment | `image` plus a recorded build | Building on the host adds toolchain and time |
| Mixed | `build` with an explicit image name | Tag drift if the tag is mutable |

Do not let a deployment silently rebuild from a moving source tree. Record which artifact the stack runs.

## Profiles

- A service without `profiles` starts by default.
- A service with one or more profiles starts only when one of its profiles is active, unless it is explicitly targeted.
- Enable profiles with `--profile <name>` or the documented environment variable; multiple profiles can be active.
- A profile does not isolate networks or volumes by itself. Isolation comes from networks and project names.
- Dependencies of a profiled service must be reachable: put them in the same profile, leave them unprofiled, or start them separately.
- Keep core application services unprofiled so a default `up` still produces a working stack.

## Override precedence

Compose reads a base file and an optional override by convention, or an explicit ordered list with `-f`. Later files merge into earlier ones.

| Field type | Merge behaviour | Example |
|---|---|---|
| Single value | Later value replaces earlier | `image`, `command`, `mem_limit` |
| Multi-value list | Concatenates | `ports`, `expose`, `dns`, `tmpfs` |
| Mapping by key | Later value wins per key | `environment`, `labels` |
| Mounts | Merged by container path | `volumes`, `devices` |
| New service | Added | Service defined only in an override |

Rules:

- Paths resolve relative to the base file, not the override file. Confirm this before using an override from another directory.
- `docker compose config` renders the merged result; use it rather than reasoning from filenames.
- Do not rely on implicit `compose.override.yaml` for production. Name files explicitly and review the order.
- Keep environment-specific differences small and intentional; a large override set is drift waiting to happen.
- State the exact `-f` order in the report and in any runbook the user keeps.

## Environment and precedence

| Source | Use | Caution |
|---|---|---|
| `environment` in the file | Non-secret, reviewable values | Visible in inspection |
| `env_file` | Grouped non-secret values | Must not be committed if sensitive |
| Shell environment | Local overrides | Not reproducible; document it |
| `.env` file | Variable substitution and defaults | Common leak location; never commit secrets |
| Compose `secrets` | Sensitive file or environment content | File permissions and service grants matter |
| External secret manager | Production secrets | Keep the injection boundary explicit |

Compose variable substitution happens before the model is rendered. An unset variable can produce an empty or invalid value; use required-variable syntax where the implementation supports it and test the rendered result.

## Project isolation

- Set the project name when several stacks share a host.
- External networks and volumes are not created or removed by the project; they must exist and be named deliberately.
- `down` removes the project's containers and networks; named volumes remain unless `-v` is used.
- `down -v` removes named volumes declared by the project and is destructive. Confirm backups and obtain approval.

## Review checklist

- [ ] Every contributing file and the `-f` order are recorded.
- [ ] The rendered config was inspected, not only the base file.
- [ ] Core services have no profile; optional services are gated.
- [ ] Images are pinned or the build is deliberately local.
- [ ] Networks and volumes are explicit where state or isolation matters.
- [ ] Secrets are not in committed files or plain environment values.
- [ ] Project name and external resources are intentional.
- [ ] No destructive command is presented as routine cleanup.

## Sources

- Docker, *Compose file reference* — top-level elements and Compose Specification. https://docs.docker.com/reference/compose-file/ — opened 2026-12-08.
- Docker, *Profiles* — default, targeted and profile-gated services. https://docs.docker.com/compose/how-tos/profiles/ — opened 2026-12-08.
- Docker, *Merge Compose files* — order, merge rules and relative paths. https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/ — opened 2026-12-08.
- Docker, *Compose secrets* — file and environment sources, grants and Swarm limits. https://docs.docker.com/reference/compose-file/secrets/ — opened 2026-12-08.
- Docker, *Compose volumes* — named volumes, drivers and external lifecycle. https://docs.docker.com/reference/compose-file/volumes/ — opened 2026-12-08.

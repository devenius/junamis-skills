# Compose source selection

## When to load this reference

Load when you need the authoritative page for a Compose key, startup condition, network or volume behaviour, or when you must record what was reviewed for a stack. It is a source-selection guide, not a duplicate of the skill's source list.

## Selection rules

1. Identify whether the user runs the Compose plugin or the standalone binary before citing behavior.
2. Use the Compose Specification and Docker's Compose reference for keys and merge rules.
3. Use Docker Engine pages for the underlying network, volume and resource behavior.
4. Use the application's documentation for its own readiness probe and stop signal.
5. Record the page, retrieval date and the version that matters.
6. Do not assume a key from an old `version: "2"` or `version: "3"` example is still honored.

## Topic map

| Topic | Primary page | Verify |
|---|---|---|
| Compose model and specification | Docker, *Compose file reference* | Installed Compose version and supported keys |
| Startup order and readiness | Docker, *Control startup and shutdown order* | `depends_on` condition support |
| Health check fields | Docker, *Dockerfile reference* and Compose reference | Defaults and start-interval support |
| Networks | Docker, *Compose networks*; Engine *Networking overview* | `internal`, `external`, driver and IPAM |
| Ports | Engine *Networking overview* | Publish syntax, bind address and host firewall interaction |
| Volumes | Docker, *Compose volumes*; Engine *Volumes* | Driver options, lifecycle, backup |
| Secrets | Docker, *Compose secrets* | File versus environment, Swarm limits |
| Profiles | Docker, *Profiles* | CLI flags and dependency resolution |
| Overrides | Docker, *Merge Compose files* | Order, merge rules and relative paths |
| Resources | Engine *Resource constraints*; Compose reference | Supported keys and effective values |
| Image identity | Docker, *Building best practices* | Tag versus digest and update path |

## Version boundaries

- Legacy Compose file versions 2.x and 3.x were merged into the Compose Specification; the specification is implemented by Compose v2 and later.
- The standalone `docker-compose` binary and the `docker compose` plugin can differ in feature support and defaults. Discover which one is installed.
- Some `deploy` keys are Swarm-oriented and may be ignored or handled differently in a plain Compose run.
- Health-check and startup-condition support depends on the Compose and Engine versions. Verify before using a newer key.
- Docker Desktop, Engine and Compose have separate release cadences. A feature documented for one is not proof for the others.

## Evidence labels

- **Rendered** — seen in `docker compose config` output.
- **Inspected** — seen in `docker inspect`, logs or events.
- **Reported** — supplied by the user but not verified.
- **Inferred** — derived from the file or conventions.
- **Unverified** — not started, probed or restored.

Use the labels in the report so a static review is not mistaken for a running stack.

## Pages opened for this review

All opened 2026-12-08:

- https://docs.docker.com/reference/compose-file/
- https://docs.docker.com/compose/how-tos/startup-order/
- https://docs.docker.com/reference/compose-file/networks/
- https://docs.docker.com/reference/compose-file/volumes/
- https://docs.docker.com/reference/compose-file/secrets/
- https://docs.docker.com/compose/how-tos/profiles/
- https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/
- https://docs.docker.com/engine/network/
- https://docs.docker.com/engine/storage/volumes/
- https://docs.docker.com/engine/containers/resource_constraints/
- https://docs.docker.com/reference/dockerfile/

## Sources

- The pages listed above, opened 2026-12-08. Docker Compose and Engine documentation are living pages; confirm the installed Compose implementation and Engine version before a version-specific claim.

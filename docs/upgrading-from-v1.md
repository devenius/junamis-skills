# Upgrading from the v1.2.0 combined runtime

`v1.2.0` is the final historical combined release of `@devenius/junamis-skills`. It contains the installer, orchestration runtime, agent definitions, communication service, design registry, permission tooling and the old library. It remains available and unchanged:

```bash
git clone --branch v1.2.0 --depth 1 https://github.com/devenius/junamis-skills.git junamis-skills-v1.2.0
git -C junamis-skills-v1.2.0 rev-parse HEAD
# 3b3edda1413be371f5d3806b0f5914b501ba2c5c
```

The GitHub release `v1.2.0` (release id 471228520) is the historical package record. This refactor does not delete, move or republish it, and does not create a new release.

## What changed

- The repository is now a standalone, first-party skills library. There is no installer, runtime, agent layer, permission compiler, communication center, scheduler, state engine, resolver or provider configuration.
- Ready skills live under `skills/<id>/`. Planned skills live under `plans/skills/<id>/PLAN.md` and are not discoverable as ready skills.
- The static catalog describes all 669 IDs, their status and relationships. External recommendations are optional, disabled by default and never bundled.
- The old `library/`, `src/`, `bin/`, `test/`, runtime `docs/`, `opencode.json`, `junamis-skills.yml`, `CLAUDE.md`, `skills-lock.json` and `.npmrc.example` are removed from this branch.

## Retrieving the old runtime

Use the tag, not this branch:

```bash
git clone --branch v1.2.0 --depth 1 https://github.com/devenius/junamis-skills.git junamis-skills-v1.2.0
cd junamis-skills-v1.2.0
# Follow the v1.2.0 README for the installer/runtime.
```

Pin a commit instead of a moving branch when reproducing an environment:

```bash
git clone https://github.com/devenius/junamis-skills.git
git -C junamis-skills checkout 3b3edda1413be371f5d3806b0f5914b501ba2c5c
```

## Migrating a skill

1. Find the old skill in `catalog/aliases.yaml` or `docs/refactor-inventory.md`.
2. Use the successor ID from the alias table. The old name is not an active skill.
3. Copy the new `skills/<id>/` directory into the skills directory your client reads.
4. If the client has no catalog support, copy related skills separately; relationships are advisory.
5. Do not expect the old installer, agent dispatch or state files to work. They are intentionally absent.

## Reused identifiers

The identifiers `frontend`, `nextjs`, `nestjs`, `mobile`, `observability`, `payments`, `email`, `search` and `realtime` are reused as family entry points. Their old runtime content is not preserved; their portable engineering guidance moves into the family plan and child plans. They are not aliases because an alias must not duplicate an active ID.

## Removed names

`route`, `route-external` and `agent-permissions` are retired with no successor. They were runtime routing/permission mechanisms, not portable engineering skills. Their history remains at `v1.2.0`.

## No compatibility guarantee

This library does not promise compatibility with a client or model it has not been tested against. The Agent Skills format is the contract; consult the client's documentation for its discovery root and supported optional fields.

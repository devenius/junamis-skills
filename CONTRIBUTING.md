# Contributing

This repository is a first-party Agent Skills library. Contributions are skills, plans, catalog metadata, documentation, evaluations and deterministic validation. It does not accept runtime services, installers, agent personas or provider configuration.

## Before you start

1. Read `docs/architecture.md`, `docs/authoring.md` and `docs/composition.md`.
2. Search `catalog/skills.yaml` for an existing skill or plan that covers the task. Extend it rather than creating a near-duplicate.
3. Decide whether the work is a **plan** (`plans/skills/<id>/PLAN.md`) or a **ready skill** (`skills/<id>/SKILL.md`). If substantial implementation or research remains, write the plan first.
4. Use a branch or worktree. Do not commit directly to `main`.

## Add a plan

- Copy `templates/PLAN.template.md` to `plans/skills/<id>/PLAN.md`.
- Use the exact catalog ID, family and category. Do not invent a new ID without adding it to the catalog through the integration owner.
- Make the content technology-specific. A document that only changes the technology name is not acceptable.
- Do not create a `SKILL.md` in a plan directory.
- Run `pnpm validate:plans`.

## Promote a plan to ready

A plan becomes ready only when it has:

- A valid `SKILL.md` with a specific description, `license: MIT`, and string metadata.
- The required sections in `docs/authoring.md`.
- Focused `references/` where depth is needed; the main file stays under 250 lines where practical and never above 500.
- Related first-party IDs and external recommendation IDs (or explicit “none”).
- Primary sources with versions/dates.
- `evaluations/<id>/cases.yaml` with positive, negative, compatibility and failure/security cases.
- Passing validation and an independent review.

Change the catalog status and path only through the integration owner, and regenerate the ready manifest and coverage.

## Catalog and shared files

Do not edit `catalog/skills.yaml`, `catalog/aliases.yaml`, `catalog/external-skills.yaml`, `schemas/`, `templates/`, root documentation or CI concurrently with another contributor. Produce a metadata fragment with your skill IDs, related IDs, external IDs, references and evaluation path; the integration owner consolidates it.

## Validation

```bash
pnpm install --frozen-lockfile
pnpm validate
pnpm test
pnpm check:generated
pnpm check:links
pnpm check:legacy
pnpm check:no-runtime
pnpm check:historical
pnpm check
```

Do not claim a check passed unless it was run. A structural pass is not a semantic quality review.

## Content rules

- Do not copy or bundle external skill content. Link to upstream sources and summarise in your own words.
- Do not add install commands that fetch or execute external skills.
- Do not add secrets, credentials, personal data or production payloads.
- Do not add `.junamis/`, `.orchestrator/`, installer, permission-compiler or provider-specific instructions.
- Do not use `allowed-tools` to bypass user settings.
- Preserve useful engineering knowledge; remove runtime coupling, not the underlying technique.

## Pull requests

Keep one logical change per pull request. Include the validation commands and results, the affected catalog IDs, and any unresolved limitations. A pull request is reviewed by the owner; the contributor does not merge it.

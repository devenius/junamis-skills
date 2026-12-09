# Architecture

`junamis-skills` is a static, first-party Agent Skills library. It is consumed directly from a Git checkout. There is no installer, runtime, resolver, service, agent definition, provider configuration or orchestration infrastructure.

## Layout

| Path | Responsibility |
|---|---|
| `skills/<id>/` | Ready, independently usable first-party skills. |
| `plans/skills/<id>/` | Real implementation plans for planned IDs. Not discoverable as skills. |
| `catalog/` | Static metadata: categories, all skill IDs, aliases, external recommendations, quality evidence, generated ready manifest. |
| `schemas/` | Strict JSON Schemas for catalog, plans and evaluations. |
| `templates/` | Non-discoverable authoring templates. |
| `docs/` | Architecture, authoring, composition, recommendations, migration and coverage. |
| `evaluations/` | Activation/quality cases for ready skills and proposed cross-skill scenarios. |
| `scripts/` | Deterministic offline validation and generation. |
| `.github/` | Skill-quality CI and PR checklist. |

## Status lifecycle

A `planned` ID lives under `plans/skills/<id>/PLAN.md` and has no `SKILL.md`. A `ready` ID lives under `skills/<id>/SKILL.md` and has passed validation and review. Promotion requires the implemented skill, valid metadata, sources, related/external links, an evaluation, passing validation and owner review. A catalog edit alone never promotes a skill.

## Composition

Families are entry points that help select child and cross-domain skills. Capabilities are narrow and independently selectable. Framework skills compose domain/capability skills instead of duplicating them. See `docs/composition.md`.

## Determinism

Catalog, ready manifest and coverage are deterministic. Validation is offline after dependency installation and never invokes a model. `pnpm check` is the repository gate.

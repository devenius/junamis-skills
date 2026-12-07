# junamis-skills

A standalone, first-party library of Agent Skills for software engineering. It is consumed directly from a Git checkout by any client that supports the [Agent Skills specification](https://agentskills.io/specification). There is no installer, runtime, service, agent definition, provider configuration or orchestration infrastructure.

## Use a skill

Copy one ready skill directory into the skills directory your client reads:

```bash
git clone https://github.com/devenius/junamis-skills.git
cp -R junamis-skills/skills/software-engineering-refactoring <your-skills-directory>/
```

Related skills are advisory. Copy the ones the task needs; a client that has no catalog support does not need one to use a single skill.

## What is here

| Path | Purpose |
|---|---|
| `skills/` | 25 ready first-party skills. |
| `plans/skills/` | 577 scoped implementation plans. Priority families are deeply authored; the remaining plans are technology-anchored outlines to be expanded during implementation. They are not discoverable as ready skills. |
| `catalog/` | Static metadata for 602 skill IDs, categories, aliases, external recommendations and the generated ready manifest. |
| `schemas/` | Strict JSON Schemas for catalog, plan and evaluation data. |
| `templates/` | Non-discoverable authoring templates. |
| `docs/` | Architecture, authoring, composition, external recommendations, migration, inventory and coverage. |
| `evaluations/` | Activation and quality cases for ready skills, plus proposed cross-skill scenarios. |
| `scripts/` | Deterministic offline validation and generation. |
| `.github/` | Skill-quality CI and pull-request checklist. |

## Catalog status

| Metric | Count |
|---|---:|
| Families | 122 |
| Capabilities | 480 |
| Total catalog IDs | 602 |
| Ready | 25 |
| Planned | 577 |
| External recommendations | 24 |

A ready skill has a `SKILL.md`, supporting references where needed, sources and an evaluation. A planned skill has only a `PLAN.md` under `plans/skills/<id>/`; it is not a finished skill and must not be presented as one. Plan depth is not uniform: priority batches are implementation-ready plans, while the remaining scoped outlines name the technology anchors, failure points and evaluation cases to elaborate. The exact inventory is in `catalog/skills.yaml` and `docs/skill-coverage.md`.

## Legacy v1.2.0

`v1.2.0` is the final historical combined runtime release. It remains available at the tag and GitHub release for anyone who needs the old installer/orchestration package. The refactored library does not depend on that runtime or on a future `junamis-orchestration` project. See `docs/upgrading-from-v1.md` for retrieval and migration notes.

```bash
git clone --branch v1.2.0 --depth 1 https://github.com/devenius/junamis-skills.git junamis-skills-v1.2.0
```

## External recommendations

`catalog/external-skills.yaml` lists optional upstream skills. They are advisory, disabled by default and never bundled or installed automatically. Repository existence and selector paths were verified on 2026-12-07; licenses are recorded only where the upstream repository reports one. A null license means no repository-level license was detected, not that the content is unlicensed. See `docs/external-recommendations.md`.

## Development

Requires Node.js 26 or newer and pnpm 12.26.0.

```bash
pnpm install --frozen-lockfile
pnpm check
```

`pnpm check` runs catalog, skill, plan, evaluation, alias and external validation, the validator tests, generated-file checks, local-link checks, legacy coverage, runtime-coupling checks and the historical-release check. Validation is offline after dependency installation.

## Contributing

Read `CONTRIBUTING.md` and `docs/authoring.md`. Add or refine a plan first, then implement a ready skill only when it meets the full contract. Do not add external skill content, provider configuration or runtime code.

## License

MIT. See `LICENSE`.

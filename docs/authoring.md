# Authoring skills and plans

This repository is a standalone library of first-party Agent Skills. A ready skill is a folder under `skills/<id>/` with a `SKILL.md` and, where useful, `references/`, `assets/`, `examples/` or reviewed local `scripts/`. A planned skill is a `PLAN.md` under `plans/skills/<id>/`; it is never discoverable as a ready skill.

## Ready skill contract

Use the Agent Skills specification: `name` must match the folder and be 1–64 lowercase ASCII letters, digits or single internal hyphens; `description` must be non-empty, at most 1024 characters, and say what the skill does and when to use it. `license: MIT` is required for first-party skills. `metadata` is a string-to-string map and should contain `author`, `version`, `family`, `category` and `kind`. Do not add permission metadata or use `allowed-tools` to bypass user settings.

Every ready `SKILL.md` must include:

1. Purpose and activation.
2. When not to use / excluded responsibilities.
3. Project discovery: versions, architecture, conventions, constraints and acceptance criteria.
4. A concrete workflow with safe defaults, alternatives and decision points.
5. Applicable correctness, security, performance, accessibility, maintainability and operational concerns; mark version-dependent advice.
6. Failure modes, common mistakes and recovery; how to report blocked or unverified work.
7. Verification commands or methods, test scenarios and measurable completion criteria.
8. Related first-party skills: what to load, why and when. Family skills list their children with selection criteria.
9. External recommendations: exact IDs, conditional applicability and first-party fallback; state “none” when none apply.
10. Primary sources with version/date.
11. A reference map.

Keep the main file under 250 lines where practical and never above 500. Put detailed material in `references/implementation.md`, `references/failure-modes.md`, `references/sources.md` or another focused file. A skill must remain understandable if references or siblings are unavailable.

## Planned skill contract

Each `plans/skills/<id>/PLAN.md` uses the frontmatter and 13 sections in `templates/PLAN.template.md`. It must be specific to the technology and capability, not a renamed template. Do not include a `SKILL.md`, fabricated implementation examples, benchmark numbers, invented URLs, or claims that the skill is validated/current.

## Catalog and evaluations

Skills do not edit `catalog/skills.yaml` directly. The integration owner merges structured fragments. Every ready skill has `evaluations/<id>/cases.yaml` with at least one positive activation, one adjacent negative, one compatibility and one failure/security case, plus deterministic checks.

## Validation

```bash
pnpm validate:skills
pnpm validate:plans
pnpm validate:evaluations
pnpm check:links
```

Never claim a check passed unless it was run.

## Plan depth

The catalog distinguishes two plan depths without adding a second status:

- **Implementation-ready plan** — an agent-authored plan with a capability-specific procedure, failure analysis, evaluation cases and versioned sources. Priority batches use this depth.
- **Scoped outline** — a catalog-derived plan with technology anchors, scope boundaries, failure points and evaluation shape, explicitly marked as an outline to expand during implementation. It is not implementation-ready and must not be represented as such.

`docs/skill-coverage.md` reports both counts. When an outline is expanded, replace the generic workflow, failure, evaluation and source sections with capability-specific content and update the count by regenerating coverage.

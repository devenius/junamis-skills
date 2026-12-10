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

## Quality evidence

Availability and quality are separate. A ready skill is structurally valid, but that does not mean it was source-verified, executed or model-evaluated. `catalog/quality.yaml` records evidence per dimension:

- Dimensions: `structural_validation`, `technical_review`, `source_verification`, `executable_examples`, `model_evaluation`, `composition`, `security`.
- Status vocabulary: `proposed`, `authored`, `observed`, `reviewed`, `executed`, `verified`, `unavailable`, `outdated`, `failed`.
- `defaults` apply to every catalog ID; `overrides` add per-skill evidence with an `artifact` for `executed` or `verified` claims.
- A batch-level review is recorded with `scope: per_batch`; it is not a per-skill empirical test.
- Evidence entries use `status`, `scope` (`per_skill` or `per_batch`), `evidence`, `verified_at` (for `executed`/`verified`), `artifact` (for per-skill `executed`/`verified` overrides) and `reason` (for `unavailable`).
- Do not promote a dimension without evidence, and do not treat one dimension as proving another.
- Claim-level evidence lives in the optional `claims` array. A non-empty `claims` array requires `claim_policy.as_of`. A claim records one specific assertion: its subject (`skill`, or `skills`; `batch_id` is required for `per_batch`), `dimension`, `status`, `scope` (`per_skill`, `per_manifest`, `per_batch`, `per_experiment`, `per_review`), `evaluation_id`, exact `skill_revision` (`commit`, `path`, `content_hash`) or `skill_set_hash`, `evaluation_revision`, `execution_environment`, `technology_version`, `verification_method`, `observed_result`, `provenance`, `claims_verified`, `claims_not_verified`, `known_limitations`, review dates and any `supersedes`/`invalidated_by` links.
- `skill_revision.content_hash` is the canonical skill hash: SHA-256 over files sorted by POSIX relative path, each fed as `path\0size\0bytes\0`, rendered `sha256:<hex>`. `skill_set_hash` is SHA-256 over sorted `<skill-id>\0<canonicalSkillHash>\0` entries for the claim's `skills`.
- Caps: `model_evaluation` never exceeds `observed`; `executable_examples` never exceeds `executed`. A successful experiment promotes only the claims it actually tested.
- `claim_policy.as_of` is the deterministic staleness clock; `claim_policy.enforce` controls whether legacy `overrides` may still satisfy execution dimensions. New execution evidence should be recorded as claims.
- A stale claim is not active: changed skill content, a review-expiry date or a declared invalidation downgrades its effective status. The staleness check also compares an evaluation-manifest hash when `--evaluation id=sha256:…` is supplied and a technology major version when `--technology name=major` is supplied. Re-verification creates a new claim that `supersedes` the old one; an old claim is never edited upward.

Validate with `pnpm validate:quality`. The opt-in `pnpm check:quality-staleness` (not part of `pnpm check`) reports effective statuses against `claim_policy.as_of` and the current skill content. Review cadence targets are 90 days for security, external recommendations and hosted platforms, 180 for infrastructure and databases, and 365 for stable language fundamentals; they are review targets, not expiry dates.

## Reference conventions

- 3-5 references is a guideline for capability skills. A family entry may ship two focused method references (with its sources in `## Sources`), a capability may ship two when both are substantive (for example a method reference plus a checklist), and a deep engine skill may exceed five when each file has a distinct load condition.
- A separate `references/sources.md` is preferred for new skills and long source tables. A `## Sources` section in `SKILL.md` remains valid for short lists; 58 existing skills use it.

## Evaluation evidence

An evaluation case may carry an optional `evidence` block (`status`, `layer`, `recorded_at`, `environment`, `artifact`, `summary`). Authored rubrics are `proposed` by default. `observed` and `verified` require a real date, environment and artifact, and L2 model evidence can never be `verified`. See `docs/evaluation.md` for the L0/L1/L2 layers, the opt-in runners (`pnpm eval:l1`, `pnpm eval:l2`) and their safety rules. Neither runner is part of `pnpm check`.

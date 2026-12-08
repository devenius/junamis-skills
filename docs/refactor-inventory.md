# Refactor inventory

The v1.2.0 baseline (3b3edda1413be371f5d3806b0f5914b501ba2c5c) had 344 tracked files. Every path below has a disposition, a destination and an owner task. The historical tag and release remain the permanent record; removal from the refactor branch does not destroy history.

## Disposition counts

| Disposition | Files |
|---|---:|
| EXTRACT_KNOWLEDGE | 40 |
| KEEP | 2 |
| REFACTOR | 18 |
| REMOVE | 272 |
| REPLACE | 12 |

## Legacy skill crosswalk

| Legacy skill | Disposition | Successor(s) |
|---|---|---|
| `db-migrate` | renamed | `database-migrations` |
| `decision-record` | renamed | `software-architecture-architecture-decisions` |
| `dependency-upgrade` | renamed | `software-engineering-dependency-management` |
| `document` | merged | `technical-documentation-documentation-maintenance` |
| `deploy-verify` | renamed | `devops-deployment` |
| `env-doctor` | renamed | `project-discovery-compatibility` |
| `handoff` | renamed | `technical-documentation-technical-handoff` |
| `incident-response` | renamed | `reliability-incident-response` |
| `perf-budget` | renamed | `performance-budgets` |
| `refactor-safely` | renamed | `software-engineering-refactoring` |
| `release-prep` | split | `devops-release`, `devops-deployment` |
| `research` | renamed | `technical-documentation-research` |
| `rollback` | renamed | `reliability-rollback` |
| `security-audit` | renamed | `security-auditing` |
| `skill-author` | renamed | `technical-documentation-skill-authoring` |
| `review` | renamed | `software-engineering-code-review` |
| `a11y` | renamed | `frontend-accessibility` |
| `ci` | renamed | `devops-ci-cd` |
| `stack-detect` | renamed | `project-discovery-stack-detection` |
| `infra` | renamed | `devops-infrastructure` |
| `load-test` | renamed | `testing-load` |
| `i18n` | renamed | `frontend-internationalization` |
| `db-perf` | renamed | `database-performance` |
| `docs-maintenance` | merged | `technical-documentation-documentation-maintenance` |
| `auth` | renamed | `authentication` |
| `route` | retired | none |
| `route-external` | retired | none |
| `agent-permissions` | retired | none |

## Repurposed identifiers

The following legacy identifiers are reused as family entry points, not aliases: `frontend`, `nextjs`, `nestjs`, `mobile`, `observability`, `payments`, `email`, `search`, `realtime`. Their portable content moves into the family and child skills or plans; runtime content is retired.

## File-level disposition

| Path | Disposition | Destination | Owner |
|---|---|---|---|
| `.github/pull_request_template.md` | REPLACE | `.github/pull_request_template.md` | I03 |
| `.github/workflows/ci.yml` | REPLACE | `.github/workflows/validate.yml` | I03 |
| `.github/workflows/publish.yml` | REMOVE | `—` | I03 |
| `.github/workflows/release.yml` | REMOVE | `—` | I03 |
| `.gitignore` | REPLACE | `.gitignore` | I03 |
| `.npmrc.example` | REMOVE | `—` | I03 |
| `AGENTS.md` | REPLACE | `AGENTS.md` | I01 |
| `CHANGELOG.md` | KEEP | `CHANGELOG.md; add Unreleased` | I01 |
| `CLAUDE.md` | REMOVE | `—` | I03 |
| `CONTRIBUTING.md` | REPLACE | `CONTRIBUTING.md` | I01 |
| `LICENSE` | KEEP | `LICENSE` | I01 |
| `README.md` | REPLACE | `README.md` | I01 |
| `SECURITY.md` | REPLACE | `SECURITY.md` | I01 |
| `bin/junamis-skills.js` | REMOVE | `—` | I03 |
| `docs/README.md` | REPLACE | `docs/README.md` | I02 |
| `docs/_standards.md` | REPLACE | `docs/authoring.md` | F01 |
| `docs/architecture/README.md` | REPLACE | `docs/architecture.md` | F01 |
| `docs/archive/README.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/archive/decisions/0020-npm-publication.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/archive/decisions/0021-agent-settings-and-conformance.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/archive/decisions/0022-sandbox-profile.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/archive/decisions/0023-agent-config-and-model-inheritance.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/archive/decisions/0024-orchestrator-only-routing.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/archive/decisions/0025-skill-inventory-and-capability-batch.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/archive/decisions/0026-opencode-restrictions.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/archive/decisions/0027-project-record-registry.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/archive/decisions/0028-agent-inventory-and-dispatch.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/archive/decisions/0029-one-worktree-parallel-scopes.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/archive/releases/1.0.0.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/archive/releases/1.1.0.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/archive/research/2026-11-02-agent-targets.md` | REMOVE | `provider-specific research` | I03 |
| `docs/archive/research/2026-11-02-external-installers.md` | EXTRACT_KNOWLEDGE | `docs/external-recommendations.md` | F05 |
| `docs/archive/research/2026-11-09-opencode-capabilities.md` | REMOVE | `provider-specific research` | I03 |
| `docs/archive/reviews/security-2026-11-05.md` | EXTRACT_KNOWLEDGE | `skills/security-auditing/references/source-review-checklist.md` | R05 |
| `docs/archive/reviews/security-2026-11-06-final.md` | EXTRACT_KNOWLEDGE | `skills/security-auditing/references/source-review-checklist.md` | R05 |
| `docs/archive/reviews/security-2026-11-06.md` | EXTRACT_KNOWLEDGE | `skills/security-auditing/references/source-review-checklist.md` | R05 |
| `docs/archive/specs/0001-orchestrator-resume-state/index.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/archive/specs/0001-orchestrator-resume-state/rationale.md` | REMOVE | `historical; preserved at v1.2.0` | I03 |
| `docs/decisions/README.md` | REMOVE | `runtime records` | I03 |
| `docs/design/INDEX.md` | REMOVE | `runtime design registry` | I03 |
| `docs/design/README.md` | REMOVE | `runtime design registry` | I03 |
| `docs/design/_registry.json` | REMOVE | `runtime design registry` | I03 |
| `docs/design/_schema.md` | REMOVE | `runtime design registry` | I03 |
| `docs/design/api/get-user.md` | REMOVE | `runtime design registry` | I03 |
| `docs/design/cli/overview.md` | REMOVE | `runtime design registry` | I03 |
| `docs/design/other/cacc.md` | REMOVE | `runtime design registry` | I03 |
| `docs/design/other/project.md` | REMOVE | `runtime design registry` | I03 |
| `docs/design/web/homepage.md` | REMOVE | `runtime design registry` | I03 |
| `docs/plans/README.md` | REMOVE | `runtime plans` | I03 |
| `docs/plans/_template.md` | REMOVE | `runtime plans` | I03 |
| `docs/plans/cacc.md` | REMOVE | `runtime plans` | I03 |
| `docs/records/INDEX.md` | REMOVE | `runtime records` | I03 |
| `docs/records/README.md` | REMOVE | `runtime records` | I03 |
| `docs/records/_schema.md` | REMOVE | `runtime records` | I03 |
| `docs/records/decision/2026/DEC-2026-001.md` | REMOVE | `runtime records` | I03 |
| `docs/records/decision/2026/DEC-2026-002.md` | REMOVE | `runtime records` | I03 |
| `docs/records/decision/2026/DEC-2026-003.md` | REMOVE | `runtime records` | I03 |
| `docs/records/decision/2026/DEC-2026-004.md` | REMOVE | `runtime records` | I03 |
| `docs/records/decision/2026/DEC-2026-005.md` | REMOVE | `runtime records` | I03 |
| `docs/records/decision/2026/DEC-2026-006.md` | REMOVE | `runtime records` | I03 |
| `docs/records/decision/2026/DEC-2026-007.md` | REMOVE | `runtime records` | I03 |
| `docs/records/decision/2026/DEC-2026-008.md` | REMOVE | `runtime records` | I03 |
| `docs/records/decision/2026/DEC-2026-009.md` | REMOVE | `runtime records` | I03 |
| `docs/records/decision/2026/DEC-2026-010.md` | REMOVE | `runtime records` | I03 |
| `docs/records/design/2026/DES-2026-001.md` | REMOVE | `runtime records` | I03 |
| `docs/records/design/2026/DES-2026-002.md` | REMOVE | `runtime records` | I03 |
| `docs/records/design/2026/DES-2026-003.md` | REMOVE | `runtime records` | I03 |
| `docs/records/design/2026/DES-2026-004.md` | REMOVE | `runtime records` | I03 |
| `docs/records/design/2026/DES-2026-005.md` | REMOVE | `runtime records` | I03 |
| `docs/records/design/2026/DES-2026-006.md` | REMOVE | `runtime records` | I03 |
| `docs/records/release/2026/REL-2026-001.md` | REMOVE | `runtime records` | I03 |
| `docs/records/release/2026/REL-2026-002.md` | REMOVE | `runtime records` | I03 |
| `docs/records/release/2026/REL-2026-003.md` | REMOVE | `runtime records` | I03 |
| `docs/records/research/2026/RES-2026-001.md` | REMOVE | `runtime records` | I03 |
| `docs/records/research/2026/RES-2026-002.md` | REMOVE | `runtime records` | I03 |
| `docs/records/research/2026/RES-2026-003.md` | REMOVE | `runtime records` | I03 |
| `docs/records/review/2026/REV-2026-001.md` | REMOVE | `runtime records` | I03 |
| `docs/records/review/2026/REV-2026-002.md` | REMOVE | `runtime records` | I03 |
| `docs/records/review/2026/REV-2026-003.md` | REMOVE | `runtime records` | I03 |
| `docs/releases/1.2.0.md` | EXTRACT_KNOWLEDGE | `docs/upgrading-from-v1.md` | I02 |
| `docs/releases/README.md` | REMOVE | `—` | I03 |
| `docs/research/README.md` | REMOVE | `—` | I03 |
| `docs/reviews/README.md` | REMOVE | `—` | I03 |
| `docs/runbooks/README.md` | REMOVE | `—` | I03 |
| `docs/runbooks/RECONCILE.md` | REMOVE | `runtime runbook` | I03 |
| `docs/runbooks/comm.md` | REMOVE | `runtime runbook` | I03 |
| `docs/runbooks/external-skills-maintenance.md` | EXTRACT_KNOWLEDGE | `docs/external-recommendations.md` | F05 |
| `docs/runbooks/plans.md` | REMOVE | `runtime runbook` | I03 |
| `docs/runbooks/publishing/npm.md` | REMOVE | `runtime runbook` | I03 |
| `docs/runbooks/sandbox.md` | REMOVE | `runtime runbook` | I03 |
| `docs/runbooks/typescript.md` | EXTRACT_KNOWLEDGE | `skills/typescript-configuration/SKILL.md` | P04 |
| `docs/specs/README.md` | REMOVE | `—` | I03 |
| `docs/specs/cacc.md` | REMOVE | `runtime spec` | I03 |
| `eslint.config.js` | REMOVE | `—` | I03 |
| `junamis-skills.yml` | REMOVE | `—` | I03 |
| `library/EXTERNAL.md` | EXTRACT_KNOWLEDGE | `catalog/external-skills.yaml, docs/external-recommendations.md` | F05 |
| `library/HANDOFF.md` | REFACTOR | `skills/technical-documentation-technical-handoff/SKILL.md` | R02 |
| `library/ORCHESTRATOR.md` | EXTRACT_KNOWLEDGE | `skills/software-engineering/references/safe-operations.md` | R01 |
| `library/RESUME.md` | EXTRACT_KNOWLEDGE | `skills/technical-documentation-technical-handoff/references/resuming.md` | R02 |
| `library/SAFETY.md` | EXTRACT_KNOWLEDGE | `skills/software-engineering/references/safe-operations.md` | R01 |
| `library/agents.example.json` | REMOVE | `provider config` | I03 |
| `library/agents/context-keeper.md` | REMOVE | `agent definition; not a skill` | I03 |
| `library/agents/frontend.md` | REMOVE | `agent definition; not a skill` | I03 |
| `library/agents/maintainer.md` | REMOVE | `agent definition; not a skill` | I03 |
| `library/agents/mobile.md` | REMOVE | `agent definition; not a skill` | I03 |
| `library/agents/nestjs.md` | REMOVE | `agent definition; not a skill` | I03 |
| `library/agents/nextjs.md` | REMOVE | `agent definition; not a skill` | I03 |
| `library/agents/operator.md` | REMOVE | `agent definition; not a skill` | I03 |
| `library/agents/orchestrator.md` | REMOVE | `agent definition; not a skill` | I03 |
| `library/agents/researcher.md` | REMOVE | `agent definition; not a skill` | I03 |
| `library/agents/reviewer.md` | REMOVE | `agent definition; not a skill` | I03 |
| `library/opencode.restrictions.json` | REMOVE | `provider config` | I03 |
| `library/sandbox/SANDBOX-RULES.md` | REMOVE | `runtime sandbox` | I03 |
| `library/sandbox/opencode.json` | REMOVE | `runtime sandbox` | I03 |
| `library/skills/a11y/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/frontend-accessibility` | P09 |
| `library/skills/agent-permissions/SKILL.md` | REMOVE | `retired; preserved at v1.2.0` | I03 |
| `library/skills/auth/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/authentication` | P25 |
| `library/skills/ci/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/devops-ci-cd` | P30 |
| `library/skills/db-migrate/SKILL.md` | REFACTOR | `skills/database-migrations` | R04 |
| `library/skills/db-perf/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/database-performance` | P21 |
| `library/skills/decision-record/SKILL.md` | REFACTOR | `skills/software-architecture-architecture-decisions` | R03 |
| `library/skills/dependency-upgrade/SKILL.md` | REFACTOR | `skills/software-engineering-dependency-management` | R01 |
| `library/skills/deploy-verify/SKILL.md` | REFACTOR | `skills/devops-deployment` | R08 |
| `library/skills/docs-maintenance/SKILL.md` | REFACTOR | `skills/technical-documentation-documentation-maintenance` | R02 |
| `library/skills/document/SKILL.md` | REFACTOR | `skills/technical-documentation-documentation-maintenance` | R02 |
| `library/skills/email/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/email` | P27 |
| `library/skills/env-doctor/SKILL.md` | REFACTOR | `skills/project-discovery-compatibility` | R09 |
| `library/skills/frontend/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/frontend` | P09 |
| `library/skills/handoff/SKILL.md` | REFACTOR | `skills/technical-documentation-technical-handoff` | R02 |
| `library/skills/i18n/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/frontend-internationalization` | P09 |
| `library/skills/incident-response/SKILL.md` | REFACTOR | `skills/reliability-incident-response` | R07 |
| `library/skills/infra/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/devops-infrastructure` | P30 |
| `library/skills/load-test/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/testing-load` | P29 |
| `library/skills/mobile/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/mobile` | P19 |
| `library/skills/nestjs/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/nestjs` | P16 |
| `library/skills/nextjs/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/nextjs` | P13 |
| `library/skills/observability/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/observability` | P33 |
| `library/skills/payments/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/payments` | P27 |
| `library/skills/perf-budget/SKILL.md` | REFACTOR | `skills/performance-budgets` | R06 |
| `library/skills/realtime/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/realtime` | P26 |
| `library/skills/refactor-safely/SKILL.md` | REFACTOR | `skills/software-engineering-refactoring` | R01 |
| `library/skills/release-prep/SKILL.md` | REFACTOR | `skills/devops-release` | R08 |
| `library/skills/research/SKILL.md` | REFACTOR | `skills/technical-documentation-research` | R02 |
| `library/skills/review/SKILL.md` | REFACTOR | `skills/software-engineering-code-review` | R01 |
| `library/skills/rollback/SKILL.md` | REFACTOR | `skills/reliability-rollback` | R07 |
| `library/skills/route-external/SKILL.md` | REMOVE | `retired; preserved at v1.2.0` | I03 |
| `library/skills/route/SKILL.md` | REMOVE | `retired; preserved at v1.2.0` | I03 |
| `library/skills/search/SKILL.md` | EXTRACT_KNOWLEDGE | `plans/skills/search` | P23 |
| `library/skills/security-audit/SKILL.md` | REFACTOR | `skills/security-auditing` | R05 |
| `library/skills/skill-author/SKILL.md` | REFACTOR | `skills/technical-documentation-skill-authoring` | R02 |
| `library/skills/stack-detect/SKILL.md` | EXTRACT_KNOWLEDGE | `skills/project-discovery-stack-detection` | P01 |
| `opencode.json` | REMOVE | `—` | I03 |
| `package.json` | REPLACE | `private dev-only package.json` | I03 |
| `pnpm-lock.yaml` | REPLACE | `regenerated lockfile` | I03 |
| `pnpm-workspace.yaml` | REMOVE | `—` | I03 |
| `schemas/opencode.restrictions.schema.json` | REMOVE | `new catalog schemas replace it` | F02 |
| `scripts/check-opencode-config.mjs` | REMOVE | `—` | I03 |
| `scripts/check-pack.mjs` | REMOVE | `—` | I03 |
| `scripts/check-pins.mjs` | EXTRACT_KNOWLEDGE | `optional link checker` | F04 |
| `scripts/check-sandbox.mjs` | REMOVE | `—` | I03 |
| `scripts/check-security.mjs` | EXTRACT_KNOWLEDGE | `external-recommendation validator` | F04 |
| `scripts/check-skills-lock.mjs` | EXTRACT_KNOWLEDGE | `external-recommendation validator` | F04 |
| `scripts/check-skills-sync.mjs` | EXTRACT_KNOWLEDGE | `catalog consistency validator` | F04 |
| `scripts/check-yaml.js` | EXTRACT_KNOWLEDGE | `validator scaffold` | F04 |
| `scripts/comm.mjs` | REMOVE | `—` | I03 |
| `scripts/design-registry.mjs` | REMOVE | `—` | I03 |
| `scripts/orchestrator-state.mjs` | REMOVE | `—` | I03 |
| `scripts/publish-npm.mjs` | REMOVE | `—` | I03 |
| `scripts/reconcile.mjs` | REMOVE | `—` | I03 |
| `scripts/release-check.mjs` | REMOVE | `—` | I03 |
| `skills-lock.json` | EXTRACT_KNOWLEDGE | `catalog/external-skills.yaml` | F03 |
| `src/agents/config.ts` | REMOVE | `—` | I03 |
| `src/agents/defaults.ts` | REMOVE | `—` | I03 |
| `src/agents/frontmatter.ts` | REMOVE | `—` | I03 |
| `src/agents/inventory.ts` | REMOVE | `—` | I03 |
| `src/agents/plan-permissions.ts` | REMOVE | `—` | I03 |
| `src/agents/render.ts` | REMOVE | `—` | I03 |
| `src/cli.ts` | REMOVE | `—` | I03 |
| `src/color.ts` | REMOVE | `—` | I03 |
| `src/comm/claims.ts` | REMOVE | `—` | I03 |
| `src/comm/cli.ts` | REMOVE | `—` | I03 |
| `src/comm/decisions.ts` | REMOVE | `—` | I03 |
| `src/comm/delivery.ts` | REMOVE | `—` | I03 |
| `src/comm/errors.ts` | REMOVE | `—` | I03 |
| `src/comm/groups.ts` | REMOVE | `—` | I03 |
| `src/comm/handoff.ts` | REMOVE | `—` | I03 |
| `src/comm/identity.ts` | REMOVE | `—` | I03 |
| `src/comm/ids.ts` | REMOVE | `—` | I03 |
| `src/comm/index.ts` | REMOVE | `—` | I03 |
| `src/comm/messages.ts` | REMOVE | `—` | I03 |
| `src/comm/owner.ts` | REMOVE | `—` | I03 |
| `src/comm/paths.ts` | REMOVE | `—` | I03 |
| `src/comm/presence.ts` | REMOVE | `—` | I03 |
| `src/comm/service.ts` | REMOVE | `—` | I03 |
| `src/comm/store.ts` | REMOVE | `—` | I03 |
| `src/comm/view.ts` | REMOVE | `—` | I03 |
| `src/design/atomic.ts` | REMOVE | `—` | I03 |
| `src/design/bootstrap.ts` | REMOVE | `—` | I03 |
| `src/design/cli.ts` | REMOVE | `—` | I03 |
| `src/design/delta.ts` | REMOVE | `—` | I03 |
| `src/design/drift.ts` | REMOVE | `—` | I03 |
| `src/design/errors.ts` | REMOVE | `—` | I03 |
| `src/design/events.ts` | REMOVE | `—` | I03 |
| `src/design/fingerprint.ts` | REMOVE | `—` | I03 |
| `src/design/index-gen.ts` | REMOVE | `—` | I03 |
| `src/design/schema.ts` | REMOVE | `—` | I03 |
| `src/design/yaml.ts` | REMOVE | `—` | I03 |
| `src/external.ts` | REMOVE | `—` | I03 |
| `src/guide.ts` | REMOVE | `—` | I03 |
| `src/index.ts` | REMOVE | `—` | I03 |
| `src/install-external.ts` | REMOVE | `—` | I03 |
| `src/library-install.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/boot.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/cli.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/commands.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/compaction.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/conformance.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/drift.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/errors.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/frontmatter.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/fsx.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/handoff.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/hash.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/journal.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/lease.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/plan-inbox.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/plan.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/report.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/state.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/store.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/test-hooks.ts` | REMOVE | `—` | I03 |
| `src/orchestrator/time.ts` | REMOVE | `—` | I03 |
| `src/paths.ts` | REMOVE | `—` | I03 |
| `src/pinned-source.ts` | REMOVE | `—` | I03 |
| `src/reconcile/cli.ts` | REMOVE | `—` | I03 |
| `src/reconcile/detectors.ts` | REMOVE | `—` | I03 |
| `src/reconcile/manifest.ts` | REMOVE | `—` | I03 |
| `src/reconcile/queue.ts` | REMOVE | `—` | I03 |
| `src/reconcile/score.ts` | REMOVE | `—` | I03 |
| `src/records/index.ts` | REMOVE | `—` | I03 |
| `src/restrictions/index.ts` | REMOVE | `—` | I03 |
| `src/sandbox.ts` | REMOVE | `—` | I03 |
| `src/scripts/check-opencode-config.ts` | REMOVE | `—` | I03 |
| `src/scripts/check-pack.ts` | REMOVE | `—` | I03 |
| `src/scripts/check-pins.ts` | REMOVE | `—` | I03 |
| `src/scripts/check-sandbox.ts` | REMOVE | `—` | I03 |
| `src/scripts/check-security.ts` | EXTRACT_KNOWLEDGE | `external validator rules` | F04 |
| `src/scripts/check-skills-lock.ts` | REMOVE | `—` | I03 |
| `src/scripts/check-skills-sync.ts` | REMOVE | `—` | I03 |
| `src/scripts/check-yaml.ts` | EXTRACT_KNOWLEDGE | `validator scaffold` | F04 |
| `src/scripts/publish-npm.ts` | REMOVE | `—` | I03 |
| `src/scripts/release-check.ts` | REMOVE | `—` | I03 |
| `src/scripts/support.ts` | REMOVE | `—` | I03 |
| `src/targets/claude.ts` | REMOVE | `—` | I03 |
| `src/targets/cline.ts` | REMOVE | `—` | I03 |
| `src/targets/cursor.ts` | REMOVE | `—` | I03 |
| `src/targets/index.ts` | REMOVE | `—` | I03 |
| `src/targets/opencode.ts` | REMOVE | `—` | I03 |
| `src/targets/windsurf.ts` | REMOVE | `—` | I03 |
| `src/types/README.md` | REMOVE | `—` | I03 |
| `src/types/agents.ts` | REMOVE | `—` | I03 |
| `src/types/comm.ts` | REMOVE | `—` | I03 |
| `src/types/common.ts` | REMOVE | `—` | I03 |
| `src/types/design.ts` | REMOVE | `—` | I03 |
| `src/types/guards.ts` | REMOVE | `—` | I03 |
| `src/types/handoff.ts` | REMOVE | `—` | I03 |
| `src/types/index.ts` | REMOVE | `—` | I03 |
| `src/types/orchestrator.ts` | REMOVE | `—` | I03 |
| `src/types/reconcile.ts` | REMOVE | `—` | I03 |
| `test/agents-inventory.test.js` | REMOVE | `—` | I03 |
| `test/agents-md-precedence.test.js` | REMOVE | `—` | I03 |
| `test/agents-settings.test.js` | REMOVE | `—` | I03 |
| `test/cli-smoke.test.js` | REMOVE | `—` | I03 |
| `test/color.test.js` | REMOVE | `—` | I03 |
| `test/comm-cli.test.js` | REMOVE | `—` | I03 |
| `test/comm-core.test.js` | REMOVE | `—` | I03 |
| `test/comm-delivery.test.js` | REMOVE | `—` | I03 |
| `test/comm-e2e.test.js` | REMOVE | `—` | I03 |
| `test/comm-owner.test.js` | REMOVE | `—` | I03 |
| `test/config.test.js` | REMOVE | `—` | I03 |
| `test/design-bootstrap-project.test.js` | REMOVE | `—` | I03 |
| `test/design-helpers.js` | REMOVE | `—` | I03 |
| `test/design-load.test.js` | REMOVE | `—` | I03 |
| `test/design-orchestrator.test.js` | REMOVE | `—` | I03 |
| `test/design-registry.test.js` | REMOVE | `—` | I03 |
| `test/design-resume.test.js` | REMOVE | `—` | I03 |
| `test/docs-structure.test.js` | EXTRACT_KNOWLEDGE | `docs structure tests` | F04 |
| `test/external.test.js` | REMOVE | `—` | I03 |
| `test/fixtures/orchestrator/project/artifacts/T-001.md` | REMOVE | `—` | I03 |
| `test/fixtures/orchestrator/project/artifacts/T-002.md` | REMOVE | `—` | I03 |
| `test/fixtures/orchestrator/project/artifacts/T-003.md` | REMOVE | `—` | I03 |
| `test/fixtures/orchestrator/project/handoffs/T-001.yaml` | REMOVE | `—` | I03 |
| `test/fixtures/orchestrator/project/handoffs/T-002.yaml` | REMOVE | `—` | I03 |
| `test/fixtures/orchestrator/project/handoffs/T-003.yaml` | REMOVE | `—` | I03 |
| `test/fixtures/orchestrator/project/library/agents/orchestrator.md` | REMOVE | `—` | I03 |
| `test/fixtures/orchestrator/project/library/skills/develop/SKILL.md` | REMOVE | `—` | I03 |
| `test/fixtures/orchestrator/project/library/skills/release-prep/SKILL.md` | REMOVE | `—` | I03 |
| `test/fixtures/orchestrator/project/library/skills/route/SKILL.md` | REMOVE | `—` | I03 |
| `test/fixtures/orchestrator/project/plan.json` | REMOVE | `—` | I03 |
| `test/fixtures/orchestrator/project/skills-lock.json` | REMOVE | `—` | I03 |
| `test/guide.test.js` | REMOVE | `—` | I03 |
| `test/helpers/comm.js` | REMOVE | `—` | I03 |
| `test/helpers/orchestrator.js` | REMOVE | `—` | I03 |
| `test/init-config.test.js` | REMOVE | `—` | I03 |
| `test/library-install.test.js` | REMOVE | `—` | I03 |
| `test/library.test.js` | EXTRACT_KNOWLEDGE | `skill frontmatter/structure tests` | F04 |
| `test/orchestrator-boot.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-commands.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-conformance.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-core.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-drift.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-helpers.js` | REMOVE | `—` | I03 |
| `test/orchestrator-lease.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-plan-inbox.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-plan.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-policy.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-resume.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-simulation.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-t1-crash.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-t2-replay.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-t3-drift.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-t4-drift.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-t5-lease.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-t6-escalation.test.js` | REMOVE | `—` | I03 |
| `test/orchestrator-t7-torn-write.test.js` | REMOVE | `—` | I03 |
| `test/pinned-source.test.js` | REMOVE | `—` | I03 |
| `test/plan-inbox.test.js` | REMOVE | `—` | I03 |
| `test/publishing.test.js` | REMOVE | `—` | I03 |
| `test/reconcile-determinism.test.js` | REMOVE | `—` | I03 |
| `test/reconcile-extended.test.js` | REMOVE | `—` | I03 |
| `test/reconcile-triggers.test.js` | REMOVE | `—` | I03 |
| `test/records.test.js` | REMOVE | `—` | I03 |
| `test/release.test.js` | REMOVE | `—` | I03 |
| `test/restrictions.test.js` | REMOVE | `—` | I03 |
| `test/rollback.test.js` | REMOVE | `—` | I03 |
| `test/sandbox.test.js` | REMOVE | `—` | I03 |
| `test/security.test.js` | EXTRACT_KNOWLEDGE | `external coverage tests` | F04 |
| `test/skill-inventory.test.js` | EXTRACT_KNOWLEDGE | `catalog relationship tests` | F04 |
| `test/sync-agents.test.js` | REMOVE | `—` | I03 |
| `test/targets.test.js` | REMOVE | `—` | I03 |
| `test/types/consumer.ts` | REMOVE | `—` | I03 |
| `tsconfig.build.json` | REMOVE | `—` | I03 |
| `tsconfig.json` | REMOVE | `—` | I03 |
| `tsconfig.types.json` | REMOVE | `—` | I03 |

## Readiness rationale

- **Promoted to ready (33 legacy sources → 32 targets):** `db-migrate`, `db-perf`, `decision-record`, `dependency-upgrade`, `deploy-verify`, `docs-maintenance`, `document`, `env-doctor`, `handoff`, `incident-response`, `perf-budget`, `refactor-safely`, `release-prep`, `research`, `review`, `rollback`, `security-audit`, `skill-author`, `frontend`, `a11y`, `nextjs`, `nestjs`, `auth`, `load-test`, `observability`, `ci`, `infra`, `email`, `i18n` and `stack-detect`. These contained specific, reusable workflows. Their runtime-specific finish blocks, agent names and `.junamis/` paths were removed or replaced with provider-independent guidance. The `load-test` and `observability` sources were expanded into the ready `testing-load` and `observability` skills by the testing and observability batch; `ci` and `infra` were expanded into the ready `devops-ci-cd` and `devops-infrastructure` skills by the infrastructure foundation batch; `db-perf` was expanded into the ready `database-performance` skill by the platform capabilities batch; `email` and `i18n` were expanded into the ready `email` family and `frontend-internationalization` by the frameworks, languages and frontend batch; `stack-detect` was expanded into the ready `project-discovery-stack-detection` by the foundation, networking and edge batch; `mobile` was expanded into the ready `mobile` family by the mobile platforms batch; `payments` and `realtime` were expanded into the ready `payments` and `realtime` families by the AI, payments, realtime and messaging batch.
- **Retained as planned knowledge (1 source):** `search`. These were short outlines, runtime-coupled, or too thin to be production-ready without substantial authoring. Their specific guidance is preserved in the family/capability plans rather than presented as finished skills.
- **Retired (3):** `route`, `route-external` and `agent-permissions` were runtime routing, adapter and permission mechanisms with no portable engineering successor. They remain available at `v1.2.0`.
- **Reused identifiers (9):** `frontend`, `nextjs`, `nestjs`, `mobile`, `observability`, `payments`, `email`, `search` and `realtime` are family entry points now. Their old runtime content is retired; their portable guidance is in the family and child skills or plans.

No existing usable skill was downgraded merely to meet a count. The initial 25 ready skills were the approved seed; the current ready count is generated in `docs/skill-coverage.md` as planned capabilities are implemented and reviewed.

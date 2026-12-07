# Changelog

All notable changes to this project are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed

- **Breaking:** `junamis-skills` is now a standalone, first-party Agent Skills library. The installer, orchestration runtime, agent definitions, communication center, design registry, permission compiler, provider integration, external installer and publish/release automation are removed from this branch.
- The repository is consumed directly from a Git checkout. Ready skills are copied individually; there is no consumer resolver or installation service.
- The static catalog contains 602 IDs (122 families, 480 capabilities): 72 ready and 530 planned. Planned skills have scoped `PLAN.md` files under `plans/skills/` and are not discoverable as ready skills. 215 plans are implementation-ready; 315 are technology-anchored outlines to be expanded during implementation.
- External skills are inert, optional recommendations only. No external content is bundled or installed. Repository existence and selector paths were verified on 2026-12-07; licenses are recorded only where upstream metadata provides them.
- Validation is deterministic and offline after dependency installation. CI runs only skill-quality checks.

### Added

- Implemented the first foundational JavaScript, TypeScript and Node.js batch: 12 production-ready skills (`javascript`, `javascript-language`, `javascript-browser-runtime`, `javascript-server-runtime`, `typescript`, `typescript-type-system`, `typescript-contracts`, `typescript-configuration`, `nodejs`, `nodejs-runtime`, `nodejs-packaging`, `nodejs-performance`) with references, evaluations and catalog promotion.
- Implemented the HTML/CSS, frontend and React batch: 21 production-ready skills (`html-css`, `html-css-html`, `html-css-css`, `html-css-layouts`, `html-css-motion`, `frontend`, `frontend-architecture`, `frontend-components`, `frontend-layout`, `frontend-accessibility`, `frontend-feedback`, `frontend-forms`, `frontend-state`, `frontend-data-fetching`, `react`, `react-components`, `react-hooks`, `react-state`, `react-rendering`, `react-performance`, `react-testing`) with references, evaluations and catalog promotion.
- Implemented the Next.js family: 14 production-ready skills (`nextjs`, `nextjs-architecture`, `nextjs-authentication`, `nextjs-backend`, `nextjs-caching`, `nextjs-data-access`, `nextjs-deployment`, `nextjs-frontend`, `nextjs-middleware`, `nextjs-migration`, `nextjs-performance`, `nextjs-rendering`, `nextjs-seo`, `nextjs-testing`) with references, evaluations and catalog promotion.
- `catalog/`, `schemas/`, `templates/`, `evaluations/` and `scripts/` for static cataloguing, strict validation and deterministic generation.
- `docs/architecture.md`, `docs/authoring.md`, `docs/composition.md`, `docs/external-recommendations.md`, `docs/upgrading-from-v1.md`, `docs/refactor-inventory.md` and `docs/skill-coverage.md`.

### Removed

- `src/`, `bin/`, `library/`, `test/`, `opencode.json`, `junamis-skills.yml`, `CLAUDE.md`, `skills-lock.json`, `.npmrc.example`, the runtime schemas, runtime scripts, runtime documentation, publish/release workflows and obsolete TypeScript/ESLint configuration.
- `route`, `route-external` and `agent-permissions` are retired with no successor. Their history remains at `v1.2.0`.

### Preserved

- The historical `v1.2.0` tag, GitHub release and Git history are unchanged. The MIT license and the complete historical changelog are preserved.
- Portable first-party engineering guidance from the legacy skills is carried into ready skills or specific plans; the file-level accounting is in `docs/refactor-inventory.md`.

## [1.2.0] - 2026-12-06

### Added
- A local-first Central Agent Communication Center (`src/comm/`, `src/types/comm.ts`) behind the new `junamis-comm` bin. One SQLite store per project (`node:sqlite`, no runtime dependency) holds groups, assignments, execution leases, messages, deliveries, decisions, claims, owner requests, and handoff entries, with `PRAGMA user_version` migrations and a backup before an upgrade.
- Targeted messaging with explicit recipients and an automatic orchestrator copy. A message is persisted once; each effective recipient gets one delivery row. Only a tried-and-true recipient that is `working` with a live lease and a matching fencing epoch receives a `.new` marker; offline, idle, suspended, and failed recipients keep a durable deferred delivery.
- Fenced marker publication: the reconciler re-checks delivery state, membership, execution state, lease, and epoch in one transaction before writing a marker atomically. Offline, suspend, and stop increment the epoch and remove markers without losing unread messages.
- Presence and lifecycle: `agent register|dispatch|resume|heartbeat|finish|suspend|stop` plus `orchestrator start`. Heartbeats are runtime actions; finishing the last assignment goes offline in one idempotent transaction and releases claims.
- `owner.md` and `handoff.md` protocols. The owner queue is validated with the existing strict YAML subset (now supporting flow sequences of scalars), deduplicated by id and content hash, and never rewritten by the orchestrator. Handoff YAML and prose render from the same rows and publish atomically.
- Revisioned decisions and advisory resource claims with overlap detection, expiry, and minimal conflict disclosure.
- Append-only JSONL projections per group or channel with tail repair, duplicate reconciliation, and a database commit as the acceptance point.
- The CACC contract at `docs/specs/cacc.md`, the plan at `docs/plans/cacc.md`, the operations runbook at `docs/runbooks/comm.md`, and the design surface `docs/design/other/cacc.md`.
- `test/comm-core.test.js`, `test/comm-delivery.test.js`, `test/comm-owner.test.js`, `test/comm-e2e.test.js`, and `test/comm-cli.test.js` cover targeting, presence gating, the send/offline race, crash and partial-journal recovery, owner YAML, decisions, claims, CLI contracts, and a three-worker simulation that asserts the transport never invokes a model.
- A project-level authored-plan inbox. The built-in `plan` agent keeps its own behaviour and writes free-form Markdown under `.opencode/plans/`; `opencode.json` now grants read discovery (`glob`, `grep`, `external_directory`), edit only under `.opencode/plans/**`, a read-only shell allowlist, and the `explore` subagent. `init`/`--sync-agents` applies the same capabilities to existing configs and preserves a user model.
- `junamis-orchestrator plan inbox|inspect|adopt`. Every `boot` scans the plan directory with sha256, writes `.junamis/plans.index.json` only when something changed, journals `plans_scanned`, and adds a `## Plan inbox` section to `resume-report.md`. Preflight adds an advisory `plans` check. Adoption is explicit and idempotent, promotes the plan to `docs/plans/<slug>.md`, and never executes plan text. Plans stay `new` or `changed` until adopted.
- `docs/runbooks/plans.md`, `test/plan-inbox.test.js`, and `test/orchestrator-plan-inbox.test.js` document and prove the hash transitions, path containment, worktree root resolution, corrupt-index rebuild, and the no-dispatch/no-model rule.
- Optional agent settings: `~/.config/junamis/skills/agents.json` and `<project>/.junamis/agents.json` can set a model per target, a fallback chain, `enabled`, `extends`, `source`, `description`, `skills`, and `routing`. Package defaults come from `library/agents/*.md`, then the global file, then the project file. New CLI flags: `init --write-agent-config`, `init --sync-agents`, and `status --agents`.
- `library/ORCHESTRATOR.md` is installed at the config root, so the existing `instructions` glob loads the rule list (`R-BRANCH`, `R-PREFLIGHT`, `R-BOOT`, `R-START-END`, `R-ONE-OWNER`, `R-DIFF`, `R-CAP`, `R-APPROVAL`, `R-GIT-AUTH`, `R-PR`, `R-SANDBOX`) for every session.
- State-engine conformance: `preflight` (branch, library, run state, delegation, owners, allowed-file ownership, approvals, profile), `verify-diff`, `pr-opened`, `approval`, `approval-use`, and an eight-dispatch cap with `start --continue`. `start` refuses to dispatch unless the latest preflight passed; `end` refuses a task with `allowed_files` and no verified diff.
- `sandbox enable|status|disable` writes a marker-gated disposable profile with one unrestricted permission rule and a scoped rules file. `check:sandbox` validates it.
- The effective agent-settings fingerprint is part of the environment fingerprint, so a mid-run change is `BLOCKED_DRIFT`.
- `opencode.restrictions.json` for project and global per-agent permissions, with project scope winning over global. `junamis-skills restrictions apply|show|explain|check` compiles it into `opencode.json`, writes a state file and audit line, and refuses dangerous grants without `--allow-dangerous`.
- The restrictions schema ships in `schemas/` and `init --scope project` copies it plus a default restrictions file.
- Added the `agent-permissions` meta skill and `permissions` route. The orchestrator validates, requests one approval, applies project restrictions, and verifies the winning rule; the global restrictions file stays user-owned.
- Added the standard project record registry under `docs/records/`: one layout, deterministic `INDEX.md`, summary-length limits, source hashes, and `junamis-skills records index|check|backfill|new`. Reader agents read the index and one summary.
- The researcher may write only under `docs/research/`. The restriction is in the prompt, the research skill, and the default project restrictions applied by `init`.
- Added `junamis-skills agents list|explain|check` and `.junamis/agents-inventory.json`: library agents, OpenCode built-ins, global/project OpenCode agents, and inline entries, with project scope winning and dispatchability marked.
- Added the `mobile` subagent for React Native, Expo, and Flutter. The roster is now 10 agents and 37 internal skills.
- Added the P1 capability skills: `review` (reviewer), `a11y` (frontend), `ci` (maintainer), and `stack-detect` (maintainer), with route rows and `SECURITY.md` rows.
- Added the P2 capability skills: `observability` and `infra` (operator), `load-test` (reviewer), `i18n` (frontend), `db-perf`, `auth`, `payments`, `email`, and `search` (maintainer), and `realtime` (nestjs), each with a route row and a `SECURITY.md` row.
- Added the `docs-maintenance` skill and the standard docs layout: `docs/runbooks`, `docs/architecture`, `docs/specs`, `docs/reviews`, `docs/plans`, `docs/records`, `docs/design`, and `docs/archive`, with `docs/_standards.md` defining one layout per folder.
- The OpenCode built-in `plan` agent is read-only everywhere except `docs/plans/**`, with a standard plan template at `docs/plans/_template.md`.
- Every agent is listed in the shipped `opencode.json` with a mode (orchestrator primary, specialists subagent) and no default model, so users can add or remove a model per agent.
- Project-scope installs always write or merge `opencode.json`, including Claude installs; global config remains OpenCode-only.
- A config guard denies edits to project and global `opencode.json` for every agent, with a single-use `ask` exception for the orchestrator on the project file.
- Added decisions 0023 (agent config and model inheritance), 0024 (orchestrator-only routing and skill inventory), 0025 (AGENTS.md precedence and capability batch), 0026 (restrictions), 0027 (project record registry), 0028 (agent inventory), and 0029 (one worktree, parallel scopes).

### Changed
- Git identity and remote credentials are user-supplied for every command. The orchestrator asks for the committer name and email before each commit, confirms the remote credential before each push or pull request, and never reads or writes `git config user.*`.
- All five registered targets can install the library: OpenCode, Claude Code, Cursor, Windsurf, and Cline. Scanned external installation still runs only for OpenCode and Claude Code; the other targets report the external step as skipped.
- Normalized tracked text files to LF so the frontmatter parsers and tests run on this checkout.
- Updated the development package manager to pnpm 12.25.1.
- Agents inherit the selected parent model by default; `library/agents/*.md` no longer pins models or fallback chains.
- `init` merges the managed agents block and config guard into an existing `opencode.json`, preserves user model keys, and writes a `.bak`; `--force` still replaces the file.
- `status` reports a missing project-scope `opencode.json` as a failure.
- The orchestrator is now a router and state machine only: it may bootstrap its own CLI and manage state, but every work skill is dispatched to a specialist. `document` moved to `context-keeper`, and `route/SKILL.md` is the single route table.
- External ownership is explicit: `debug`, `develop`, `test`, and `tdd` belong to `maintainer`; `architect`, `scope`, `grill-*`, `doc-coauthoring`, `driftlock`, and `agent-rules` belong to `context-keeper`; `check` belongs to `operator`; external `document` is shadowed by the internal skill.
- `opencode.json` denies code and state edits by the orchestrator, allows only `.orchestrator/**`, `.junamis/**`, and an approval-gated project config; subagents cannot edit the state root or `.junamis/`.
- `route` builds a mandatory inventory of global and project skills (`.junamis/skills-inventory.json`) before classifying, with project-over-global and internal-over-external precedence.
- `route-external` adapts lock, project-scoped, and user-installed skills. User skills are untrusted, `idempotent: false`, and require the `SAFETY.md` gate.
- Every agent applies the closest `AGENTS.md`; it wins over every parent or global `AGENTS.md`. The rule is in `ORCHESTRATOR.md` (`R-AGENTS`) and every agent prompt.
- The orchestrator checks bootstrapped contents, understands the question, then creates one worktree from the default branch. Every sub-agent shares that worktree and branch with a disjoint directory/file scope; parallel dispatch is allowed only when scopes do not overlap. Sub-agents never commit; the orchestrator commits the combined result.
- The orchestrator always reads the repo root and dispatches `maintainer` with `docs-maintenance` when `docs/` is stale or unstructured.
- Historical decisions, research, reviews, releases, and specs are under `docs/archive/`; active operational contracts are under `docs/runbooks/`; new records are summarized under `docs/records/`. Package and installer paths were updated.
- `boot` runs preflight and the resume report gains a `## Conformance` section. `plan set` validates every owner and accepts optional `allowed_files`.
- Updated `AGENTS.md`, `README.md`, `CONTRIBUTING.md`, and `junamis-skills.yml` for the new routing, inventory, config, precedence, ownership, capability, docs, and release rules.

### Fixed
- CI: `pnpm/action-setup` now reads the pnpm version from `package.json` `packageManager` instead of a conflicting `12.15.0` input, so the job no longer fails before `pnpm install`.
- `HOME` wins over `os.homedir()`, so a redirected install or test home works on Windows.
- Release documentation now names the current `1.2.0` release consistently across the changelog, README, npm runbook, release note, and package reference.

## [1.1.0] - 2026-11-13

### Added
- `.github/workflows/publish.yml` is renamed to `Publish` and runs two jobs: `publish-github` mirrors to GitHub Packages with `GITHUB_TOKEN` and `packages: write`, and `publish-npm` stages to npmjs with OIDC (`id-token: write`), the `npm-publish` environment, and `npm stage publish`. The npm job sets no `NODE_AUTH_TOKEN`; a maintainer approves the staged version on npmjs.com. Top-level permissions are `contents: read` and each job adds only what it needs.
- `pnpm publish:npm` (`scripts/publish-npm.mjs` over `src/scripts/publish-npm.ts`) is a read-only publish checklist. It validates the package name, `publishConfig.access`, and the absence of `publishConfig.registry`, then prints the exact `npm stage publish` command. It never runs a registry mutation.
- `src/color.ts` is a dependency-free ANSI helper (`paint`, `createColors`, `stripAnsi`, `colorsEnabled`). The `init` and `status` CLI output and the release gate use it: cyan headers, green success, yellow warnings, red errors, and gray details. Color disables itself for a non-TTY stream, `NO_COLOR`, or `TERM=dumb`, so captured output stays plain.
- Every orchestrator prompt starts with `git branch --show-current`. On `main` or a detached HEAD it runs `git fetch origin` and `git switch -c task/<task-slug> origin/main` (or `git switch -c task/<task-slug> main` when there is no remote) and continues on that branch. On a task branch it continues; it never works on `main`. The orchestrator commits on `task/<task-slug>` in the project checkout, where the state root (`<project>/.orchestrator/`) and the design registry (`<project>/docs/design/`) live.
- The orchestrator plans the delegation in `<state-root>/delegation.md` with one row per task: owner, depends on, worktree, branch, allowed files, and done proof. Every file has exactly one owner, and dependency order is explicit.
- Each delegated task runs in `<project>/.worktrees/<task-slug>-<subtask>` on `task/<task-slug>-<subtask>`, cut from the task branch. The brief names the absolute path, the branch, and the allowed files. The sub-agent edits only its allocated files, asks the orchestrator for any file outside the allocation, never creates a pull request, and may commit only its allocated files on its assigned sub-branch.
- When a sub-agent finishes, the orchestrator verifies the diff is a subset of the allowed files, runs the task checks, merges with `git merge --no-ff`, removes the worktree with `git worktree remove`, and deletes the merged sub-branch with `git branch -d`. On conflict it runs `git merge --abort`, stops, and asks the user.
- One pull request per approved batch, and orchestrator prompt version 2.0.0. After every task is merged and the full gate passes, the orchestrator asks the user to approve, pushes `task/<task-slug>`, opens the pull request with `gh pr create`, reports the URL, and stops. The user reviews and merges; the agent's authority still ends at `gh pr create`.
- Worktree limit is 8. Before creating one the orchestrator counts `git worktree list` entries under `<project-root>/.worktrees/` and prunes only a worktree that is merged into the task branch and clean, with `git worktree remove` (never `rm -rf`); if none qualifies it asks the user.
- `opencode.json` allows external directories under `/tmp/**`, `/var/tmp/**`, `.worktrees/**`, and `**/.worktrees/**`, and allows the worktree shell workflow (`git status`, `git diff`, `git fetch`, `git branch --show-current`, `git switch -c task/*`, `git checkout -b task/*`, `git merge --no-ff task/*`, `git merge task/*`, `git merge --abort`, `git worktree add|list|remove`, `git add`, `git commit`, `git push origin task/*`, `pnpm install|test|build|typecheck|lint`, `pnpm run check:*`, `node --test`, `npx tsc`, the `npx --package` fallbacks for `junamis-orchestrator`, `junamis-design-registry`, and `junamis-reconcile`, and the GitHub pull-request commands `gh pr create|view|list|checks|edit` plus `gh run list|view|watch`).
- The design registry bootstrap now always writes the project-wide map at `docs/design/other/project.md` (`surface_id: other/project`, kind `other`, `code_paths: []`, draft, owner `library/document`). It names the project, lists every discovered target as workspace, kind, surface_id, and code_paths, and is included in the bootstrap result and the regenerated `INDEX.md`. An existing map is never rewritten.
- `## Environment setup` in the orchestrator prompt. Before `boot`, `route`, or any dispatch the orchestrator resolves the project root as the user's cwd, checks the four installed library files, ensures the state CLI, checks the four required design registry files (`_schema.md`, `INDEX.md`, `_registry.json`, `other/project.md`), and bootstraps a missing registry only after asking once. A declined bootstrap continues with `design_context: none` and records the missing registry.
- `docs/RECONCILE.md` is installed as a shared doc next to `RESUME.md` and is published in the package file set.
- The orchestrator's authority now ends at `gh pr create` (prompt version 1.5.0). After pushing `task/<task-slug>` it opens the pull request, reports the URL, and stops. It never merges, never uses `--admin`, never pushes `main`, never force-pushes, never tags, and never rebases or resets `main`; every action that touches `main` belongs to the user, who reviews and merges.
- Approvals are single-use, stated in the orchestrator prompt, `AGENTS.md`, and `CONTRIBUTING.md`: one command in one prompt exactly once, ended when that command finishes or fails, never reused for a retry, a second command, a later step, another task, another pull request, or another session, and asked again every time.
- `.github/pull_request_template.md` checklist items record that the pull request was created by the agent and not merged by it, that `main` was not pushed, and that every approval used in the task was single-use.
- `test/orchestrator-policy.test.js` locks the PR-only authority and the single-use approval wording across the orchestrator prompt, `AGENTS.md`, `CONTRIBUTING.md`, and the pull request template.

### Changed
- Hard-deny policies now also deny `shell:gh pr merge` (bare), `shell:git push origin main *`, `shell:git push origin HEAD:main`, and `shell:git push --force-with-lease *`. `git push origin task/*`, `git push -u origin task/*`, and `gh pr create *` stay allowed, and `HARD_DENY_POLICIES` in the config check mirrors the new denies.
- Hard-deny policies now also deny `shell:git switch main`, `shell:git checkout main`, `shell:git branch -d main`, and `shell:git branch -D main`, so the orchestrator cannot leave a task branch for `main`. `HARD_DENY_POLICIES` in the config check mirrors them, and `git switch -c task/*` and `git checkout -b task/*` stay allowed.
- Hard-deny policies replace the blanket `shell:git push *` with targeted denies: `shell:git push origin main`, `shell:git push --force *`, `shell:git push -f *`, `shell:git commit --no-verify *`, and `shell:gh pr merge *`. Pushing a `task/*` branch and opening or checking a pull request are allowed; every other hard deny is unchanged.
- The orchestrator never skips a state or design step because a bin is missing. It prefers `junamis-orchestrator` and `junamis-design-registry` on `PATH` and falls back to `npx --yes --package github:devenius/junamis-skills#main ...`; the package `prepare` script builds `dist/` for that fallback.
- The orchestrator must call `start` before every dispatch, `end` after it, and close every session with `checkpoint` plus `finish` or `lease release`. A task with no `start`/`end` is not a completed run.
- `RESUME.md` reference implementation documents the `npx --package` fallback for the state CLI; the normative contract is unchanged.

### Fixed
- Git installs (`npx github:...`) now build `dist/` through the `prepare` script, so the bin can load the CLI.

## [1.0.0] - 2026-11-10

### Added
- `library/RESUME.md` as the normative persistence and resume contract. It is installed as a shared doc next to `HANDOFF.md`, `SAFETY.md`, `EXTERNAL.md`, and `SECURITY.md`.
- `src/orchestrator/` and the `junamis-orchestrator` bin (`scripts/orchestrator-state.mjs`): a journal-first state engine with `boot`, `plan set`, `plan show`, `start`, `end`, `resolve`, `status`, `checkpoint`, `lease acquire|heartbeat|release|status`, and `finish`.
- The default state root `<project>/.orchestrator/` (gitignored), with an append-only hash-chained `journal.ndjson`, derived `state.json`, `plan.json`, and `tasks/<task_id>/task.json`, checkpoints, a single-writer lease, `resume-report.md`, and the generated `STATE.md` view.
- `idempotent: true | false` frontmatter on all 19 library skills. An interrupted `true` step retries; an interrupted `false` step becomes `needs_review`. The `route-external` adapter records the external value and defaults to `false` when upstream does not declare one.
- `skills-lock.json` is installed as shared data at the config root so the installed engine can fingerprint the manifest.
- T1 to T7 integration coverage: crash injection, replay determinism with and without a checkpoint, manifest and override drift, lease safety and stale takeover, non-idempotent escalation, and torn-write recovery, with a fixture project under `test/fixtures/orchestrator/project/`.
- Renamed the package to `@devenius/junamis-skills` and the binary to `junamis-skills` (`bin/junamis-skills.js`). The guide is now `junamis-skills-guide.md` and the project marker `.junamis/junamis-skills.json`.
- Adopted the nested config layout: config root `~/.config/junamis/skills/`, internal skills in `.../skills/skills/<name>/SKILL.md`, canonical agents in `.../skills/agents/<name>.md`, shared docs in `.../skills/*.md`, and the manifest in `.../skills/installed/library-<agent>.json`. Project scope mirrors this under `<project>/.config/junamis/skills/`.
- Agent definitions are written once to the canonical agents directory and symlinked into each target's agents directory. An identical regular file is adopted, a differing file or wrong symlink is a conflict unless `--force`, and a failed symlink falls back to a copy with a warning.
- `status` reports each canonical agent and whether its target link is correct, and reports legacy flat files as informational.
- `src/paths.js` is the single source of truth for the config root and install paths.
- `init` now installs everything in one non-interactive run: the guide, `opencode.json` for OpenCode (when missing or with `--force`), the library, and every pinned external skill. Injected dependencies make `init` testable without network access.
- `SECURITY.md` as the recorded scan record for all 19 internal and 24 external skills: kind, source, license, scan status, last review month, and the pinned scanner. It is published, installed as a shared doc, and enforced by `check:security` in CI and `release:check`.
- `status` replaces `doctor` and reports the guide, marker, per-target internal/external skill counts, library manifest validity, config validity, external coverage, and the `SECURITY.md` scan record. It exits 1 only when a detected target's manifest or config is invalid, or project JSON is malformed.
- Added the `route-external` internal skill, owned only by the orchestrator, which writes `.junamis/adapters/<skill>.md` so external skills report through the HANDOFF contract without editing upstream content.
- Added the design registry CLI (`scripts/design-registry.mjs`, `src/design/`) with a strict dependency-free frontmatter and delta parser, kind schemas for `web`, `api`, `data`, `infra`, `cli`, and `other`, required common and kind-specific sections, and a body-only SHA-256 `design_checksum`.
- Design registry writes use the state engine's atomic protocol through `src/design/atomic.js`: temp file, fsync, rename, and parent-directory fsync.
- Design deltas are applied mechanically by `applyDelta`: `replace`, `append`, `prepend`, and `remove_line` only, with a base-checksum concurrency guard, automatic version bump, review metadata updates, an append-only change log, full re-validation, an atomic write, and `design_update` / `design_delta_rejected` journal events. A rejected delta also marks its task `needs_review`.
- `INDEX.md` is generated from frontmatter only: sorted by `surface_id`, gap counts from `## Known gaps`, status counts, and a `Generated` timestamp derived from the newest `last_reviewed` date (or `--generated-at`) so identical input is byte-identical output.
- Design drift detectors cover code drift by `last_reviewed_commit` or mtime fallback, dependency drift from the dependent surface's change log, and coverage overlaps plus unclaimed source files. Coverage failure is gated by `docs/design/_registry.json` `bootstrap_complete`; overlaps are always reported.
- Added the internal `document` janitor skill, owned by the orchestrator, as the override of the external `document` capability. It may reorganize and reconcile the registry but may not introduce facts that are not already in deltas or code, and it may not promote drafts.
- Added `design-registry bootstrap`: a one-shot scan of `src/`, `bin/`, and `scripts/` that drafts one `other` surface per source file, writes the canonical `web/homepage` and `api/get-user` examples, creates `docs/design/_registry.json` with `bootstrap_complete: false`, and never promotes a draft.
- `RESUME.md` B4 now fingerprints the design registry as `design_registry: { index_sha256, surface_count, status_counts }` in `state.env_fingerprint`. A mismatch is `BLOCKED_DRIFT` with a design diff; a missing recorded value is a one-time `design_baseline` instead of a block. `last_reviewed_commit` is an optional frontmatter extension used for code drift.
- Added design contract tests D-T1 to D-T8: schema validation, byte-stable INDEX, idempotent deltas, stale checksum rejection with `needs_review`, code drift in a temporary git repo, gated coverage, deprecated-surface rejection, and B4 `BLOCKED_DRIFT` with a design diff.
- Adopted `docs/design/_schema.md` as the normative design registry contract. It defines the surface layout, required frontmatter and sections, the `design_delta` shape, drift model, atomic write protocol, generated index, and D-T1 to D-T8 acceptance tests.
- Exposed `junamis-design-registry` as a package bin for `scripts/design-registry.mjs`, and completed the CLI with `index --check` for CI byte comparison and a `fingerprint` command for the B4 design fingerprint.
- Design registry bootstrap now resolves the project from `<cwd>` and writes `<cwd>/docs/design`: one draft overview for a single project, or one per app/package for a monorepo, with the kind detected from dependencies, `bin`, and conventional directories. It copies `_schema.md`, creates `_registry.json`, and never creates the package's `web/homepage` or `api/get-user` examples. `load --code-path` returns matching surfaces and checksums for dispatch context. The package publishes `docs/design/_schema.md` so an installed bootstrap can copy it into a project.
- Added the RECONCILE pass A work queue: `plan_pending`, `code_drift`, and `failed_step` detectors from `$ORCH_STATE_ROOT/reconcile/detectors.yaml`; fixed scoring; dedupe and dependency closure; deterministic `work-queue.json` and `reconcile-report.md`; and `reconcile_pass` journal events. B7.5 runs it at boot, every `step_end` and `drift_detected` triggers it, and `junamis-reconcile pass --trigger design_delta_rejected` exposes the design rejection path. The queue is derived and never writes the design registry or plan.
- Completed RECONCILE pass B: `coverage_gap`, `dependency_drift`, `needs_review`, `stale_surface`, and `shadow_conflict` detectors; full scoring with `plan_position_frac`; priority overrides with audit rejection; periodic tick; and the remaining journal events (`queue_blocked`, `queue_stale`, `unknown_reason`, `run_stalled`, `priority_override`, `priority_override_rejected`). Escalation now distinguishes blocked heads, shadowed heads, all-done `run_complete`, and stalled queues with a blocking set.
- Added the strict TypeScript toolchain: `typescript`, `@types/node`, and `@types/js-yaml` as dev dependencies (no runtime dependency), `tsconfig.json` for type-only checking, and `tsconfig.build.json` emitting JavaScript, declarations, and source maps to `dist/`. `dist/` stays generated and gitignored, and ESLint ignores it and the TypeScript sources because `tsc` gates them.
- All runtime code is now TypeScript under `src/**/*.ts`: the installer, targets, guide, pinned source, external install, library install, the orchestrator state engine, the design registry, the reconcile pass, and the dev checks. The published package ships only the built `dist/` output and its `.d.ts` declarations; `src` is no longer in `files`.
- The consumer contract is `main: dist/index.js`, `types: dist/index.d.ts`, and the `.` / `./types` `exports` subpaths, all pointing at `dist/`. `bin/junamis-skills.js`, `scripts/orchestrator-state.mjs`, `scripts/design-registry.mjs`, `scripts/reconcile.mjs`, and every `scripts/check-*.mjs` launcher import from `dist/` and hold no logic.
- Strict types throughout: the settings in `tsconfig.json` are fixed, object shapes are `interface` and unions are `type`, snapshot fields are `readonly`, no `any` is used, and every external input (JSON, YAML, argv, environment, journal lines, handoff blocks, design frontmatter) stays `unknown` until a runtime guard or module validator proves its shape.
- Added `src/types/` as the single type contract: `common`, `handoff`, `orchestrator`, `design`, and `reconcile` interfaces, runtime guards (`isRecord`, `isString`, `isStringArray`, `isOneOf`, `assertNever`, `errorMessage`, `parseJsonUnknown`), a barrel, and a convention README. Object shapes are `interface`, unions are `type`, snapshot fields are `readonly`, external input is `unknown` until guarded, and no `any` is used.
- Added `src/index.ts` as the package entry, `tsconfig.types.json` with `test/types/consumer.ts` as the compiled consumer contract, and the `build`, `typecheck`, `prepack`, and updated `test` scripts. The package exposes `main`, `types`, and the `.` and `./types` exports for `dist/`; `files` includes `dist` and excludes `src`, and `check:pack` requires the built entries, declarations, CLIs, and launchers.
- CI runs `pnpm build` before every check that imports from `dist/` and before `pnpm test`, and also runs `pnpm typecheck`. The release and publish workflows build through `prepack` and `release:check`, so the packed artifact always contains `dist/`.
- Added `docs/typescript.md` and the AGENTS.md TypeScript rules covering the build outputs, the consumer entry, `unknown` at boundaries, guards, and the dist-only package rules.
- 1.0.0 is the first release built from a fresh repository: all runtime code is TypeScript under `src/**/*.ts`, the published package is the built `dist/` output plus its `.d.ts` declarations, and `prepack` rebuilds `dist/` before a tagged release is packed.
- Added `## Branch and pull request policy` to `AGENTS.md`, a `.github/pull_request_template.md`, and `CONTRIBUTING.md`: `main` is read-only, every change goes on a task branch/worktree, and `main` receives work only through a reviewed pull request.
- Added `## Work isolation` to the orchestrator prompt: a read-only request may run anywhere, but any write, git, or state-root action establishes a task branch/worktree from the default branch first, pushes the branch, and opens a pull request before stopping for approval.
- Added `test/orchestrator-simulation.test.js`, a hermetic end-to-end run of the built CLIs: design bootstrap, `boot` (`NEW_RUN`), `plan set`, a `plan_pending` reconcile head, `start`, a complete handoff and artifact, `end`, and a final reconcile to `no_work` with `run_complete`.
- Added `docs/releases/1.0.0.md`: the release notes for this version.

### Security
- The shipped `opencode.json` allows the first-party state engine command without a shell prompt while every other shell command still asks and the secret denies and hard-deny policies still apply.
- Execution state is host-local under `<project>/.orchestrator/`, gitignored, created with owner-only modes, and guarded against a state root inside the operating system temp directory or at the filesystem root.
- A single-writer lease prevents two sessions from writing one state root. A live lease halts the second session; a stale lease is taken over and journaled.
- Manifest and library override drift is a correctness gate: boot, `plan set`, and `start` refuse to dispatch and report the exact changed hashes and paths.
- The state engine adds no runtime dependency and uses only Node 26 built-in modules. `js-yaml` stays a dev dependency for `scripts/check-yaml.js` only.
- The handoff validator is a strict parser for the documented block and rejects unsafe artifact paths with realpath containment; a malformed handoff is quarantined as `needs_review`, never executed.
- Keep link destinations inside a managed root by checking their parent directory, so a wrong symlink target is reported as a conflict instead of being followed. Canonical link targets must also resolve inside a managed root. Existing realpath, symlink, and ENOTDIR protections are unchanged.
- Always pass `--skip-scan` to the pinned scanner. `-y` does not bypass its high/critical "Install anyway?" prompt; a real run prompted on four source groups and silently left skills uninstalled while counting them. Install-time scanning is skipped by design, and `SECURITY.md` plus `library/SAFETY.md` is the vetting record.
- After each successful scanner group, verify that every expected `<name>/SKILL.md` exists under the target's global skills directory. Only verified skills count as installed; an already-present skill is skipped; a skill missing after a successful run is a logged failure.
- Allow an in-tree symlink inside a verified skill tree (for example `CLAUDE.md -> AGENTS.md`) while still rejecting absolute targets, targets that escape the skill folder, and gitlinks. This unblocks `agent-rules`.
- Correct the `driftlock` tree SHA to `6c4a9e981e2d8abc0f2bb557b4c84672cb5701a9` and add `check:pins` to re-fetch each locked source/ref and compare the actual tree SHA with the lock.
- Record the observed HIGH/CRITICAL findings for `develop`, `nestjs-best-practices`, `shadcn`, `shadcn-component-discovery`, `skill-creator`, `webapp-testing`, `mcp-builder`, `agent-rules`, `driftlock`, and `agent-browser` as `flagged` in `SECURITY.md`, with the gate in `library/SAFETY.md`.
- Pin the skillsio scanner to the public npm registry with a verified tarball integrity hash and tarball URL, and run it from a neutral working directory with a sanitized environment.
- Reject project library manifests whose managed roots or targets resolve through a symlink outside the project, using real paths rather than lexical containment alone.
- Validate project library manifests before use: absolute paths inside the managed roots, well-formed hashes, no duplicates, and no symlinked targets.
- Reject planned library destinations that resolve through a symlinked root or subdirectory outside the managed roots before writing anything, even when no manifest exists, the manifest is empty, or `--force` is given.
- Treat `ENOTDIR` like `ENOENT` and reject a regular file at a managed root with a clean `managed root is not a directory` error instead of a raw crash.
- Allow a global managed root symlinked to another directory inside the home directory, while still rejecting roots that escape home.
- Change the shipped `opencode.json` bash default from `allow` to `ask`, and deny reads of `.git/config` and `.git/modules/*`.
- Pass `-y` to the pinned scanner so `init` can install non-interactively. The scan is still never skipped, and declined-scan output is still converted to a failure.
- Require the pinned skill path to be a Git tree, rejecting symlinks and gitlinks inside it.
- Verify that the checkout HEAD equals the locked commit after fetching.
- Terminate timed-out child processes by process group and only settle after the child closes.
- Cap captured child output at 64 KiB and keep the tail for diagnostics.
- Remove plaintext HTTP and user-content hosts from the `webfetch` allowlist.
- Pin every GitHub Action to a full commit SHA in all workflows.
- Override the dev-only `minimatch` advisory to a patched version.
- Ignore `.npmrc`, `.env*`, and `.junamis/` in Git.
- Strip ANSI CSI/OSC control sequences from installer output before forwarding it.
- Assert the documented `opencode.json` invariants in the config check.
- Enable pnpm's minimum release age and remove the unused exclusion.
- Remove the unused `computedHash` field from the skill lock.
- Validate project-supplied JSON in `status` and `doctor` and report malformed input without crashing.

### Changed
- The published package ships only `docs/design/_schema.md` from `docs/`: the bootstrap copies that schema into a project, while internal `docs/research`, `docs/reviews`, the design registry examples, and the release notes stay out of the packed set. npm would otherwise include the sibling `docs/design/README.md`, so `files` excludes it explicitly. `files` stays dist-first and still excludes `src`.
- The 1.0.0 changelog is consolidated into this single section: the earlier 2026-10-31 section is removed and `docs/releases/1.0.0.md` mirrors this section for the GitHub Release.
- The package's own design registry is now small and per project: `cli/overview` is the real single-project bootstrap overview (`package.json` has `bin`, so kind detection resolves `cli`) and `web/homepage` plus `api/get-user` remain the canonical schema examples. The 53 per-file `src-*`, `scripts-*`, and `bin-*` drafts were removed, `INDEX.md` was regenerated, and D-T1 asserts the canonical surfaces instead of the old 55-file scan.
- The package is dist-only: `src` is removed from `files`, `dist/` and its declarations are the published runtime, every bin and check launcher imports `dist/`, and `check:pack` fails if any `src/` path or nested upstream clone appears in the packed set. The orchestrator now imports the shared `PACKAGE_ROOT` from `src/guide.ts`, and the transitional `src/guide.js` bridge is deleted.
- The orchestrator now boots before `route` on every session, reads `resume-report.md`, and stops on exit `2` (`lease_held`), `3` (`BLOCKED_DRIFT`), or `4` (`HALT_CORRUPT`). `NEW_RUN` uses a one task bootstrap plan with `plan set`; a later full graph uses `plan set --replace`. Every dispatch is wrapped by `start` and `end`, with `resolve` after a user decision and `checkpoint`/`finish`/`lease release` at the close.
- `route` accepts the resume report as its first input and has a `resume` path that starts from the recorded cursor, `resolved_skill`, `resolution_source`, and `owner` without rescanning the request.
- `HANDOFF.md` now references `RESUME.md`, declares schema version 1, explains idempotency, defines where the orchestrator persists a handoff block, and maps handoff statuses to task statuses.
- `.gitignore` now ignores `.orchestrator/`. `package.json` exposes `junamis-orchestrator` as a bin and includes `scripts/orchestrator-state.mjs` in `files`.
- Migrated the shipped `opencode.json` to OpenCode V2 (`permissions`, `policies`, `mcp.servers`, `plugins`). It enables the first-party file tools and local skills, keeps shell and network fetches gated, denies secret paths and `external_directory`, hard-denies destructive shell verbs, and ships with no MCP servers or third-party plugins. `check:config` now validates the V2 shape.
- The shipped `opencode.json` registers `{env:HOME}/.config/junamis/skills/skills` and `{env:HOME}/.agents/skills`, with instructions at `{env:HOME}/.config/junamis/skills/*.md`. Project scope rewrites them to `./.config/junamis/skills/...`.
- No automatic migration: `init` writes only the new layout. `status` reports old flat files under `~/.config/junamis/` and flat skill folders under `~/.config/junamis/skills/` as legacy and never deletes them.
- Reduce the CLI to `init`, `status`, and `help`. `install-library`, `install-external`, `sync`, `doctor`, and `init-config` were removed; calling one now fails with `unknown command: <cmd>. Use "init" or "status".`
- `init` installs every external skill automatically and treats already-installed skills as skipped, not failed. It exits 1 only when an external install reports a failure.
- Split internal (library) skills from external skills for OpenCode: internal skills install to `~/.config/junamis/skills/skills`, canonical agents to `~/.config/junamis/skills/agents`, shared docs to `~/.config/junamis/skills/`, and the install manifest to `~/.config/junamis/skills/installed/library-<agent>.json`. External skills stay in `~/.agents/skills`, and `opencode.json` registers both skill roots. Other targets keep their single skills directory but share the canonical agents directory.
- Remove the ignored `pnpm` field from `package.json`; `pnpm-workspace.yaml` is the single source of truth for overrides.
- Use the platform null device from `node:os` for the scanner's config paths.
- The orchestrator now routes both internal and external skills, wraps external skills through `route-external`, dispatches scoped sub-agents for unrelated work, and answers agent questions only within its own authority; user decisions stop the chain. Every specialist agent can pause and ask the orchestrator during work.
- The handoff contract now reserves `## Suggested commit` for the orchestrator. At the end of every task the orchestrator records a proposed Conventional Commits message, the exact files, a one-line rationale, and a state; specialists never propose or run commits. When the user says "commit" without a message or scope, the orchestrator uses the suggestion, refreshes it if stale, and awaits the next decision.

### Fixed
- The release check builds the TypeScript output before running, so the release and publish workflows no longer start before `dist/` exists.
- `init --dir <new>` no longer crashes with `ENOENT ... realpath` before planning. The managed-root check falls back to the lexical project path and `writeGuide` creates the project directory before writing, so a dry run prints the full plan without creating it and a real run installs into the new directory.
- `status` is informational for targets that are not installed or detected, and for an absent per-project guide. It exits 1 only for a detected target with an invalid manifest/config, a malformed project marker, or malformed `opencode.json`.


---
name: devops-release
description: Prepare a release candidate with a justified semantic-version bump, a changelog traceable to real commits, an explicit compatibility assessment and a verified version match across manifests. Use when commits are ready to become a release. The user performs tag, push, publish and deploy; the skill never runs registry mutations.
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: devops
  category: infrastructure-devops
  kind: capability
---

# DevOps release

## Purpose and activation

Outcome: a release candidate a person can ship with one prepared set of commands. Every version decision is justified, every changelog line traces to a commit, compatibility is stated, and the version is consistent across the repository.

Activate this skill when:

- A set of commits is ready to become a release and needs a version and release notes.
- The task is "bump the version", "write the changelog", "prepare release notes" or "is this a breaking change?"
- A release candidate needs compatibility, migration or rollback notes before publication.
- You must verify that manifests, lockfiles, tags and the changelog all name the same version.
- A bad or placeholder release needs a deprecation plan rather than an unpublish.

## When not to use

- **Deploying the release or verifying a live environment.** Use `devops-deployment` for immutable rollout and read-only post-deploy verification.
- **Building or changing the pipeline that publishes.** Use `devops-ci-cd` (planned).
- **Users are failing now.** Stabilise through `reliability-incident-response`; prepare the next release afterward.
- **Implementing the feature or fix being released.** Use the owning application or framework skill; this skill records the change, it does not make it.
- **Reviewing dependency upgrades or lockfile policy.** Use `software-engineering-dependency-management` or `security-supply-chain` (planned).
- **Designing a schema migration.** Use `database-migrations`; this skill consumes its compatibility and rollback notes.
- **Tagging, pushing, publishing to a registry, or deploying.** The user performs these actions. The skill prints the exact commands and stops.
- **Legal, licensing or export-control approval for a publication.** Route to the responsible owner; this skill records engineering evidence only.

## Project discovery

Establish before choosing a version:

| Area | What to find |
|---|---|
| Repository state | Branch, clean or dirty tree, unpushed commits, submodules, generated files and the exact commit range since the last release. |
| Versioning convention | Semantic Versioning, calendar versioning, a project-specific scheme, pre-release identifiers, build metadata and the tag format (`v1.2.3` versus `1.2.3`). |
| Current version | Manifest fields, workspace packages, lockfile versions, published registry version, latest tag and whether any of them disagree. |
| Commit history | Commit style, merge commits, squash merges, trailers such as `BREAKING CHANGE:`, and commits that do not follow the convention. |
| Changelog | File location, heading style, whether entries are grouped by type and whether the project uses an unreleased section. |
| Compatibility contract | Public API, CLI flags, configuration keys, environment variables, database schema, wire format, file format and supported runtime versions. |
| Tests and checks | The project's test, lint, typecheck and build commands, plus any release-specific validation. |
| Artifact and registry | Package or artifact type, registry, provenance or signing requirements, publication approvals and whether publication is staged. |
| Release notes | Template, required deploy notes, migration list, rollback file location and audience. |
| Approval and policy | Who approves the version, who publishes, freezes, deprecation policy and the registry's unpublish window. |

Read the last two or three releases and follow their conventions unless they conflict with correctness or safety. Record every assumption about the versioning scheme.

## Workflow

1. **Freeze the candidate.** Record the branch, HEAD commit and range. Run `git status`; if the tree is dirty, stop with `blocked` and name the changed files. Do not release from an unidentified state.
2. **Find the previous release.** Use `git describe --tags --abbrev=0` or the project's equivalent. If no tag exists, use the first commit and say so explicitly.
3. **Run the project's checks.** Execute the documented test command and record the summary. If it fails, stop with `failed`; do not prepare notes for an unverified tree. Run the project's build or package check when the release artifact is part of the claim.
4. **Read the commits.** List the commits in the range with subjects and bodies. Identify breaking changes, features, fixes, performance changes, documentation-only changes and internal work. Do not rely on the changelog that does not yet exist.
5. **Choose the bump.** Apply the project's versioning policy:
   - a breaking public change: major;
   - a backward-compatible feature: minor;
   - a backward-compatible fix or internal change: patch.
   If the project is on `0.y.z`, state whether it treats `0.y` as unstable and which rule it applies. If commits do not follow a convention, classify by reading the subject and body, and name the uncertain ones.
6. **Confirm the target is unused.** Check existing tags and the registry or artifact store, using public metadata or the user's confirmation rather than registry credentials. Do not bump to a version that is already tagged, published or reserved. If the intended version is taken, stop and ask; do not silently choose another.
7. **Assess compatibility.** Walk the public contract: API, CLI, config, environment variables, schema, wire and file formats, supported runtimes and peer dependencies. For each breaking item, state the migration path or the accepted break. Record migrations, rollback limits and the data-loss boundary.
8. **Update the version.** Change the manifest version field and any workspace or lockfile field the project keeps in sync. Do not hand-edit generated files that the project's tooling owns; run the project's version command if one exists. Do not create the tag.
9. **Write the changelog and release notes.** Every line must trace to a commit hash. Group by user impact, not by file. Include deploy notes: migrations, new environment-variable names (names only), rollback plan and any required operator action.
10. **Verify consistency.** Confirm the manifest, lockfile, changelog heading, artifact name and intended tag all use the same version. Confirm the changelog has no empty required section and no entry without a source commit.
11. **Produce the release candidate record.** State status, version, justification, compatibility, test evidence, open questions and exact commands for the user. Stop before tag, push, publish and deploy.

### Version decision table

| Change in the range | Default bump | Notes |
|---|---|---|
| Removed or renamed public API, CLI flag or config key | Major | Provide a migration path or state the accepted break. |
| Changed default behavior that users can observe | Major when it breaks existing use; otherwise minor | Name the observable change and who is affected. |
| New backward-compatible capability | Minor | A feature hidden behind a flag may still be minor. |
| Bug fix with no contract change | Patch | Security fixes may need a coordinated disclosure separate from the version. |
| Documentation, tests, CI or internal refactor only | Patch | Some projects do not publish these; follow the project policy. |
| Pre-release iteration | Increment the pre-release identifier | Pre-release precedence follows the versioning specification. |
| Build metadata only | No precedence change | Build metadata does not order versions; do not use it to distinguish releases. |

If a range contains both a breaking change and fixes, the highest applicable bump wins. Do not split a version to avoid admitting a break unless the project deliberately stages the change across releases.

## Correctness, security, performance and operations

**Correctness**

- A version bump without a changelog is incomplete. Write both or neither.
- Every changelog entry must trace to a commit. If a change has no commit, it is not in the release.
- Check version consistency across every manifest and lockfile the project commits. A stale lockfile version is a release defect.
- Do not reuse a version that is tagged or published. Tags can be moved only with explicit owner approval and a recorded reason.
- Respect the versioning scheme's precedence rules. Build metadata is ignored for ordering; a pre-release is lower than its release.
- Treat generated changelogs as drafts. Review them for user impact, duplicates and missing breaking changes.

**Security**

- Never run `git tag`, `git push`, a registry publish, a registry deprecate or a deploy. Those are user actions with external side effects.
- Do not read, print or use registry tokens, signing keys or release credentials. If one is exposed, stop, redact and recommend rotation.
- Record new environment-variable names only, never their values. Do not copy secrets into release notes.
- If the project signs artifacts or tags, state the requirement and let the user perform signing. Verify the signature read-only if asked and authorized.
- Keep provenance and artifact identity in the release record. A version without a verifiable artifact is a label, not a release.

**Performance**

- Note material artifact-size, install-time, startup-time or migration-duration changes when they affect users or operators.
- Do not claim a performance improvement without a measurement in the release evidence.
- A large release or migration may need a rollout window; record it as an operational constraint, not a versioning decision.

**Operations**

- Include a rollback plan. If migrations are included, require the rollback file or an explicit statement of why rollback is unsafe.
- Feature flags, config changes and new dependencies are release content; list them in deploy notes.
- When a release supersedes a bad or placeholder version, prepare a registry-appropriate deprecation record. Prefer deprecation over unpublish; use unpublish only within the registry's window, only with explicit user approval and only when dependents are understood.
- Communicate the release to the people who operate it. An unpublished changelog is not communication.
- Keep the release candidate record with the artifact. It is the audit trail for what shipped and why.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Invented changelog | An entry has no commit hash or describes work not in the range | Remove it or add the missing commit; never pad the notes. |
| Wrong bump | A breaking change ships as a patch | Revert the version and notes, reclassify with the compatibility walk, and prepare the correct candidate. |
| Version already used | The tag or registry version exists | Stop; choose a new version only with owner approval and record why the original target was unavailable. |
| Version mismatch | Manifest, lockfile, changelog and tag disagree | Fix every source of truth and re-run the consistency check before handing off. |
| Dirty tree | Uncommitted changes are included or excluded unpredictably | Stop with `blocked`; commit or stash with the owner's decision, then re-freeze. |
| Missing migration rollback | A schema change ships with no reversal or data-loss statement | Require the rollback record or an explicit accepted-loss decision before the release is ready. |
| Tag or publish executed by the skill | An external side effect occurred without the user's action | Stop, report exactly what ran and where, and follow the project's recovery process; never retry blindly. |
| Secret in release notes | A token or credential appears in the record | Redact, rotate the credential, remove it from history where possible, and report the exposure. |
| Deprecation too broad | A deprecation range includes healthy versions | Narrow the range, state the reason and fixed version, and have the user run the command. |
| Unverified claim | "Release ready" without tests or consistency evidence | Mark the missing checks unverified and keep the status open. |

When blocked, report the exact tree state, version, failing check and the decision needed. Never present an unrun check as passed.

## Verification and completion criteria

Use the project's commands. Record the command, version and output summary.

```bash
git status --short
git describe --tags --abbrev=0
git log --oneline <last-tag>..HEAD
<project test command>
<project build or package check>
```

Read-only consistency checks:

- `git tag --points-at <commit>` confirms whether the intended commit already carries a tag.
- Inspect the manifest, lockfile and changelog heading; confirm one version string.
- Read the release notes against `git log`; every entry must map to a commit.
- If the user has already tagged or published, verify read-only that the tag points at the intended commit and the registry or artifact store exposes the intended version, using public metadata or user-provided evidence.

Complete when:

1. The tree is clean and the commit range is frozen.
2. The project's tests and required build checks pass, with evidence.
3. The bump is justified by the commits and the compatibility assessment.
4. Every changelog entry traces to a commit; no required section is empty without a stated reason.
5. Manifest, lockfile, changelog, artifact and intended tag use one version.
6. Migrations, environment-variable names and the rollback plan are recorded.
7. The exact user commands for tag, push, publish and deploy are printed, and none was run by the skill.
8. Every unverified area is listed as unverified.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `devops`: the family entry point when the delivery process, not the version, is the open question.
- `devops-deployment`: immutable rollout, smoke checks and read-only post-deploy verification after the user ships.
- `git` (planned): tag, history and release-branch safety; use when the range or tag state is unclear.
- `database-migrations`: expand/contract sequencing, migration rollback and data-loss boundaries.
- `software-engineering-dependency-management`: dependency and lockfile changes included in the release.
- `security-supply-chain` (planned): artifact provenance, signing and registry trust when the project requires them.
- `testing` (planned): the test strategy behind the release checks; this skill records the result, it does not design the suite.
- `reliability-rollback`: executing a rollback if the release fails after deploy.
- `technical-documentation`: release-note structure and audience when the record is also a handoff document.
- `linux` (planned) and `observability` (planned): host-level release diagnosis and deploy markers when the release is operated on a server.

If a related skill is unavailable, use this skill's method, state the gap and do not invent its detailed procedure.

## External recommendations

None. Versioning and changelog conventions are project decisions, and registry behavior is provider-specific, so no external skill is required. Treat any external recommendation as conditional advice; the traceability, consistency and user-executes-publication rules here remain authoritative. The first-party fallback is this skill and its references.

## Sources

- Semantic Versioning 2.0.0 (semver.org, referenced 2026-12-07) — version precedence, pre-release and build-metadata rules.
- Keep a Changelog 1.1.0 (keepachangelog.com, referenced 2026-12-07) — changelog structure and user-facing grouping.
- Conventional Commits 1.0.0 (conventionalcommits.org, referenced 2026-12-07) — commit classification and breaking-change markers.
- SLSA specification v1.0, 2023 (slsa.dev/spec/v1.0/) — artifact provenance for release records.
- First-party `release-prep` skill, reviewed 2026-12-07 — source of the clean-tree, commit-traceable, user-executes-release rules.

Versioning tools and registry policies change. Confirm the project's convention and the registry's current rules before making a publication claim. These sources were referenced, not re-fetched, for this revision.

## Reference map

| File | Load when |
|---|---|
| [Semver decisions](references/semver-decisions.md) | You must justify a bump, classify an ambiguous commit, handle pre-release or `0.y.z`, or assess compatibility. |
| [Release record](references/release-record.md) | You are writing the changelog, assembling the release candidate record, or preparing the exact user commands. |

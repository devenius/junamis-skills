# Version policy, release tooling and publish order

## When to load this reference

Load this when choosing fixed, independent or linked versions; adding or reviewing Changesets or release-please; deciding what a changeset must contain; defining tag and dist-tag policy; staging a publish or running a prerelease; or planning a publish across packages that depend on each other.

## Policy selection

| Policy | Version relationship | Best fit | Cost |
|---|---|---|---|
| Independent | Each package versions from its own changes | Libraries with external consumers and different release cadences | More version combinations, tags and compatibility decisions |
| Fixed | A group shares one version and moves together | Tightly coupled suite, one compatibility story | A change to one package releases the group |
| Linked | Versions stay aligned but may differ | A family that wants coordinated but not identical bumps | Ambiguous ownership without a written bump rule |

Ask three questions before choosing:

1. Who consumes the package outside the repository, and can they upgrade one package at a time?
2. Does a change to one package force every sibling to be re-released for compatibility?
3. Who owns the version decision and the tag when several packages change together?

Changing policy is a release-contract change. Announce the first affected release and how consumers should read versions after the change.

## What a release tool owns

| Concern | Owner |
|---|---|
| Version number in each manifest | The release tool, one source of truth |
| Changelog entry | The release tool, from changeset text or Conventional Commits |
| Bump propagation to dependents | The version policy and the tool's dependency graph |
| Tag creation | The release tool or the release pipeline, not both |
| Registry publication | A separate publish step with its own identity |
| Deployment | `monorepo-deployment` and `devops-release`; not the version tool |

Do not let Changesets and release-please edit the same manifests. Pick one, or give each an explicit, non-overlapping set of packages.

## Changesets

A changeset is a Markdown file with YAML frontmatter naming packages and bump types, plus a summary for the changelog.

```md
---
"@acme/core": minor
"@acme/ui": patch
---

Add the new token model and update the button to use it.
```

| Command or concept | Meaning |
|---|---|
| `changeset` | Create a changeset interactively |
| `changeset --empty` | Record a change that releases nothing |
| `changeset status --since main` | Check whether changed packages have changesets; can fail CI |
| `changeset version` | Apply bumps, update changelogs and delete consumed changesets |
| `changeset publish` | Publish new versions and create `pkg@X.Y.Z` tags by default |
| `changeset publish --stage` / `--no-stage` | Override `stagedPublishing` for one run |
| `changeset publish --tag <name>` | Publish under a dist-tag other than `latest`; `--otp <code>` supplies a one-time password |
| `changeset pre enter <tag>` / `pre exit` | Enter or leave prerelease mode; versions carry `-<tag>.N` and publish under that dist-tag |
| `changeset git-tag` | Create tags for the current versions without publishing (renamed from `tag` in 3.0) |
| Fixed packages | Configured groups that always share a version |
| Linked packages | Groups whose versions stay aligned but may differ |
| `privatePackages` | Whether private packages are versioned or tagged |
| `publishConfig.directory` | Publish a subdirectory, normalized across managers |

Operational rules:

- Review the version PR like code: versions, changelog text and dependent bumps.
- A missing changeset is not automatically a failed contribution. Choose blocking or non-blocking policy and state it.
- Version tags and registry publication are separate. A tag without a published artifact, or the reverse, is an incomplete release.
- Trusted publishing removes long-lived tokens; scope the identity to the publish job. Do not grant publish authority to build or test jobs.
- The tool creates tags locally in the CLI flow. Pushing tags is a separate remote action the user performs.

Version-specific note: the CLI and `@changesets/*` packages version independently. Read the installed CLI version, not the newest package version, before quoting a command.

### Staged publishing (Changesets 3.1+)

`stagedPublishing: true` in `.changeset/config.json` makes `changeset publish` upload each version to the registry's staging area instead of making it public. `--stage` enables it for one run; `--no-stage` disables a configured value. The default is `false` (Changesets 3.1.0, checked 2026-12-09).

- Staging requires npm >=11.15.0, pnpm >=11.3.0 or Yarn >=4.16.0. Older versions can still publish directly with `--no-stage`.
- Staging is not publishing. A maintainer reviews the staged tarball and approves it; approval is the privileged, human step.
- npm's staged-publishing docs (checked 2026-12-09) require 2FA: `npm stage publish` needs no OTP, but `npm stage approve` does. `--otp` applies to a direct `changeset publish`, not to deferred approval.
- Trusted publishing (OIDC) can stage from CI but cannot approve; approval needs interactive authentication. Configure the trusted publisher as stage-only when CI must never publish directly.
- A staged version occupies the same semver slot as a published one: you cannot publish a version that is already staged.

### Prerelease mode and dist-tags

`changeset pre enter <tag>` writes `.changeset/pre.json`; `changeset version` then produces `X.Y.Z-<tag>.N` versions, and `changeset publish` uses `<tag>` as the dist-tag. `changeset pre exit` records the intent to leave; the next `version` and `publish` produce stable versions on `latest` (Changesets 3.1.0, checked 2026-12-09).

- Prerelease mode applies to the whole repository, not a subset of packages.
- A prerelease is not satisfied by normal ranges, so Changesets bumps dependents that a stable release would leave alone.
- In v3, versioned prerelease changesets move to `.changeset/pre/` and feed the final stable changelog. Edit or delete ones that should not appear before exiting.
- npm forces a `latest` tag on a brand-new package, so a first publish during prerelease still gets `latest` in addition to the prerelease tag.
- Use `publish --tag <name>` for snapshots, and never move `latest` to a prerelease.

### Fixed, independent and publish order

| Group | Effect on versions | Effect on publish |
|---|---|---|
| Fixed | Every package in the group takes the highest bump and shares one version | The whole group releases together, including unchanged packages |
| Independent | Each package keeps its own version | Only changed packages release; dependents need explicit bumps |
| Linked | Versions stay aligned but may differ | Each package still releases on its own changes |

Changesets 3 orders releases into dependency-aware chunks, but registry order is still topological: a dependency must exist before a dependent can resolve it. Inspect the plan with `changeset publish-plan` instead of assuming changeset or alphabetical order.

### Changelog formatting

`changelog` selects the generator: the default `@changesets/cli/changelog` (git links), `@changesets/changelog-github`, or a module path with an options tuple. `format` selects the formatter for generated changesets and changelogs: `"auto"` (default), `"prettier"`, `"biome"`, `"oxfmt"`, `"deno"`, `"dprint"` or `false`; the old `prettier` option was removed in v3.

`@changesets/cli` 3.1.0 added Biome 2.6+ formatting (checked 2026-12-09). Formatting changes presentation only: review the release notes for meaning, package names and breaking-change wording before merging the version PR.

## release-please

release-please derives release PRs from Conventional Commits and supports multiple artifacts through manifest configuration.

| Concept | Meaning |
|---|---|
| Release PR | A maintained PR containing version and changelog changes |
| `autorelease: pending` | Release PR open, not yet tagged |
| `autorelease: tagged` | Release PR merged and tagged |
| `feat:` / `fix:` | Minor / patch under the default strategy |
| `feat!:` or `BREAKING CHANGE` | Major |
| `Release-As: x.y.z` | Force a specific version through a commit body |
| Manifest configuration | Map packages or paths to release strategies for a monorepo |

release-please does not publish to a package manager. Treat publication as a separate step with its own verification. It also expects a history it can parse; squash merges and a consistent commit convention reduce ambiguity.

## Bump propagation

When a package's public contract changes, its dependents may need a bump even if their source did not change.

| Dependency range in the dependent | Effect of the dependency's change |
|---|---|
| Exact version | Dependent must bump and republish to take the change |
| Caret or tilde range that includes the new version | Consumers can resolve it; the dependent may not need a release |
| `workspace:*` | Packed as the exact version; dependents should be bumped when the contract changes |
| Peer range | The range is the compatibility statement; update it deliberately |
| No declaration (phantom) | Fix the declaration before release |

The release tool can automate dependent bumps; verify its output against the policy. An automated bump that ignores a peer range or an exact pin is a bug.

## Publish order

Publishing order follows the internal dependency graph, not the alphabet and not the changeset order.

1. Build the reverse dependency list for every publishable package.
2. Topologically sort so dependencies publish before dependents.
3. Exclude private packages or handle them according to policy.
4. Pack or dry-run each package and inspect the converted `workspace:` and `catalog:` ranges.
5. Publish in order, verifying each registry result before continuing.
6. Create or push tags only after the corresponding artifact exists.
7. Record the published set, versions, dist-tags and any package skipped.

### Dist-tags

| Tag | Use |
|---|---|
| `latest` | Current stable release |
| `next` or a prerelease tag | Preview builds that must not satisfy `latest` |
| A maintenance tag | Backport or legacy line |

Do not move `latest` to a prerelease. Do not reuse a version that was unpublished unless the registry policy explicitly allows it; consumers may have cached the old bytes.

## Partial publication and recovery

A publish can fail after some packages are live. The repository is then in a mixed state.

- Record exactly which package versions exist in the registry.
- Check whether the published set is internally consistent: does every dependent's range resolve?
- If the missing package is required, publish it before anything else. Do not bump versions to "retry" a package that may already exist.
- If the published package is broken, deprecate it and publish a patch; do not silently overwrite an immutable version.
- If the registry supports it, use a staged or dry-run path to catch manifest and authentication errors before the real publish.
- `changeset publish` checks the registry and skips versions that already exist, so a re-run is normally safe. Since 3.0.0 it reports errors per package, still tags successful publishes when another fails, and avoids republishing completed packages during auth retries; verify tags rather than trusting the summary.
- A missing tag is recoverable without republishing: `changeset git-tag` creates tags for the current versions. Run it only after confirming the artifacts exist, then push the tags.
- A version already on the registry with different bytes cannot be replaced. Deprecate it and publish a patch.
- `changeset version` exits 1 when there is nothing to release (3.0.0). If a no-op must succeed in CI, wrap it explicitly (`changeset version || true`) and accept that real failures are masked too; there is no built-in bypass flag.

## Pre-release checks

- Clean tree, intended commit, pinned manager and release-tool version.
- Frozen install and a passing build/test gate.
- Every publishable package packs and contains only intended files.
- Converted dependency ranges point at versions that will exist.
- Changelog and version diff reviewed by the package owner.
- Publish identity has scope only for the target packages and registry.
- Previous version remains available for rollback.
- Tag and release notes match the published version.

## Sources

- Changesets v3.1.0, *Getting Started* (accessed 2026-12-08): https://changesets.dev/guide/getting-started — changeset format, install requirements and workflow.
- Changesets, *Versioning and Publishing* (accessed 2026-12-08): https://changesets.dev/guide/versioning-and-publishing — `version`, `publish`, `pkg@X.X.X` tags, `publishConfig.directory`, first publish and access.
- Changesets, *Automating Changesets* (accessed 2026-12-08): https://changesets.dev/guide/automating — `status --since`, `--empty`, release action, trusted publishing and token cautions.
- Changesets, *Fixed Packages* and *Linked Packages* (accessed 2026-12-08): https://changesets.dev/guide/fixed-packages, https://changesets.dev/guide/linked-packages — group semantics.
- Changesets v3.1.0, *Configuration File* (accessed 2026-12-09): https://changesets.dev/guide/config — `stagedPublishing`, `format` (including `biome`), `fixed`, `linked`, `updateInternalDependencies` and `privatePackages`.
- Changesets v3.1.0, *Command Line Interface* (accessed 2026-12-09): https://changesets.dev/guide/cli — `publish --stage`/`--no-stage`/`--tag`/`--otp`, `pre enter|exit`, `git-tag`, `publish-plan` and staged-publishing package-manager minimums.
- Changesets v3.1.0, *Prereleases* (accessed 2026-12-09): https://changesets.dev/guide/prereleases — prerelease tag as dist-tag, whole-repository scope, `.changeset/pre/` and `latest` on a first publish.
- `@changesets/cli` 3.1.0 changelog (accessed 2026-12-09): https://github.com/changesets/changesets/blob/main/packages/cli/CHANGELOG.md — Biome 2.6+ formatting, staged publishing, dependency-aware release chunks, publish failure handling and v3 prerelease changeset storage.
- npm, *Staged publishing for npm packages* (accessed 2026-12-09): https://docs.npmjs.com/staged-publishing/ — 2FA at approval, staging without OTP and the trusted-publisher interaction.
- npm, *Trusted publishing for npm packages* (accessed 2026-12-09): https://docs.npmjs.com/trusted-publishers/ — OIDC publish and stage permissions, including stage-only configuration.
- release-please 17.12.0, repository README (accessed 2026-12-08): https://github.com/googleapis/release-please — release PR lifecycle, Conventional Commits, `Release-As`, strategy types and manifest support.
- release-please, *Manifest releaser* documentation (accessed 2026-12-08): https://github.com/googleapis/release-please/blob/main/docs/manifest-releaser.md — multi-artifact configuration.
- npm, *About semantic versioning* (accessed 2026-12-08): https://docs.npmjs.com/about-semantic-versioning — range and prerelease semantics.
- Semantic Versioning 2.0.0 (accessed 2026-12-08): https://semver.org/ — breaking-change vocabulary.

Commands, config keys and tag behavior change across release-tool majors. Confirm the installed CLI and action versions before quoting a command.

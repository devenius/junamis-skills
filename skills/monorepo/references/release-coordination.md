# Release coordination: versions, changelogs and publish order

## When to load this reference

Load when packages need versions and changelogs, a release must publish several packages, a release PR process must be chosen, or a publish has raced ahead of a dependency. Use it for coordination and order; range conversion, publish commands and registry mechanics belong to `monorepo-workspaces`.

## Choose the versioning model

| Model | Use when | Consequences |
|---|---|---|
| Fixed | Packages are consumed as a set and a breaking change in one is a breaking change for the set | Every release moves one version; unrelated packages bump together |
| Independent | Each package has its own consumers, compatibility promise and cadence | More versions and changelogs; publish order and compatibility must be enforced |
| Hybrid | A stable core is fixed while leaf packages move independently | Two policies; the boundary between core and leaf must be explicit |

Record the model in one place and apply it mechanically. A repository that claims independent versions but manually edits versions during a release has neither model.

## Release flow shapes

### Changesets

Changesets records a per-change entry describing which packages move and at which semver level, then applies versions and changelogs before publishing. The coordination rules are: every user-visible change has a changeset before merge; the version step applies all pending changesets and updates internal ranges; the publish step runs only after the reviewed version commit; and internal dependency bumps belong to the same release. Command-level setup, configuration and publish mechanics live in `monorepo-workspaces`.

### release-please

release-please parses Conventional Commits, maintains a release PR, and on merge updates the changelog and version, tags the commit and creates a GitHub release. It does not publish to package managers, so a separate publish job must consume the tag or release. The release PR is the review point, the publish job must verify the exact version and artifact, and every released package needs a manifest entry. Manifest syntax and automation detail live in `monorepo-workspaces`.

### Manual or language-native

A small repository may use manual tags and a language-native publish command. Keep the same invariants: one reviewed version decision, a topological publish order, immutable artifact identity and a recorded rollback. Manual does not mean unverified.

## Publish-order requirement

Build the runtime dependency subgraph for the packages being released, topologically order it dependencies-first, and verify that every internal dependency's required version already exists or is published earlier in the same run. Publish one package, confirm it resolves, then continue; never publish independent packages in parallel when one depends on another. Record the version, artifact hash or digest, registry and timestamp for every package. Command-level ordering, filtering and registry verification live in `monorepo-workspaces`.

## Workspace ranges at publish time

The coordination requirement is that the packed manifest is inspected before publish and no workspace-only range survives. The conversion rules for pnpm, npm and Yarn belong to `monorepo-workspaces`; inspect the packed manifest or tarball rather than the workspace manifest.

## Pre-release and dist-tags

- Use a pre-release identifier when a version must be installable but is not the default.
- Publish pre-releases under a non-default tag where the registry supports it, and state the exact install specifier consumers should use.
- Do not move the default tag backwards to hide a bad release; publish a fixed version.
- Keep the previous known-good version installable and record it before publishing.

## Rollback and bad releases

| Mechanism | When it applies | Constraint |
|---|---|---|
| Publish a fixed patch | Any ecosystem; the default recovery | Requires a code or metadata fix and a new version |
| Deprecate a version | Consumers should stop selecting it but builds must keep working | Does not remove the artifact |
| Retract or yank | Ecosystem supports it; the version should not be selected | Existing lockfiles may still resolve it; behavior differs by ecosystem |
| Unpublish or delete | Almost never | Often blocked after a grace period, breaks consumers and may violate registry policy |
| Rewrite a tag | Only with explicit owner approval and a documented reason | Rewriting published history is a destructive action |

Prefer a fixed patch and a deprecation notice. Do not rewrite a published tag or delete a package to make a release look clean.

## Release evidence

Record for each release:

- Versioning model and the tool and version that applied it.
- The reviewed version decision and changelog entry.
- The ordered package list and the dependency reason for each position.
- The packed manifest or tarball inspection for at least the first and last package.
- Registry confirmation for each published version.
- The previous known-good version and the exact rollback action.
- Every step left to the user, especially tag creation, registry publication and deployment.

## Failure signals

| Signal | Likely cause | First check |
|---|---|---|
| A dependent publishes before its dependency | No topological order, or a parallel publish job | Inspect the release plan and job dependencies |
| A published manifest contains `workspace:` | Packed output was not inspected or conversion did not run | Inspect the tarball, not the workspace manifest |
| A release PR is missing a package | Manifest or changeset entry absent | Compare released packages with the graph |
| Versions move but changelogs do not | Changelog generation not wired or not reviewed | Inspect the version commit |
| A re-run publishes a duplicate | Publish step is not idempotent | Check the existing version before publishing |
| A bad version cannot be removed | Registry immutability or policy | Use deprecation or a fixed patch, not deletion |

## Sources

- Changesets, *Version and Changelogs*, v3.1.0 documentation — monorepo versioning, changelog generation and workspace support. https://changesets.dev/ — accessed 2026-12-08.
- release-please, README, main branch — release PRs, Conventional Commits, tagging, manifest-based multi-package releases and the explicit boundary that it does not publish to package managers. https://github.com/googleapis/release-please — accessed 2026-12-08.
- pnpm, *Workspaces*, living documentation — `workspace:` conversion at pack and publish. https://pnpm.io/workspaces — accessed 2026-12-08.
- Yarn, *Workspaces*, documentation for 4.19.0-dev — published ranges for `workspace:^`, `workspace:~` and `workspace:*`, and topological `foreach`. https://yarnpkg.com/features/workspaces — accessed 2026-12-08.
- npm, *Workspaces*, CLI v11.21.3 — workspace linking without the `workspace:` protocol. https://docs.npmjs.com/cli/v11/using-npm/workspaces — accessed 2026-12-08. Retrieved 2026-12-08.

# Monorepo sources and evidence register

## When to load this reference

Load when you need the dated source list behind a claim, the version boundary for a package manager or task runner, or a template for recording what was actually inspected. The main skill and its capability references cite these sources in context.

## Register

| Source | Version or state | Used for | Accessed |
|---|---|---|---|
| pnpm, *Workspaces* | Living documentation; pnpm 12.26.0 (2026-12-02) reference anchor | Workspace declaration, `workspace:` conversion, linking, cycles | 2026-12-08 |
| npm, *Workspaces* | CLI v11.21.3; page last edited 2026-02-11 | `workspaces` field, symlinking, workspace-scoped commands | 2026-12-08 |
| Yarn, *Workspaces* | Documentation for 4.19.0-dev | `workspace:` protocol, constraints, topological `foreach` | 2026-12-08 |
| Turborepo, *Running tasks* | Last updated 2026-12-04; 2.11.14 reference anchor | Package graph, filters, dependents and dependencies | 2026-12-08 |
| Turborepo, *Configuring tasks* | Last updated 2026-12-04 | `dependsOn`, outputs, inputs, persistent and cache-disabled tasks | 2026-12-08 |
| Turborepo, *Caching* | Last updated 2026-12-07 | Global and task hashes, dry runs, summaries, remote cache | 2026-12-08 |
| Nx, *Run Only Tasks Affected by a PR* | Living documentation; 24.1.1 reference anchor | Task-based affected, base and head, `--explain`, lockfile behavior, legacy mode | 2026-12-08 |
| Nx, *Explore your Workspace* | Living documentation | Project graph, task graph, JSON export | 2026-12-08 |
| Changesets, *Version and Changelogs* | v3.1.0 site documentation | Changeset versioning, changelogs, workspace support | 2026-12-08 |
| release-please, README | Main branch; 17.12.0 reference anchor | Release PRs, Conventional Commits, manifest releases, no publishing | 2026-12-08 |
| Cargo, *Workspaces* | The Cargo Book, current | Members, shared lockfile and target, workspace inheritance | 2026-12-08 |
| Go, *Modules Reference* | Current reference | `go.work`, `GOWORK`, workspace mode and commit guidance | 2026-12-08 |
| Bazel, *Visibility* | Current documentation | Public, private, package, subpackage and load visibility | 2026-12-08 |
| GitHub, *About code owners* | Current documentation | `CODEOWNERS` locations, syntax, precedence, branch protection | 2026-12-08 |

## Version boundaries

- **pnpm.** The `workspace:` protocol and its conversion at pack/publish are stable concepts, but defaults such as linking behavior and the exact settings schema vary by major. The fetched documentation describes `linkWorkspacePackages` defaulting to false; confirm the installed version before quoting a default.
- **Turborepo.** Task configuration moved from a `pipeline` key to `tasks` in recent majors. The fetched documentation uses `tasks`. Confirm the installed major before presenting a configuration key.
- **Nx.** Nx 24 uses task-based affected selection; Nx 23 and earlier used project-based selection. An upgraded workspace can retain legacy behavior through configuration. Verify the installed major and the effective mode before describing why a task was selected.
- **Changesets.** CLI, changelog plugin and related packages version independently. The site describes the model; the installed packages determine commands and options.
- **release-please.** The program creates release PRs, tags and GitHub releases; it does not publish to package managers. Publishing must be a separate, verified step.
- **Go.** `go.work` is generally not committed in the official guidance because it can override a developer's file and make CI test the wrong dependency set. A repository that commits it must state why.
- **Bazel.** Target visibility and load visibility are separate systems; load visibility exists as of Bazel 6.0. Confirm the installed Bazel version before relying on it.

## What each source was used for

- The package-manager sources establish workspace declaration, local linking, and the fact that npm does not use the `workspace:` protocol while pnpm and Yarn do.
- The task-runner sources establish the package graph versus task graph distinction, task ordering, filters, hash inputs and affected behavior.
- The release sources establish two coordination models: changeset files applied at release time, and release PRs generated from commit history. Neither removes the need for a topological publish order.
- The language-workspace sources establish that monorepo structure is not a JavaScript-only concept: Cargo shares a lockfile and target directory, while Go uses an optional workspace file over independent modules.
- The GitHub source establishes `CODEOWNERS` precedence and branch-protection interaction for the ownership model.

## What was not verified

- No repository in this workspace was inspected as a live monorepo; all commands in the skills are examples or templates.
- No build, affected selection, cache hit, publish, tag or deployment was executed.
- No third-party skill, template, starter repository, action or configuration was reviewed or bundled.
- Installed versions in a target repository were not detected; the anchors are orientation only.

## Retrieval record template

```text
Source:
Title and section:
URL:
Version or last-updated marker:
Retrieved:
Claim supported:
Version-sensitive? <yes/no and why>
```

Attach the record to the change when a source drives a version-specific recommendation. A URL without a retrieval date is not evidence.

## Sources

- All entries in the register above, each opened and dated 2026-12-08. The register itself is the source list for this reference.

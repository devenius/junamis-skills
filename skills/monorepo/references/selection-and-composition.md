# Selection and composition: monorepo, polyrepo and child capabilities

## When to load this reference

Load when you must decide whether a repository should be one or several, choose which monorepo child owns the next step, plan a fresh monorepo, or sequence a migration from multiple repositories. Use it before authoring configuration; it decides direction and ownership, not syntax.

## Selection matrix

| Question or symptom | Capability | Why not the family |
|---|---|---|
| Where should this module live? May an app import another app? How should shared types be exposed? | `monorepo-structure` | Boundary and entry-point design is a concrete capability. |
| Which `workspace:` range, catalog, hoist setting or lockfile policy applies? | `monorepo-workspaces` | Package-manager mechanics need the installed manager's semantics. |
| Why did `dependsOn`, a cache key or affected selection run the wrong tasks? | `monorepo-builds` | Task-graph and cache correctness is the build capability. |
| Which artifact reaches which environment, and how are contract tests and migrations sequenced? | `monorepo-deployment` | Deployment isolation and partial-failure handling are the deployment capability. |
| How should CI stages, approvals and promotion be shaped? | `devops-ci-cd` | The family supplies graph and affected facts; pipeline design is cross-domain. |
| What version, changelog or tag policy applies? | `devops-release` | Release records and policy are cross-domain. |
| One package's `exports`, ESM shape or packed tarball is wrong. | `nodejs-packaging` | The defect is inside one package contract. |
| One dependency must be upgraded or an advisory resolved. | `software-engineering-dependency-management` | The task is a single dependency change. |

A task can cross several capabilities. Sequence them: structure first, workspace mechanics second, task graph third, release fourth, deployment fifth. Do not configure a task runner before the graph and package boundaries are stable.

## Repository shape decision

| Signal | Favours monorepo | Favours polyrepo |
|---|---|---|
| Shared code changes often across products | One change, one review, one graph | Cross-repository version coordination is expensive |
| Release cadence | Shared cadence or coordinated releases | Genuinely independent products and cadences |
| Access control | One team or a small set of teams | Hard isolation required by compliance or contract |
| Toolchain | One or a few compatible toolchains | Unrelated languages, build systems or vendor constraints |
| Repository size | Source and assets fit normal clone and CI behavior | Huge binaries, generated assets or separate retention rules |
| Ownership | A platform team can own shared build and release | No team can own the shared platform |
| Failure domain | A broken shared package should block consumers visibly | A broken repository must not block unrelated products |

A monorepo is not justified by "it is easier to share code" alone. Sharing is already possible through published packages. The real benefits are atomic change across a graph, one review path and one source of truth; the real costs are checkout and CI fan-out, permission granularity, tooling ownership and a wider blast radius.

## Fresh monorepo sequence

1. Create one deployable and the smallest number of packages with a second real consumer.
2. Name node types and dependency direction before adding a workspace manager.
3. Add the workspace manager when the second package exists, not in anticipation of ten.
4. Add a task runner when the task graph stops being obvious or CI needs affected selection.
5. Add release tooling when the first publish or independent version is scheduled.
6. Add ownership and `CODEOWNERS` when the second team joins, or earlier if shared code already has multiple consumers.
7. Prove the rules with a synthetic change: edit a shared package and confirm its consumers are selected.

Starting with a task runner, a release tool and a folder taxonomy before there is a graph produces configuration that nobody can justify and that will be replaced.

## Migration sequence

| Step | Action | Exit condition |
|---|---|---|
| 1 | Inventory each repository's nodes, edges, owners, release paths and CI triggers | Every source repository has a graph and an owner |
| 2 | Choose the first slice: a vertical product slice or dependency leaves | The slice has no unresolved external edges |
| 3 | Create the target workspace and copy history where practical | The slice builds and tests in the target |
| 4 | Recreate CI and release paths for the slice | The target can verify and publish the slice |
| 5 | Redirect consumers and archive or freeze the old path | No consumer resolves the old location |
| 6 | Repeat by slice, not by a single big-bang move | Each slice has a rollback to the previous location |
| 7 | Remove temporary bridges and duplicated configuration | One authoritative workspace and lockfile remain |

Keep the migration separate from a framework upgrade, package-manager migration or release-model change. Combining them makes a failure impossible to attribute. Preserve tags and release history where the hosting platform allows it; otherwise record the mapping from old repository and tag to the new commit.

## Composition examples

**Five apps, nine packages, CI builds everything.** Start with the family to classify nodes and reverse dependents, then `monorepo-builds` for affected selection and cache inputs, then `monorepo-structure` if the graph shows app-to-app imports. Do not start by editing the task runner.

**Publishing ten packages in the wrong order.** Start with the family for the release model and graph order, then `monorepo-workspaces` for range conversion and publish mechanics, then `devops-release` for version records. The family proves the order; it does not choose a publish command.

**A new platform team inheriting a repository.** Start with the family for shape, ownership and CI model, then `monorepo-structure` for `CODEOWNERS` and entry points, then `monorepo-builds` for cache and affected correctness. Add `monorepo-deployment` only when independent artifacts and environments are in scope.

## Anti-patterns

- Loading all four children because the word "monorepo" appears. Load only the capability the task crosses.
- Treating a folder rename as a boundary change. Boundaries are dependency and ownership rules.
- Choosing polyrepo to avoid a tooling problem that would reappear as a version-coordination problem.
- Choosing monorepo to avoid an ownership conversation; the conversation returns as a review bottleneck.
- Adding a package for every folder, then paying install and build cost for nodes with no independent consumer.
- Migrating everything at once and calling the old repository a fallback without testing the fallback.

## Reporting template

State: the shape decision and its reasons; the capabilities selected and why; the sequence; the acceptance check for each phase; what remains in the old shape; and every action left to the user. If the correct answer is polyrepo or "do not migrate yet", say that explicitly and record the evidence.

## Sources

- Yarn, *Workspaces*, documentation for 4.19.0-dev — when workspaces fit, including core-plus-add-ons and multiple published packages. https://yarnpkg.com/features/workspaces — accessed 2026-12-08.
- Nx, *Run Only Tasks Affected by a PR*, living documentation — affected selection depends on declared task inputs, not only graph edges. https://nx.dev/docs/features/ci-features/affected — accessed 2026-12-08.
- pnpm, *Workspaces*, living documentation — workspace declaration and protocol behavior. https://pnpm.io/workspaces — accessed 2026-12-08.
- Cargo, *Workspaces*, The Cargo Book — virtual workspace and member organization. https://doc.rust-lang.org/cargo/reference/workspaces.html — accessed 2026-12-08.
- GitHub, *About code owners*, living documentation — review routing and branch protection interaction. https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners — accessed 2026-12-08. Retrieved 2026-12-08.

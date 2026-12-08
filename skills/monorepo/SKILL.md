---
name: monorepo
description: "Design and review a multi-package repository as an explicit graph: repository shape, package graph, workspace and task-runner selection, affected CI, release order, and ownership. Use when CI rebuilds everything, a shared-package change misses consumers, publishing can race ahead of a dependency, or a team is deciding whether one repository is the right shape. Selects the four monorepo capabilities; the user performs moves, publishing, tagging and deploys."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: monorepo
  category: developer-tooling
  kind: domain
---

# Monorepo architecture

## Purpose and activation

A monorepo is a graph, not a folder layout. The outcome is named nodes, declared edges, change selection that reaches dependents, release order that follows the graph, and one accountable owner per shared node. One repository is a trade-off, not a default.

Activate this skill when:

- CI rebuilds or retests every package on every change, or a shared-package change fails to rebuild its consumers.
- Several apps and packages must be laid out, adopted into a workspace, or migrated from separate repositories, or a team is deciding whether one repository is the right shape.
- Packages are published or deployed in an order that can race ahead of their dependencies, or teams cannot say who owns shared code and who reviews a contract change.

## When not to use

| Task | Use instead |
|---|---|
| Choose where one file, type, or module belongs; design public entry points; enforce deep-import rules; write CODEOWNERS patterns | `monorepo-structure` — this family sets the ownership model, the capability implements routing and boundaries. |
| Configure `workspace:` ranges, catalogs, hoisting, peer resolution, lockfile ownership, or the mechanics of version bumps and publish commands | `monorepo-workspaces` — the workspace manager's behavior belongs there. |
| Configure `dependsOn`, task inputs and outputs, cache keys, remote cache, or the affected-selection algorithm | `monorepo-builds` — this family chooses the strategy, not the task-runner syntax. |
| Separate deployable artifacts, isolate environments, run cross-package contract tests, sequence migrations, or handle partial deployment failure | `monorepo-deployment`. |
| Repair one package's ESM/CommonJS shape, `exports`, or packed file set | `nodejs-packaging`. |
| Design CI stages, artifact promotion, approvals, version records, or deployment handoff | `devops-ci-cd` and `devops-release`; `devops-deployment` verifies a deployed environment. |
| Move directories, edit workspace files, publish, tag, release, or deploy | The user performs these actions after reviewing the read-only analysis. |

## Project discovery

Inspect read-only before proposing a shape. Record each answer with its source file.

| Area | What to find |
|---|---|
| Repository shape | Top-level directories, which nodes are deployable, which are libraries, where docs, fixtures, tooling and generated code live. |
| Workspace manager | `pnpm-workspace.yaml`, root `package.json` `workspaces`, `Cargo.toml` `[workspace]`, `go.work`, Gradle settings, Python workspace tooling such as a `pyproject.toml`-based workspace, or another mechanism; installed version and lockfile. |
| Package graph | Declared internal dependencies, dev and peer dependencies, implicit edges from codegen or config, cycles, and packages that import outside their declared edges. |
| Task runner and languages | Turborepo, Nx, Bazel, Make, package-manager scripts, or none; configuration file, task names, and whether one runner covers every language or only JavaScript/TypeScript. |
| Release tooling | Changesets, release-please, semantic-release, language-native publishing, manual tags, registry or registries, and who may publish. |
| CI platform | Workflow files, triggers, path filters, matrix, merge queue, required checks, cache configuration, and runner capabilities. |
| Ownership | `CODEOWNERS` location and patterns, team topology, shared-package ownership, and review rules on the default branch. |
| Constraints | Private registry, provenance or signing, license policy, offline builds, data residency, and packaging restrictions. |

```bash
# Read-only examples; use only the tools the repository already has.
git ls-files | sed -n '1,200p'
node -p "require('./package.json').packageManager || 'not declared'"
find . -maxdepth 3 \( -name pnpm-workspace.yaml -o -name turbo.json -o -name nx.json -o -name lerna.json -o -name go.work -o -name Cargo.toml \) -not -path '*/node_modules/*'
```

Record the installed versions of the package manager, task runner and release tool. The reference anchors are pnpm 12.28.0, Turborepo 2.11.14 and Nx 24.1.1 as checked on 2026-12-08; they are orientation only, not an assumption about this repository. Nx 24 changed affected selection from project-based to task-based, and older workspaces can retain the legacy behavior through configuration — confirm the installed major before describing affected behavior.

## Workflow

1. **Inventory and version.** List nodes, manifests, workspace configuration, lockfile, task configuration, CI files and release tooling. Record versions and the exact read-only commands used.
2. **Draw the graph.** Classify each node and write down every edge with its type. A graph that exists only in someone's head cannot be reviewed.
3. **Validate the graph before optimizing it.** Find cycles, undeclared imports, app-to-app imports, and nodes with no owner. Fix declaration errors before changing CI or caching.
4. **Decide the shape and select the capability.** Confirm that a monorepo is justified; if a polyrepo is better, say so and stop. Route boundary design, workspace mechanics, task execution and deployment to the four children, keeping this skill at the level of the model.
5. **Design affected CI.** Name the base and head refs, the selection rule, the required aggregate check, and the evidence that a shared-package change reaches its consumers. Delegate the exact filter syntax to `monorepo-builds`.
6. **Define release coordination.** Choose fixed, independent or hybrid versioning; state publish order, registry identity, and rollback. Delegate range conversion and publish commands to `monorepo-workspaces`.
7. **Assign ownership.** Give every node one accountable owner and every cross-cutting area an owner. Map contract changes to both producer and consumer reviewers.
8. **Plan, verify and report.** Move in reversible slices, keep the old path working until the new one is verified, export the graph, inspect a dry-run plan, and state what remains unexecuted. Never claim a build, affected selection, cache hit, publish, tag or deploy ran.

### Repository graph

| Node | Deployable | May depend on | Must not | Misplacement signal |
|---|---|---|---|---|
| Application | Yes | packages, contracts, tooling | another application's internals | shared logic used by two apps lives in one app |
| Service | Yes | packages, contracts, tooling | import an application or another service's source | a cross-service call is implemented as a source import |
| Package or library | No | packages, contracts | an app or service | the package needs app configuration to build |
| Contract package | No | types and schemas only | frameworks, database access, app code | it accumulates business logic |
| Tooling or configuration | No | build tools and configuration | runtime code | runtime code imports a build tool |
| Test or end-to-end fixture | No | apps and packages | be imported by production code | production code imports a fixture |

| Edge | Meaning | Where it must be visible |
|---|---|---|
| Runtime | Code shipped and executed together | Package manifest dependency |
| Development/build | Used only to build or test | Dev dependency or task input |
| Peer | Supplied by the host or consumer | Peer declaration and compatibility range |
| Implicit | Codegen, path alias, or configuration coupling | Task graph input or an explicit documented rule |
| Deployment | Ordering or environment dependency, not code | Deployment pipeline, not the package manifest |

Every build-relevant edge must be declared in a manifest or in the task graph's inputs. An implicit edge that changes output is a cache-correctness defect, not a convenience.

### Ownership model

| Area | Accountable owner | Review trigger |
|---|---|---|
| Repository root and tooling | Platform or build team | Workspace, task-runner, lockfile or CI configuration changes |
| Each app or service | Product team that operates it | Any change to its runtime, configuration or deployment |
| Each shared package | One named team, never "everyone" | Public API, dependency or behaviour change |
| Contract package | Producer plus a consumer representative | Schema or type change that can break consumers |
| Release configuration | Release owner | Version policy, publish credentials, tag rules |
| `CODEOWNERS` itself | Repository administrator | Any edit to ownership patterns |

Ownership follows the graph, not the folder tree alone. A package with three consumer teams still needs one accountable owner for changes and one review path for breaking changes.

### CI model

| Stage | Selection | Cache boundary | Evidence |
|---|---|---|---|
| Install | Once per commit from the lockfile | Keyed by lockfile and runtime versions | Resolved versions and lockfile hash |
| Verify | Affected tasks plus reverse dependents | Task inputs, environment and tool versions | Test and lint reports, affected plan |
| Build | Affected deployables and their dependencies | Declared outputs only | Artifact identity per deployable |
| Publish | Only an explicit release event | Never credentials or unpushed state | Dry-run order and registry result |
| Deploy handoff | Per environment, from a promoted artifact | No build cache in a privileged job | Approved artifact identity and record |

The required check must be one aggregate that cannot pass while an affected consumer was skipped. A matrix that reports green with a missing shard is worse than a slower pipeline.

### Release model

| Model | Choose when | Cost |
|---|---|---|
| Fixed | Packages are consumed together and breaking changes are coordinated | One unrelated change bumps every package |
| Independent | Packages have separate consumers, compatibility promises or cadence | More versions, changelogs and ordering rules |
| Hybrid | A stable core moves together while leaf packages move separately | Two policies to explain and enforce |

Publish in dependency order: a package must not be published until every internal dependency it references is already resolvable at the required version. Verify the packed manifest, not the workspace manifest. Registry publication is effectively immutable in most ecosystems; prefer deprecation, retraction or a fixed patch over rewriting a published tag.

### Shape decisions

- **Fresh monorepo.** Start with one deployable and only the packages that have a second real consumer. Add a workspace manager when the second package appears, a task runner when the task graph is no longer obvious, and release tooling when the first publish is scheduled. Write the dependency rules before the repository grows.
- **Migration from several repositories.** Inventory each repository's edges, owners and release cadence first. Move a vertical slice or move leaves before their consumers; keep the old location working until imports, CI and release paths are verified. Preserve history where practical, and do not combine the move with a framework or package-manager migration.
- **Polyrepo is correct when.** Access control or compliance requires hard repository isolation; products genuinely share no code and release independently; the repository would contain huge binaries or unrelated toolchains; or no team can own the shared build platform. The monorepo costs are real: larger checkouts, wider CI fan-out, more complex permissions, and a platform team obligation.

## Correctness, security, performance and operations

**Correctness**

- The graph is the source of truth. A build that passes only because a package resolves through hoisting or a stale output is not evidence.
- A change to a shared package must select its reverse dependents. Prove it with a synthetic change, not with an assumption about filters.

**Security**

- Do not give fork pull requests a write token, a publish credential or a shared remote-cache token. Separate untrusted verification from privileged release.
- Scope package and registry credentials per package or scope, and never cache or log a secret while diagnosing a workspace problem.

**Performance**

- Measure install, verification, build and publish separately. Optimize the critical path rather than the job count.
- Cache by lockfile, task inputs, environment and tool version; keep the graph narrow enough that a shared "utils" package does not turn every change into a full rebuild.

**Operations**

- One owner for the build platform, one for release credentials, and one for each deployable.
- Make release and deployment concurrency-safe and idempotent; a re-run must not duplicate a publish or a migration. Keep large binaries, generated files and vendored code out of the graph where possible, and give what remains an owner, regeneration rule and storage rule; keep workspace-wide scripts explicit and owned.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Phantom dependency | A package imports a dependency it never declared, and a strict install or publish fails | Declare the dependency, remove the hoisting assumption, add a boundary check and rebuild from a clean install. |
| Dependency cycle | Install or task execution warns about a cycle, or task order is undefined | Extract the shared leaf, merge the genuinely inseparable nodes, or introduce a contract boundary; do not hide the cycle with a configuration flag. |
| Missed dependents | A shared-package change builds the package but not its consumers | Fix the graph or selection rule, add reverse-dependency selection, and prove it with a synthetic change. |
| False cache hit | A changed config or environment variable reuses an old output | Invalidate the cache, add the missing input, and verify a cold run matches the cached result. |
| Publish race | A dependent version is published before its dependency is resolvable | Stop publishing, publish the dependency first, then the dependent; add topological order and a dry run. |
| Boundary erosion | Apps import each other's internals or packages import apps | Add public entry points and an enforced import rule; route the design change to `monorepo-structure`. |
| Ownership gap | A shared package has no reviewer, or every change needs everyone | Assign one accountable owner and named consumer reviewers for contracts. |
| Unverified claim | "Affected CI works" without a graph export, dry run or synthetic check | Mark it unverified and name the exact command and owner that must close it. |

Diagnose in order: install reproducibility, graph correctness, task ordering, cache inputs, affected selection, release order, then deployment. Do not fix a red pipeline by removing the check that exposed the graph defect.

## Verification and completion criteria

Use the repository's own tools and record command, version and result. These are planning or read-only operations, not executions of the release path.

```bash
# Run only the form that matches the detected tool.
pnpm exec nx graph --file=/tmp/opencode/project-graph.json
pnpm exec turbo run build --dry=json
pnpm list --recursive --depth -1
git ls-files '*CODEOWNERS*'
```

Before proposing a change, verify read-only:

- Every deployable and library has a node type, a declared dependency set and one owner.
- A change to a shared package selects its reverse dependents, demonstrated by a synthetic change or an affected-plan export.
- The CI required check is aggregate, untrusted pull requests cannot reach publish credentials, and the release order is topological.

Complete when the shape decision is justified, the graph and ownership model are reviewable, affected selection and release order are proven by read-only evidence, and every move, workspace edit, publish, tag and deploy remains explicitly assigned to the user.

## Related first-party skills

The four monorepo children are ready and independently selectable. Load only the one the task needs.

- `monorepo-structure` — app/package/service boundaries, shared types and contracts, dependency direction, public entry points, deep-import rules, CODEOWNERS and generated code placement.
- `monorepo-workspaces` — pnpm/npm/Yarn workspaces, `workspace:` protocols, catalogs, hoisting, lockfile ownership, version policies and publish mechanics.
- `monorepo-builds` — Turborepo/Nx/Bazel task graphs, inputs and outputs, cache keys, remote cache, affected selection and parallelism.
- `monorepo-deployment` — independent artifacts, environment isolation, cross-package contract tests, migration sequencing and rollback.
- `git`, `git-workflow`, `git-worktrees`, `github-actions`, `github-actions-workflows` — history, branch and review model, parallel checkouts, and GitHub workflow mechanics when GitHub is the detected platform.
- `devops-ci-cd`, `devops-release`, `devops-deployment` — stage contracts, version records and post-deploy verification.
- `software-architecture`, `software-engineering`, `testing`, `testing-integration`, `typescript-configuration` — repository boundaries, staged change discipline, consumer test suites and project references.
- `nodejs-packaging`, `software-engineering-dependency-management`, `security-supply-chain`, `security-secrets`, `docker` — one package's export contract, one dependency change, provenance, credentials and artifact shape.
- `package-managers` (planned), `rust` (planned), `go` (planned), `java` (planned), `python` (planned), `kubernetes` (planned), `terraform` (planned) — language-, manager- or deploy-specific mechanics when the repository uses them.

If a named skill is planned or unavailable, apply this skill's model and record the gap; do not invent its procedure.

## External recommendations

None. No external skill, monorepo template, starter repository, task-runner preset, release action or CI workflow is recommended or bundled. A template embeds someone else's package graph, tool versions and trust assumptions, and it would age without this repository's review. The first-party fallback is this skill, its four children, the references below and the detected tools' official documentation. If the project already uses an external guide or generator, cite its exact version, review the generated files as dependencies, and keep this skill's graph, ownership and verification rules.

## Sources

- pnpm, *Workspaces*, living documentation — `pnpm-workspace.yaml`, workspace protocol conversion, linking, cycles and filtering. https://pnpm.io/workspaces — accessed 2026-12-08. pnpm 12.28.0 is the reference anchor; verify the installed minor before quoting a default.
- Turborepo, *Running tasks*, *Configuring tasks* and *Caching*, last updated 2026-12-04 to 2026-12-07 — package and task graphs, filters, `dependsOn`, inputs and outputs, cache hashes, dry runs and remote cache. https://turborepo.dev/docs/crafting-your-repository/running-tasks, https://turborepo.dev/docs/crafting-your-repository/configuring-tasks, https://turborepo.dev/docs/crafting-your-repository/caching — accessed 2026-12-08. Turborepo 2.11.14 is the reference anchor.
- Nx, *Run Only Tasks Affected by a PR* and *Explore your Workspace*, living documentation — project and task graphs, task-based affected in Nx 24, base and head, `--explain`, lockfile behavior, legacy affected and JSON graph export. https://nx.dev/docs/features/ci-features/affected, https://nx.dev/docs/features/explore-graph — accessed 2026-12-08. Nx 24.1.1 is the reference anchor.
- npm, *Workspaces*, CLI v11.21.3 documentation, last edited 2026-02-11, and Yarn, *Workspaces* — `workspaces` field, symlinking, `workspace:` protocol, constraints and topological `foreach`. https://docs.npmjs.com/cli/v11/using-npm/workspaces, https://yarnpkg.com/features/workspaces — accessed 2026-12-08.
- Changesets, *Version and Changelogs*, v3.1.0 documentation, and release-please README — changeset-based monorepo versioning and changelogs; release PRs from Conventional Commits and manifest-based multi-package releases, without publishing to package managers. https://changesets.dev/, https://github.com/googleapis/release-please — accessed 2026-12-08. release-please 17.12.0 is the reference anchor.
- Cargo, *Workspaces*, The Cargo Book, and Go, *Modules Reference* — workspace members, shared manifests and lockfiles, `go.work`, `GOWORK` and workspace mode. https://doc.rust-lang.org/cargo/reference/workspaces.html, https://go.dev/ref/mod — accessed 2026-12-08. Bazel visibility is covered in `monorepo-structure`.

Task-runner and package-manager behavior changes between majors. Re-check the installed version, the configuration schema and the affected-selection semantics before making a version-specific claim.

## Reference map

| File | Load when |
|---|---|
| [Repository graph](references/repository-graph.md) | You need the node and edge taxonomy, graph invariants, a read-only graph procedure or cycle diagnosis. |
| [Selection and composition](references/selection-and-composition.md) | You are choosing a child capability, deciding monorepo versus polyrepo, or planning fresh adoption or migration. |
| [Release coordination](references/release-coordination.md) | You are choosing fixed or independent versions, wiring changesets or release-please, or proving publish order. |
| [Failure modes](references/failure-modes.md) | A graph, affected, cache, ownership or release symptom needs a diagnosis sequence and a safe recovery. |
| [Sources](references/sources.md) | You need the dated register, version boundaries or the evidence-recording template. |

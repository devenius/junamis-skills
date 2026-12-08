---
name: monorepo-structure
description: "Decide and enforce app, service and package boundaries in a monorepo: shared types and contracts, dependency direction, public entry points, deep-import rules, CODEOWNERS and review routing, and generated code placement. Use when apps import each other, a shared package becomes a dumping ground, consumers reach into src, or ownership does not match the graph. Does not own workspace-manager syntax or task-runner configuration."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: monorepo
  category: developer-tooling
  kind: capability
---

# Monorepo structure and boundaries

## Purpose and activation

Structure is the set of decisions that stops a repository from becoming an entangled monolith: what is an app, a service, a package or a contract; which direction dependencies may point; what each node exposes; where shared types and generated code live; and who reviews a change. The outcome is a small, explicit public surface per node and a dependency rule that fails in review rather than in production.

Activate this skill when:

- Two apps import each other's internals, a package imports an app, or a "shared" or "utils" package has become unrelated code.
- Consumers import `src/` files or relative paths across package boundaries instead of a public entry point.
- Shared types, API schemas or generated clients have no owner, live in several places, or break a consumer nobody asked to review.
- `CODEOWNERS` is missing, too broad, shadowed by a later pattern, or generated code is hand-edited or committed in the wrong node.

Do not activate for the workspace manager's linking rules, the task runner's `dependsOn` or cache keys, or a single package's runtime `exports` mechanics. Those are separate concerns.

## When not to use

| Task | Use instead |
|---|---|
| Configure pnpm/npm/Yarn workspaces, `workspace:` ranges, catalogs, hoisting, lockfile ownership or publish order | `monorepo-workspaces`. |
| Configure Turborepo/Nx/Bazel tasks, inputs, outputs, cache keys or affected selection | `monorepo-builds`. |
| Design per-deployable artifacts, environment isolation, contract tests or migration sequencing | `monorepo-deployment`. |
| Fix one package's ESM/CommonJS shape, `exports` map, declaration output or packed file set, or choose whether the repository should exist at all | `nodejs-packaging`, `typescript-configuration` and the `monorepo` family. |
| Move directories, edit `CODEOWNERS`, publish or deploy | The user performs these actions after review. |

## Project discovery

Read the repository before drawing boundaries. Record the source file for each answer.

| Area | What to find |
|---|---|
| Nodes and consumers | Every app, service, package, contract, tooling package and test fixture, with its root and its real consumers. |
| Dependency edges | Declared dependencies, dev and peer edges, path aliases, implicit codegen edges, existing cycles and the specifiers consumers use. |
| Contracts and generated code | Shared types, schemas, generated clients, their producers, consumers, output paths and review owners. |
| Ownership | `CODEOWNERS` location, patterns, team names, review rules and files with no owner. |
| Baseline | Current import violations, entry-point failures and ownership gaps, captured read-only. |

```bash
# Read-only inventory examples; adapt to the detected tools.
git ls-files '*package.json' '*CODEOWNERS*'
rg -n "from ['\"].*/src/|require\(['\"].*/src/" --glob '!node_modules' .
rg -n "@[a-z0-9-]+/[a-z0-9-]+/(src|dist|internal)" --glob '!node_modules' .
```

Do not treat a monorepo tool's project list as the boundary model. Nx detects projects from `project.json` or workspace `package.json` files and derives dependencies from source, installed packages and TypeScript configuration; Cargo treats path dependencies as workspace members; Go workspace mode can include modules that are not in one another's `go.mod`. The boundary decision must be written down independently of what a tool happens to infer today.

## Workflow

1. **Inventory nodes and consumers.** Classify each node by deployability and by who consumes it. A node with no independent consumer is a candidate for staying inside its current package.
2. **Write the intended direction and choose the boundary type.** Name the layers and allowed edges first, then decide whether the concern is a contract, a library, an app-local module or a generated client. Do not create a package by reflex.
3. **Define the public surface.** Give each package one documented root entry and only the subpaths that consumers genuinely need. Treat the surface as an API with compatibility consequences.
4. **Place shared types, contracts and generated code.** Put the producer, the schema and the generated artifact in one owned node; decide whether output is committed, and never let a consumer hand-edit it.
5. **Encode the rules.** Add an import-boundary check, package visibility rule or graph constraint that matches the written model. Add exceptions with an owner and expiry date.
6. **Route review.** Map each node and each contract edge to a `CODEOWNERS` pattern. Ensure the contract producer and a consumer representative both review breaking changes.
7. **Migrate, verify and report.** Add the public entry point, move one consumer, verify it, then remove the old path. Re-read the graph, check ownership coverage, and state what remains unenforced.

### Boundary model

| Node | Purpose | May own | Must not own |
|---|---|---|---|
| Application | User-facing deployable | Routing, screens, app-specific state and composition | Reusable domain rules that another app needs |
| Service | Deployable backend or worker | Its API, persistence and runtime configuration | Another service's source or an app's UI |
| Package or library | Reusable code with an independent consumer | A focused capability and its tests | App configuration, routes or deployment secrets |
| Contract | Shared types, schemas and generated clients | The contract and its compatibility rules | Business workflows, database access or UI |
| Tooling or fixture | Build, lint, test and release support, or test-only data | Configuration, scripts and test helpers | Runtime application code |

### Allowed dependency matrix

| Consumer → | App | Service | Package | Contract | Tooling | Fixture |
|---|---|---|---|---|---|---|
| App | No | Via API only | Yes | Yes | Build-only | Test-only |
| Service | No | Via network only | Yes | Yes | Build-only | Test-only |
| Package | No | No | Yes, acyclic | Yes | Build-only | Test-only |
| Contract | No | No | No runtime | No runtime | Build-only | No |
| Tooling | No | No | Build-only | Build-only | Yes | No |
| Fixture | Test-only | Test-only | Yes | Yes | Yes | Yes |

"Via API" or "via network" means a documented request boundary, not a source import. A package may depend on another package, but the graph must stay acyclic. A contract must remain a leaf so every consumer can adopt it without pulling in a framework.

### Shared code placement

| Shared concern | Place it in | Avoid |
|---|---|---|
| Pure types or interfaces | Contract package | Copying the same type into each app |
| Runtime schema and parser | Contract package with its runtime dependencies isolated | A schema in one app and a duplicate parser in another |
| Generated API client | A generated package owned by the API producer | A hand-edited client inside each consumer |
| UI components | A design-system package with an explicit public surface | Importing one app's components into another |
| Business rule used by two apps | An owned domain package | A generic `utils` package with no domain |
| Helper used by one app | Inside that app | Premature extraction into a package |
| Build or test configuration | A tooling package | Copying the same config into every package |

### Public entry points

- One documented root entry per package is the default. Add a subpath only when a consumer needs it and the package can support it as a contract.
- Internal files are not public. A consumer must not import `src/`, `dist/`, a relative path that escapes the package, or a path alias only the producer understands.
- Types and runtime must agree at every public entry. The public surface is what semver applies to: removing or changing a documented entry is breaking, adding one is usually additive.
- Enforcement can be the package's `exports` map, a tag-based import rule, Bazel visibility, a graph constraint or review. Use at least one automated rule per boundary that matters.
- Exceptions need a reason, an owner, an expiry date and a removal issue. A permanent allowlist is a boundary that no longer exists.

### Ownership and review routing

| Change | Required reviewer |
|---|---|
| Root workspace, task runner, lockfile or CI configuration | Platform or build owner |
| One app or service's runtime | Owning product team |
| A package's public API or dependency set | Package owner plus affected consumer owners |
| A contract's schema or generated client | Contract producer plus at least one consumer representative |
| Generated code | Producer owner; the diff is reviewed as generated output |
| `CODEOWNERS` or review policy | Repository administrator |
| Release configuration or credentials | Release owner |

`CODEOWNERS` is a routing mechanism, not an accountability model. GitHub searches `.github/`, the root and `docs/` in that order and uses the first file it finds; the last matching pattern wins; owners need write access; negation is not supported. Put the most specific package and contract patterns after broad defaults, and give the `CODEOWNERS` file itself an owner.

### Generated code placement

| Case | Location | Commit it? | Owner |
|---|---|---|---|
| Generated from a local schema for one package | That package's generated directory or build output | Only if the build cannot regenerate reproducibly | Producing team |
| Shared client from an API contract | A dedicated generated package | Usually, with a generated header and source version | API producer |
| Build-only output | Ignored build directory | No | Build owner |
| Vendored third-party code | A vendor directory with origin and version | Yes, reviewed as a dependency | Dependency owner |
| Generated migration or fixture | The owning data or test directory | Yes, reviewed with its generator | Data or test owner |

## Correctness, security, performance and maintainability

**Correctness**

- The written dependency model and the enforced rule must agree. A rule that permits an edge the model forbids is worse than no rule because it implies review coverage that does not exist.
- A public entry is proven from a consumer that installs or resolves the package as a consumer would, not from a test importing `src/`.
- A shared contract has one producer. Two hand-maintained copies will diverge, and the divergence will surface as a runtime or type error.

**Security**

- Do not let an app import another app's server-only module, secrets loader or authentication internals. Boundary erosion becomes a privilege boundary defect.
- Keep private packages private, and review generated clients for embedded endpoints, tokens or debug settings before they enter a shared package.
- Treat `CODEOWNERS` changes as security-relevant: a broad pattern can remove the reviewer who would catch a dangerous change.

**Performance**

- Boundaries affect build and runtime cost. A barrel that re-exports the world delays startup and defeats tree shaking; prefer explicit entries for hot paths.
- Splitting one package into many small packages increases install and task-graph overhead. Split when there is an independent consumer, owner or release boundary, not for aesthetics.

**Maintainability**

- One concern per package, one owner per package, one documented entry per package. Names should describe the capability, not the team or the folder.
- Keep contract packages small. A contract that imports a framework or a database driver is no longer a contract.
- Prefer an app-local module over a package when only one app consumes it. Extract on the second real consumer.

**Operations**

- A boundary change can alter deployable contents. Verify the packed or built artifact of every affected node, not only the type check.
- Keep the previous entry point working through a deprecation window when consumers cannot migrate at once.
- When ownership changes, update `CODEOWNERS` and branch protection together; otherwise review routing silently lags the graph.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| App-to-app import | One app imports another app's component, route or server module | Move the shared part to a package or contract, add a rule that forbids the edge, and migrate consumers. |
| Contract dumping ground | The contract package accumulates workflows, database code or UI | Split runtime concerns into owned packages; leave types and schemas as the leaf contract. |
| Deep import | A consumer imports `src/`, `dist/`, or a path escaping the package | Add or fix the public entry, update the consumer, then block the internal path. |
| Shadowed ownership | A later `CODEOWNERS` pattern removes the intended reviewer | Reorder or narrow patterns; test with a file-level ownership check. |
| Ownership gap | A package has no owner or requires every team | Assign one accountable owner and named consumer reviewers. |
| Generated drift | Generated output differs from a fresh run, or is hand-edited | Regenerate, diff, restore the producer and add a reproducibility check. |
| Mini-app package | A package has routes, app configuration or deployment secrets | Move app concerns back to the app; keep the package a library. |

## Verification and completion criteria

Use project-native checks and record the result. These are read-only or local verification steps; the user performs structural moves.

```bash
# Adapt to the detected tool; examples only.
pnpm exec nx graph --file=/tmp/opencode/project-graph.json
rg -n "from ['\"][^'\"]*/src/" --glob '!node_modules' .
git ls-files '*CODEOWNERS*'
```

Check before completion:

- Every node has a type, a documented public entry and one owner; the enforced rule matches the written matrix, and every exception has an owner and an expiry.
- No production code imports another app's internals, a package's `src/`, or a generated file's unexported path.
- `CODEOWNERS` routes every package and contract to a real team with write access; the file itself has an owner.
- Shared types and clients have one producer and at least one consumer test that imports the public entry, and the import scan, graph export and ownership check are recorded with unrun checks listed.

Complete when the boundary model is written, the public surface of each node is explicit, the enforcement and ownership rules agree, and a consumer has been verified against the public entry rather than an internal path.

## Related first-party skills

- `monorepo` — parent for repository shape and release strategy; `monorepo-workspaces`, `monorepo-builds`, `monorepo-deployment` — workspace linking, task graph and artifact/environment boundaries behind this structure.
- `nodejs-packaging`, `typescript-configuration` — `exports`, module format, packed file set and declaration behavior for one package.
- `api-design`, `api-design-versioning`, `software-architecture`, `software-engineering-code-review` — contract shape, compatibility policy, component boundaries and review severity.
- `git-workflow`, `testing`, `testing-integration`, `security`, `security-secrets` — review mechanics, consumer tests, privilege boundaries and secret handling.
- `package-managers` (planned), `rust` (planned), `go` (planned), `java` (planned) — language-specific workspace and visibility mechanics.

If a named skill is planned or unavailable, apply this skill's method and record the gap.

## External recommendations

None. No external skill, folder template, boundary preset, lint configuration or `CODEOWNERS` generator is recommended or bundled. A template encodes another repository's team topology and toolchain, which is exactly the context this skill must discover. The first-party fallback is this skill, its references and the detected tools' official documentation. If the project already uses an external boundary guide, cite its exact version and check that its rules match the written model before adopting any configuration.

## Sources

- GitHub, *About code owners*, living documentation — `CODEOWNERS` locations, last-match precedence, write-access requirement, unsupported syntax and branch protection. https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners — accessed 2026-12-08.
- Nx, *Enforce Module Boundaries* and *Explore your Workspace*, living documentation — tag-based constraints, non-JavaScript conformance and graph derivation from source, dependencies and TypeScript configuration. https://nx.dev/docs/features/enforce-module-boundaries, https://nx.dev/docs/features/explore-graph — accessed 2026-12-08. Nx 24.1.1 is the reference anchor.
- Bazel, *Visibility* — target visibility, public/private, package and subpackage grants, package groups, transitive visibility and load visibility. https://bazel.build/concepts/visibility — accessed 2026-12-08. Load visibility is available as of Bazel 6.0.
- Node.js, *Modules: Packages*, v26 documentation — `exports` and encapsulation as an enforcement mechanism for public entry points. https://nodejs.org/api/packages.html — accessed 2026-12-08. Use the project's Node line; older lines differ.

Boundary tooling, tag syntax and ownership features differ by platform and version. Confirm the installed tool and hosting edition before making a version-specific claim.

## Reference map

| File | Load when |
|---|---|
| [Boundaries](references/boundaries.md) | You are classifying nodes, choosing a boundary type, writing the allowed matrix or planning a boundary migration. |
| [Dependency direction](references/dependency-direction.md) | You need the direction model, cycle handling, shared-type and contract rules, or deep-import enforcement. |
| [Entry points and ownership](references/entry-points-and-ownership.md) | You are designing public entry points, generated-code placement, `CODEOWNERS` patterns or review routing. |
| [Failure modes](references/failure-modes.md) | A boundary violation, ownership gap or generated-code drift needs diagnosis and a safe fix. |
| [Sources](references/sources.md) | You need the dated register, version boundaries or the evidence-recording template. |

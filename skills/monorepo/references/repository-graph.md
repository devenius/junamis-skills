# Repository graph: nodes, edges and invariants

## When to load this reference

Load when you must inventory a repository, explain why a change did or did not reach a consumer, decide whether a folder is really a package, or diagnose a cycle. Use it with the main skill; the task-runner's own graph configuration belongs to `monorepo-builds`.

## Graph vocabulary

A repository graph has nodes and edges. A node is a unit of build, publish, deploy or ownership. An edge is a dependency that can change what is built, published, deployed or reviewed.

| Term | Meaning | Not the same as |
|---|---|---|
| Project | A task-runner's unit with targets and configuration | A directory or a published package |
| Package | A manifest with a name and version boundary | Every folder inside it |
| Deployable | An artifact that reaches an environment | A package that is only imported |
| Workspace | The set of projects the package manager links | The whole repository |
| Contract | A shared type, schema or client that crosses a boundary | A general utility package |

Nx distinguishes a project graph from a task graph: projects and their dependencies form one graph, and tasks with their ordering form another. Turborepo similarly derives a package graph from workspace packages and applies task definitions on top. Do not use the task graph as a substitute for the package graph; ordering can exist without a real code dependency.

## Node classification rules

| Question | If yes | If no |
|---|---|---|
| Does it produce an artifact that is deployed or published? | Deployable: app, service, CLI or package | Library or support node |
| Does another workspace node import it at build or runtime? | Shared node | Leaf or repository-local tool |
| Does it contain only types, schemas or generated clients? | Contract node | Ordinary package |
| Is it used only to build, test, lint or release? | Tooling node | Runtime node |
| Is it imported only by tests? | Test fixture | Production package |

A folder becomes a package when it has its own manifest, version, dependency set or publish target. A folder that only groups source files is a module inside a package, not a node. Creating a package for every folder inflates install, build and ownership cost without adding a boundary.

## Edge taxonomy

| Edge | Declared in | Affects build output | Review question |
|---|---|---|---|
| Runtime | `dependencies` | Yes | Is the version range compatible with the consumer's runtime? |
| Development or build | `devDependencies` or task configuration | Sometimes | Does the published artifact accidentally require it? |
| Peer | `peerDependencies` and host manifest | Yes, at the consumer | Who supplies it, and which range is supported? |
| Implicit | Codegen, path alias, environment or configuration | Yes, if output changes | Why is this edge not in a manifest? |
| Deployment | Pipeline or environment definition | No code, but order | Which artifact must exist first? |
| Review | `CODEOWNERS` or review policy | No | Who is accountable, not who is technically linked? |

An implicit edge that changes output is a cache and correctness defect. Either declare it, feed it into the task hash, or remove the coupling. A review edge is not a build edge and must not be used to justify a build dependency.

## Graph invariants

Check these before optimizing tasks or CI:

- Every node has a type, a manifest where applicable, and one accountable owner.
- Every deployed node reaches only packages and contracts, never another deployable's source.
- Every runtime edge is declared in the manifest that ships.
- No cycle exists across runtime edges. A development-only cycle is still a warning sign and needs a reason.
- Every contract node is a leaf with respect to runtime frameworks and application code.
- Every generated node has a reproducible producer and a declared output location.
- Every build-relevant implicit edge appears in the task inputs.
- No package is reachable only through hoisting or a path alias.

## Read-only graph procedure

Use only tools the repository already has. Record the command, version and artifact.

```bash
# Nx: export the project graph without running tasks.
pnpm exec nx graph --file=/tmp/opencode/project-graph.json

# Turborepo: show the task plan without executing it.
pnpm exec turbo run build --dry=json

# Package manager: list workspace packages and their direct dependencies.
pnpm list --recursive --depth -1

# Manifests and ownership files under version control.
git ls-files '*package.json' '*Cargo.toml' 'go.mod' '*CODEOWNERS*'
```

For Nx, the project graph is derived from source code, installed dependencies and TypeScript configuration, so an import that resolves through a path alias can create an edge that no manifest declares. For a package-manager workspace, the installer's cycle warning is evidence of a cycle even when the task runner tolerates it. For Cargo, path dependencies inside the workspace become members automatically. For Go, `go.work` can add modules to the workspace without changing any module's own `go.mod`.

## Reading the graph artifact

When exporting a graph, label nodes by kind and deployability, not only by name. Useful columns:

| Column | Why it matters |
|---|---|
| Node | Stable name used by the task runner and registry |
| Kind | App, service, package, contract, tooling, fixture |
| Deployable | Determines artifact and environment ownership |
| Direct dependencies | Shows declared edges only |
| Reverse dependencies | Shows blast radius of a change |
| Owner | Shows who must review |
| Release unit | Shows what version moves with what |

A graph with many edges into one "shared" node is a warning. Either the shared node is genuinely a platform contract, or it is a dumping ground that makes every change global.

## Cycle diagnosis

1. Identify the smallest set of nodes in the cycle from the graph export or installer warning.
2. Determine which edge is runtime and which is only for types, tests or build tooling.
3. Move the shared part into a leaf package or contract package.
4. If the nodes are genuinely inseparable, merge them rather than keeping a cycle.
5. If the cycle is a deliberate event or callback relationship, replace the code edge with a contract or message boundary.
6. Re-export the graph and prove the cycle is gone before changing CI selection.

Do not silence a cycle with a task-runner or installer flag unless the project has accepted the undefined ordering and documented the consequence. A hidden cycle returns as a flaky build or a missed dependent.

## Overlays for CI, release and ownership

The package graph is necessary but not sufficient. Keep three overlays:

- **CI overlay.** Which tasks run for which node, which paths select them, and which reverse dependents are required.
- **Release overlay.** Which nodes share a version, which publish independently, and which registry each targets.
- **Ownership overlay.** Which team reviews each node and which contract changes need consumer approval.

A node that appears in the package graph but in no overlay is unmanaged. A node that appears in an overlay but not the package graph is stale configuration.

## Reporting template

State: repository and revision inspected; tools and versions; node count by kind; deployable list; cycles found; undeclared or implicit edges; nodes without owners; graph artifact location; commands run; what could not be inspected. Never say "the graph is clean" without the export or command that supports it.

## Sources

- Nx, *Explore your Workspace*, living documentation — project graph, task graph, source-derived dependencies and JSON export. https://nx.dev/docs/features/explore-graph — accessed 2026-12-08.
- Turborepo, *Running tasks* and *Caching*, last updated 2026-12-04 and 2026-12-07 — package graph, task graph, filters and dry-run output. https://turborepo.dev/docs/crafting-your-repository/running-tasks, https://turborepo.dev/docs/crafting-your-repository/caching — accessed 2026-12-08.
- pnpm, *Workspaces*, living documentation — workspace linking and cyclic workspace dependency warnings. https://pnpm.io/workspaces — accessed 2026-12-08.
- Cargo, *Workspaces*, The Cargo Book — path dependencies and automatic workspace membership. https://doc.rust-lang.org/cargo/reference/workspaces.html — accessed 2026-12-08.
- Go, *Modules Reference* — `go.work`, `GOWORK` and workspace mode. https://go.dev/ref/mod — accessed 2026-12-08. Retrieved 2026-12-08.

# Task graph and task contracts

## When to load this reference

Load this when defining or reviewing `dependsOn`, topological order, `inputs` and `outputs`, cacheability, persistent tasks or watch behavior; when the runner is being chosen or replaced; or when a task runs in the wrong order or not at all.

## Graph model

A monorepo task graph has two node types and three edge types.

| Element | Meaning |
|---|---|
| Package node | A workspace package or project |
| Task node | `package#task`, e.g. `web#build` |
| Dependency edge (`^task`) | The same task in every package dependency must finish first |
| Same-package edge (`task`) | Another task in the same package must finish first |
| Arbitrary edge (`pkg#task`) | A named task in a named package must finish first |

Topological order is a consequence of these edges. It is not the same as affected selection: an edge says what must run before what; selection says which nodes are relevant to a change.

## Runner mapping

| Concept | Turborepo 2.x | Nx 24.x | Bazel | Make |
|---|---|---|---|---|
| Task definition | `tasks` in `turbo.json` | `targets` in `project.json`/`package.json`, plus `targetDefaults` | Rule in `BUILD` | Target with a recipe |
| Dependency edge | `dependsOn: ["^build"]` | `dependsOn: ["^build"]` | Rule attributes / declared inputs | Prerequisites |
| Same-package edge | `dependsOn: ["build"]` | `dependsOn: ["build"]` | Another target in the same package | Another target |
| Explicit cross-package edge | `web#lint` depends on `utils#build` | Object form with `projects` | Label dependency | Path prerequisite |
| Outputs | `outputs` globs | `outputs` paths/globs | Declared outputs | Files produced by the recipe |
| Inputs | `inputs`, `$TURBO_DEFAULT$`, `$TURBO_ROOT$` | `inputs`, `namedInputs` | Declared source and generated inputs | Prerequisites (timestamps only) |
| Caching | `cache` plus local/remote cache | `cache: true` plus local/remote cache | Action cache and optional remote cache | None built in |
| Persistent task | `persistent: true` | `continuous: true`, plus `readyWhen` | Long-running `bazel run` target, not a graph dependency | Background process outside the graph |

Do not translate a key literally between runners. The same word can mean package-level or task-level selection, and defaults differ by major.

## Task contract template

For every task record:

| Field | Question |
|---|---|
| Name | What is the stable task name? |
| Command | What exact command runs, with which arguments? |
| Inputs | Which source, config, generated and external files does it read? |
| Outputs | Which files must exist after a successful run and are consumed later? |
| Environment | Which values change the output, and which are only passed through? |
| Cacheable | Can two runs with the same declared inputs differ? If yes, why cache it? |
| Persistent | Does it exit? If not, how does a dependent know it is ready? |
| Resources | CPU, memory, ports, databases or shared directories it needs exclusively |
| Owner | Who reviews changes to this contract? |

A task with an empty or missing `outputs` list still caches logs in some runners. That is useful for lint and type-check tasks and dangerous for build tasks whose files are needed later.

## Outputs

- Declare every file a downstream task or deployable consumes.
- Keep outputs inside the repository root. A runner that refuses to cache escaping paths is protecting correctness.
- Exclude caches, temporary directories and files that are recreated cheaply.
- Do not let two tasks write the same directory unless the runner can attribute the files safely.
- Compare a cold output tree with a restored output tree after any output change.

## Persistent and watch tasks

A persistent task does not exit. Treating it as a normal dependency deadlocks the graph.

| Pattern | Correct shape |
|---|---|
| Dev server needed by end-to-end tests | Mark the server persistent/continuous and give the test a readiness signal or explicit wait |
| Watcher rebuilds on change | Keep it out of the CI graph; use a normal build for CI |
| Multiple servers on fixed ports | Serialize or assign ports; do not rely on scheduling luck |
| Server crash during tests | Fail the dependent task; do not treat "process started" as ready |

Readiness is not "the command was spawned". Use a health probe, a port check, a log line or the runner's readiness mechanism. State the timeout and what happens when it expires.

## Cycles

A cycle means the declared graph has no valid order. Common causes:

- Two packages import each other's source.
- A shared package depends on an app for types.
- A test task depends on a build that depends on the test task.
- A generated-code task depends on the package that consumes its output.

Break the cycle at the package boundary or split the shared piece into a lower-level package. Do not hide it with `ignoreWorkspaceCycles`, a lower concurrency or a manual order. Those settings change the symptom, not the graph.

## Design rules

1. Express data flow, not org chart. A task edge should exist because output or ordering is required.
2. Prefer same-package edges for build-before-test and dependency edges for dependency-before-dependent.
3. Keep root tasks explicit. A root script that touches every package is a global dependency for hashing and selection.
4. Do not add an edge "for safety" without an input or output that justifies it; it slows every run.
5. Keep generated code in the graph. A generated file that appears from nowhere is an undeclared input.
6. Review task config like code. It changes what CI proves.

## Verification

- Print the resolved graph before running: `turbo run <task> --dry=json`, `nx show project <name>`, `nx graph`, `bazel query`, or `make -n`.
- Confirm each task's dependencies appear before it and each output is consumed by something.
- Remove one edge and confirm the expected task is no longer ordered; restore it.
- Run a cold build, then a warm build, and compare the output tree.
- For persistent tasks, start the graph and confirm the dependent waits for readiness rather than the spawn event.

## Sources

- Turborepo, *Configuring turbo.json* (accessed 2026-12-08): https://turborepo.com/docs/reference/configuration — `tasks`, `dependsOn` forms, `outputs`, `inputs`, `cache`, `persistent`, `with`.
- Turborepo, *Caching* (accessed 2026-12-08): https://turborepo.com/docs/crafting-your-repository/caching — outputs, logs, determinism and hash inputs.
- Nx, *Project Configuration* (accessed 2026-12-08): https://nx.dev/reference/project-configuration — targets, `dependsOn`, `outputs`, `parallelism`, `continuous`, `readyWhen`.
- Nx, *Cache Task Results* (accessed 2026-12-08): https://nx.dev/features/cache-task-results — cacheable targets and side-effect-free requirements.
- Bazel, *Build programs with Bazel* (accessed 2026-12-08): https://bazel.build/run/build — loading, analysis and execution phases.
- GNU Make 4.4.1 manual (accessed 2026-12-08): https://www.gnu.org/software/make/manual/make.html — prerequisites, phony targets and parallel execution.

Config keys and task semantics differ by runner major. Confirm the installed version before quoting a key.

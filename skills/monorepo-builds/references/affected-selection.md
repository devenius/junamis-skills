# Affected selection and CI change detection

## When to load this reference

Load this when CI runs too much or too little, when `--affected` or `nx affected` selects the wrong tasks, when choosing base and head commits, or when you must prove that a shared-package change reaches every consumer.

## Two different questions

| Question | Mechanism | Failure |
|---|---|---|
| What must run, given what changed? | Selection from a change set and the graph | A required task is omitted |
| What can be skipped because its inputs are unchanged? | Cache lookup by key | A stale result is restored |

Selection and caching are complementary but independent. A perfect cache does not fix a missing task, and a broad selection does not fix an unsound key.

## Base and head

Selection compares two revisions or a set of changed files.

| Choice | Good for | Risk |
|---|---|---|
| Merge base with the target branch | Pull request changes | Needs enough history and a correct target ref |
| Last successful commit on the main branch | Push builds and long-lived branches | A failed run can widen the set; a skipped run can narrow it |
| Fixed main tip | Simple setups | Re-selects the same work on every push |
| Explicit file list | Environments without Git or for tests | Easy to forget a file class |

Record base and head in the job output. A selection with unknown refs is not evidence.

Shallow checkouts are a common cause of an empty or oversized set: the merge base is unavailable, so the tool falls back to a different comparison. Fetch enough history for the chosen strategy.

## Runner behavior

### Turborepo

- `--affected` selects tasks for changed packages; with the relevant future flag it can select at task-input level.
- Git-range `--filter` filters by package by default; task-level behavior is behind a future flag.
- A change to the root `package.json`, `turbo.json`, lockfile or `globalDependencies` selects all tasks regardless of task inputs.
- `--dry=json` shows the selected tasks and hashes without running them.

### Nx

- `nx affected -t <targets>` selects tasks whose inputs include a changed file, then the tasks that read their outputs.
- Nx 24 defaults to task-based affected. Nx 23 and earlier were project-based; `affected.legacy` preserves the old behavior after migration.
- `--base` and `--head` set the comparison; `NX_BASE` and `NX_HEAD` do the same for a job.
- `--explain` prints why tasks are affected without running them.
- `dependsOn` alone does not make a dependent task affected. Its `inputs` must include the changed file, or it must read the dependency's declared outputs.
- A lockfile change affects every task by default unless the workspace opts into dependency-update scoping.

### Bazel

Bazel has no built-in "affected" command. Options:

- Build a target pattern and let the action graph decide what executes.
- Use `bazel query` and `rdeps` to compute reverse dependencies from changed files or targets.
- Map changed paths to targets in CI and pass the resulting labels.
- Use remote cache and remote execution so unchanged actions are cheap even when the target set is broad.

The action graph is precise for declared inputs. It cannot see an undeclared file read.

### Make and package-manager recursive runs

Make compares timestamps and has no change set; a wrapper script or CI path filter must decide what to invoke. `pnpm -r` and `npm --workspaces` run by package selection, not by changed files. Neither provides task-level affected selection.

## Reverse dependencies

Selection must include consumers, not only changed packages.

Example graph:

```text
web ──► ui ──► tokens
api ──► tokens
docs (independent)
```

| Change | Minimum selected set |
|---|---|
| `tokens` source | `tokens`, `ui`, `web`, `api` |
| `ui` source | `ui`, `web` |
| `web` only | `web` |
| Root lockfile | All packages that can resolve the changed dependency |
| `docs` content | `docs` |

If the tool selects only the changed package, it is filtering by path, not by graph. Fix the graph or use a reverse-dependency filter.

## Task-level versus package-level

| Level | Behavior | When it is appropriate |
|---|---|---|
| Package-level | Any change in a package selects all of that package's tasks | Simple, conservative, more work |
| Task-level | A task is selected only if a changed file matches its inputs | Efficient, requires accurate inputs and outputs |

Task-level selection is only as good as the declared inputs. A test task that lists only `{projectRoot}/**/*` will miss a change in a dependency's source unless it also includes the dependency's production inputs. A build that writes to `dist` without declaring it as an output cannot make a consumer's task affected through that output.

## Synthetic change tests

Do not trust a selection rule you have not exercised. On a scratch branch:

1. Change a leaf source file; record selected tasks. Expect only that package and its consumers.
2. Change a shared package; record selected tasks. Expect every consumer.
3. Change a root config or lockfile; expect all tasks or a documented scoped set.
4. Change a test-only file; expect test tasks but not production builds, if inputs are modeled that way.
5. Change only a README; expect no build tasks if documentation is excluded.
6. Add a new package; expect it to enter the graph and be selected.
7. Delete a package; expect references to fail the build rather than silently disappear.

Record the command, base, head and selected set for each.

## CI integration

- Install once, then run the selected tasks.
- Keep a required aggregate check so a matrix cannot pass with a silent gap.
- Do not let a path filter skip a required check for a change class that needs it.
- Fetch the history needed for the base comparison.
- Record the selected set and the cache hits in the run summary.
- On a release build, run the full set or verify that the affected set is complete for the release scope.

## Common mistakes

| Mistake | Effect | Fix |
|---|---|---|
| Comparing against a moving `main` on every push | Same work selected repeatedly | Use the last successful commit or merge base |
| Shallow clone | Merge base missing; selection wrong | Fetch depth or full history |
| Lockfile change treated as leaf-only | Consumers skipped | Treat dependency resolution changes as global or scope them explicitly |
| Root config excluded | Build behavior changes but nothing reruns | Include root config in global inputs |
| Generated files ignored | Build uses stale generated output | Make generation an explicit task and input |
| Test selection based only on test paths | Cross-package breakage missed | Include dependency production inputs |
| No synthetic check | Selection drift goes unnoticed | Add the change matrix above |

## Sources

- Turborepo, *Configuring turbo.json* (accessed 2026-12-08): https://turborepo.com/docs/reference/configuration — `--affected`, filters, future flags, global dependencies and lockfile behavior.
- Turborepo, *Caching* (accessed 2026-12-08): https://turborepo.com/docs/crafting-your-repository/caching — global and task hash inputs and the relationship between affected selection and hashing.
- Nx, *Run Only Tasks Affected by a PR* (accessed 2026-12-08): https://nx.dev/ci/features/affected — base and head, input-based selection, `--explain`, `.nxignore`, lockfile behavior and legacy mode.
- Nx, *Project Configuration* (accessed 2026-12-08): https://nx.dev/reference/project-configuration — `inputs`, `namedInputs`, `outputs`, `dependsOn`.
- Bazel, *Query guide* (accessed 2026-12-08): https://bazel.build/query/guide — target patterns and reverse-dependency queries.
- Bazel, *Build programs with Bazel* (accessed 2026-12-08): https://bazel.build/run/build — target patterns and action graph execution.

Flags and defaults change by runner major. Confirm the installed version and record the exact command used.

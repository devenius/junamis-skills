# Monorepo failure modes and recovery

## When to load this reference

Load when install, task execution, affected selection, caching, ownership or publishing behaves differently from the graph, or when a change must be classified as safe, risky or destructive. Pair it with the specific capability reference; this file supplies the diagnosis order and the safety boundary.

## Diagnosis order

Work from the most fundamental layer outward:

1. **Install reproducibility.** Does a frozen install from the committed lockfile resolve one dependency tree?
2. **Graph correctness.** Are runtime edges declared, cycles absent and reverse dependents visible?
3. **Ownership.** Does every node have an accountable owner and a review path?
4. **Task ordering.** Do dependencies build before dependents, and are persistent tasks excluded from ordering?
5. **Cache inputs.** Does the key include source, configuration, lockfile, environment and tool versions that change output?
6. **Affected selection.** Does the base and head comparison select the changed nodes and their dependents?
7. **Release order.** Is every dependency resolvable before its dependent publishes?
8. **Deployment.** Does each environment receive the intended artifact with the intended configuration?

Skipping a layer hides the cause. A cache "fix" cannot repair a missing graph edge.

## Failure table

| Failure | Detection | Recovery | Safety |
|---|---|---|---|
| Phantom dependency | A strict install, isolated package or packed tarball fails while the workspace passes | Declare the dependency, remove the hoisting assumption, add an import rule, rebuild from clean | Safe to fix in a branch |
| Runtime cycle | Installer warning, undefined task order, or graph export shows the cycle | Extract a leaf, merge inseparable nodes, or introduce a contract boundary | Requires a design decision |
| Undeclared implicit edge | Output changes without a manifest or task-input change | Declare the edge, add it to inputs, or remove the coupling | Safe if scoped |
| Missed dependents | Shared-package change does not select consumers | Fix reverse-dependency selection, add the aggregate check, prove with a synthetic change | Safe in CI configuration |
| Global invalidation | Lockfile or root config selects every node | Identify the global input; narrow only if correct; document accepted full runs | Risk of skipping work |
| False cache hit | Changed config or environment reuses old output | Invalidate the cache, add the input, compare cold and warm runs | Do not trust the cached artifact until proven |
| Cache poisoning | A privileged job consumes output written by untrusted code | Invalidate, separate cache scopes, restrict writers, rebuild from lockfile | Security incident; rotate exposed credentials |
| Publish race | Dependent version appears before its dependency | Stop publishing, publish dependency first, add topological order and dry run | Registry state must be inspected |
| Boundary erosion | App imports another app's internals or a package imports an app | Add public entry points and an enforced rule; move shared code to a package | Structural change; plan it |
| Ownership gap | No reviewer, or every change requires everyone | Assign one owner and named consumer reviewers for contracts | Process change |
| Stale generated code | Generated client or schema differs from its producer | Regenerate from the recorded producer, verify the diff, place it in the owning package | Do not hand-edit generated output |
| Unverified claim | "Affected works" or "cache hits" without evidence | Mark unverified, name the command and owner that must close it | Never present as passed |

## Safe, risky and destructive actions

| Class | Examples | Rule |
|---|---|---|
| Safe read-only | Graph export, dry run, package listing, ownership inspection, tarball inspection | Record the command and result |
| Reversible write | Add a boundary rule, add a missing manifest dependency, add a CI check | Review the diff; keep the old path until verified |
| Structural write | Move a package, change workspace globs, split an app, change versioning model | Requires owner approval and a rollback plan |
| Destructive | Delete a package, rewrite a tag, unpublish, force-push, drop a lockfile | Do not perform as a first step; require backup, known-good refs and explicit approval |

The user performs every write in the structural and destructive classes. This skill produces the plan and the verification.

## Special cases

**Monorepo with one team and one app.** A graph and task runner may be unnecessary overhead. Prove the second consumer before adding a package; keep the root scripts simple.

**Repository with several languages.** A JavaScript task runner may not model a Cargo workspace or a Go workspace. Either use a runner that does, or keep per-language task entry points and a thin CI aggregator. Do not pretend one cache covers all languages.

**Repository with generated clients.** The generator, its inputs and its output location are part of the graph. An unlisted generated output is a cache and ownership defect.

**Repository with vendored code.** Vendored code is a declared dependency with a review and update path, not an unowned folder. Record its origin, version and update owner.

**Repository with a merge queue.** A merge queue changes the base ref and may run a different check set. Verify that affected selection uses the queue's base rather than the pull request's original base.

## Reporting unverified work

Use this structure:

```text
Scope: <repository, revision, paths inspected>
Tools: <package manager, task runner, release tool, versions>
Evidence: <commands and artifacts produced>
Passed: <checks actually run>
Unverified: <checks not run and why>
Risks: <graph, cache, ownership or release risks remaining>
Next action: <exact command or decision, and who owns it>
```

Do not write "done" when the only evidence is a configuration diff. Do not write "build passes" when only a dry run or graph export was performed.

## Sources

- Turborepo, *Caching*, last updated 2026-12-07 — global and task hash inputs, dry runs, run summaries and cache troubleshooting. https://turborepo.dev/docs/crafting-your-repository/caching — accessed 2026-12-08.
- Nx, *Run Only Tasks Affected by a PR*, living documentation — task-based affected, declared inputs and lockfile behavior. https://nx.dev/docs/features/ci-features/affected — accessed 2026-12-08.
- pnpm, *Workspaces*, living documentation — workspace cycles and linking behavior. https://pnpm.io/workspaces — accessed 2026-12-08.
- Go, *Modules Reference* — workspace mode and `go.work` interactions with module selection. https://go.dev/ref/mod — accessed 2026-12-08. Retrieved 2026-12-08.

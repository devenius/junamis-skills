# Structure failure modes and recovery

## When to load this reference

Load when a boundary violation, ownership gap, entry-point leak or generated-code drift has been observed, or when a proposed structural change must be classified before anyone edits files. Use it with the main skill and the specific reference it cites.

## Diagnosis order

1. **Classify the node.** Is it an app, service, package, contract, tooling node or fixture? A wrong classification explains most boundary mistakes.
2. **Check the intended edge.** Does the written matrix allow this dependency? If not, the violation is real regardless of whether the build passes.
3. **Check the specifier.** Is the import going through a documented entry or an internal path?
4. **Check the producer.** Does the shared artifact have exactly one producer and owner?
5. **Check ownership.** Does the changed path route to the team that can judge it?
6. **Check the artifact.** Does the packed or built output still contain only intended files?

Do not start by adding an allowlist entry. That converts a design defect into permanent configuration.

## Failure table

| Failure | Detection | Recovery | Safety |
|---|---|---|---|
| App-to-app source import | Import scan or review finds one app importing another | Move the shared part to a package or contract; update consumers; forbid the edge | Structural; plan and verify |
| Package imports an app | Graph or manifest shows an upward edge | Invert the dependency; pass app context in; remove the package's app assumption | Structural |
| Contract dumping ground | Contract package gains workflows, database code, UI or framework dependencies | Split runtime concerns into owned packages; restore the contract leaf | Structural |
| Runtime cycle | Graph export or installer warning shows a cycle | Extract the shared concept, merge inseparable nodes, or introduce a contract boundary | Design decision |
| Deep import | Consumer imports `src/`, `dist/`, a relative escape or an internal namespace | Add or fix the public entry, migrate the consumer, block the path | Safe in a branch |
| Type-only leak | Types resolve from an internal path, or the packed artifact needs the source package | Move the type to a contract; align the declaration entry; test the packed consumer | Safe with packaging review |
| Generated drift | Fresh generation differs from committed output, or output was hand-edited | Regenerate, diff, restore the producer and add a reproducibility check | Reproducible before merge |
| Wrong generated owner | Consumer edits or regenerates output it does not own | Move ownership to the producer; update the path and review rule | Process and path change |
| Shadowed ownership | A later `CODEOWNERS` pattern removes the expected reviewer | Reorder or narrow patterns; verify with representative paths | Review-sensitive |
| Ownership gap | A package has no owner or requires every team | Assign one accountable owner plus consumer reviewers for contracts | Process change |
| Stale exception | An allowlist entry outlives its reason | Remove it, fix the violation, require an expiry on every new exception | Cleanup |
| Mini-app package | A package has routes, app configuration or deployment secrets | Move app concerns back to the app; keep the package a library | Structural |

## Deep-import response

1. Identify the exact specifier and the file that uses it.
2. Decide whether the imported symbol is genuinely public.
3. If yes, add a documented entry or subpath and migrate the consumer.
4. If no, move the consumer to an existing public capability or duplicate the small app-local need.
5. Add the path to the blocked set and test that it fails with a clear message.
6. Check the packed artifact, because the workspace link can hide a missing file.

Do not expose the whole `src/` directory to make one import work. That turns every internal file into an accidental contract.

## Ownership response

1. List the node's real producers and consumers.
2. Choose one accountable owner for the node.
3. Add consumer representatives only for contract or breaking-change review.
4. Write the pattern with the correct precedence and confirm the team has write access.
5. Test representative paths and the `CODEOWNERS` file itself.
6. Record the rule and re-check after the next package change.

## Generated-code response

1. Find the schema or generator input and the command or task that produces the output.
2. Regenerate in a clean tree and diff against the committed output.
3. If the diff is expected, review it as generated output and commit it with the source change.
4. If the diff is noisy or non-deterministic, fix the generator before committing.
5. Restore the producer's ownership and add a check that regeneration is clean.
6. Never patch the generated file to make a test pass; patch the source.

## Safe, risky and destructive

| Class | Examples | Rule |
|---|---|---|
| Safe read-only | Import scan, graph export, ownership lookup, entry-point resolution test | Record the command and result |
| Reversible write | Add a public entry, add a boundary rule, add a missing declaration | Review the diff |
| Structural | Move a package, split an app, change a contract producer, rename an entry | Owner approval and rollback plan |
| Destructive | Delete a package, rewrite published history, remove an entry without a window | Do not perform as a first step |

The user performs structural and destructive changes. This reference supplies the plan and the verification.

## Reporting template

```text
Scope: <repository, revision, paths>
Model: <node types and allowed matrix>
Violations: <path, specifier, consumer, intended edge>
Ownership: <owner, gaps, shadowed patterns>
Generated: <producer, output, reproducibility result>
Evidence: <commands and artifacts>
Unverified: <checks not run and why>
Next action: <exact step and owner>
```

Never report a boundary as fixed when only the documentation changed, and never report a consumer as verified when it was tested through a workspace path rather than the public entry.

## Sources

- Nx, *Enforce Module Boundaries*, living documentation — tag constraints and violation reporting. https://nx.dev/docs/features/enforce-module-boundaries — accessed 2026-12-08.
- GitHub, *About code owners*, living documentation — precedence, access requirements, syntax limits and branch protection. https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners — accessed 2026-12-08.
- Node.js, *Modules: Packages*, v26 documentation — encapsulation and subpath resolution. https://nodejs.org/api/packages.html — accessed 2026-12-08.
- Bazel, *Visibility* — target and load visibility failures. https://bazel.build/concepts/visibility — accessed 2026-12-08. Retrieved 2026-12-08.

# Architecture failure modes

## When to load this reference

Load when a boundary problem is already visible: a cycle, a god `shared/` folder, server code in a client bundle, a hydration mismatch, a broad barrel, a migration that will not converge, or a boundary that exists only in review comments. Use it to move from symptom to mechanism and a safe recovery.

## Diagnosis table

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Build fails with a circular import, or a value is `undefined` at module init | Two modules depend on each other's exports | `npx madge --circular src`, the bundler's cycle output, or import trace | Find the smallest edge that closes the cycle; move the shared contract down or invert the dependency |
| `shared/` contains checkout, invoice and account helpers | Shared became the default destination for anything reused twice | List consumers of each shared module; count real callers | Move feature-specific code back; keep shared domain-neutral; require two real consumers |
| Client bundle contains a database client or secret | A server module was imported through a barrel, alias or transitive dependency | Inspect the production bundle for the module and its env names; `rg` the import path | Remove the import, mark the module server-only, rotate the exposed secret, add a build guard |
| Server HTML and client markup differ | Time, randomness, locale, viewport, storage or invalid nesting used in render | Compare server HTML with the first client render; disable one source at a time | Make the first render deterministic; move the value to the server, a prop, or post-hydration |
| Import graph is clean on paper but the bundle grows | Wildcard barrels and dynamic imports pull unrelated modules | Compare entry chunks before and after; inspect the module graph for the chunk | Replace wildcard exports with explicit entries; re-measure |
| Every change touches many features | The slicing axis does not match where change happens | Count files changed per recent feature; look for cross-feature edges | Re-cut along feature or route lines; migrate one consumer at a time |
| The restructure has no working state | Whole-tree move combined with behavior changes | Check whether the app builds at any intermediate commit | Stop, restore a working slice, migrate with behavior unchanged |
| Abstractions exist with no consumer | Architecture astronautics: structure designed for imagined reuse | List current consumers of each abstraction | Return to the acceptance property; delete or defer what nothing needs |
| The boundary rule is documented but violated | No mechanical check, or the check is not in CI | Read the lint/CI config; introduce one known violation and see if it fails | Add the import/cycle rule in the same change, or label the boundary aspirational |
| Two teams edit the same module | Ownership was never assigned | Read code owners and review history | Name one owner per module or split the module along the change axis |

## Diagnostic commands

Use the project's tools where they exist; run these only when the dependency is installed.

```bash
npx madge --circular --extensions ts,tsx src
npx depcruise src --config .dependency-cruiser.js
rg -n "export \* from" src
rg -n "from ['\"].*(features|shared|server)" src
pnpm build
```

A command that is not installed fails loudly. Do not replace a missing graph result with an assumption. Record the command and its output, or record that it was unavailable.

## Recovery order

1. **Stop the unsafe change.** Do not keep moving files while the build is broken or a secret is exposed.
2. **Preserve evidence.** Capture the failing command, the cycle or import path, the bundle finding, and the smallest reproduction. Never paste secrets or customer data.
3. **Reduce the case.** Remove unrelated refactors until one edge, one module, or one route remains.
4. **Name the mechanism.** Cycle, wrong layer, server leak, nondeterministic render, barrel expansion, or unenforced rule. If you cannot name it, you are not ready to fix it.
5. **Apply the smallest fix at the right layer.** Move a contract down, split an entry, isolate a server module. Do not rewrite the tree to fix one import.
6. **Verify with the same tool that found the defect.** Cycle check, bundle inspection, hydration smoke test, or the boundary lint.
7. **Re-run the broader gate.** Type-check, lint, build, and relevant tests. Report anything that could not be exercised.

## Recovering a failed migration

| Situation | Safe move |
|---|---|
| Both old and new paths exist and diverge | Declare one owner, make the other delegate, then delete the duplicate |
| One consumer blocks the move | Keep the old path for that consumer only; record the owner and removal condition |
| Move changed behavior | Revert the behavior change, land the move alone, then reapply the change |
| New structure increases the entry bundle | Revert the slice; fix barrels or chunking before migrating more |
| Reviewers cannot verify the graph | Add the graph check first, then continue the migration |

## Stop conditions and reporting

Report `blocked` when:

- the framework, major version, or rendering model cannot be established;
- the graph tool or build is unavailable and the structural claim depends on it;
- a secret has leaked and rotation is not authorized;
- a cross-team boundary needs an owner decision;
- a migration needs production data or credentials that are unavailable.

State what was attempted, the exact command and error, the smallest decision or access needed, and what remains unverified. Never present a structural diagram as a completed change without an enforcement result.

## Sources

- MDN, *JavaScript frameworks and libraries*, last modified 2026-08-13. <https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Frameworks_libraries>
- web.dev, *Rendering on the web*, last updated 2026-01-05. <https://web.dev/articles/rendering-on-the-web>
- React documentation, *hydrateRoot*, accessed 2026-12-07. <https://react.dev/reference/react-dom/client/hydrateRoot>
- WHATWG, *HTML Living Standard*, accessed 2026-12-07. <https://html.spec.whatwg.org/>

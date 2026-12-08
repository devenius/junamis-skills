# Dependency direction, contracts and deep imports

## When to load this reference

Load when you are writing the allowed dependency direction, diagnosing a cycle, deciding where shared types or a generated client belongs, or defining what counts as a deep import. Use it with the main skill; task-runner `dependsOn` syntax stays in `monorepo-builds`.

## Direction model

Name layers by role, not by folder. A workable default:

| Layer | May depend on | Must not depend on |
|---|---|---|
| Application composition | Features, UI, domain, contracts, tooling | Another application |
| Service runtime | Domain, data, contracts, tooling | An application or another service's runtime |
| Domain | Contracts, lower-level domain packages | Application, UI, service runtime |
| Contract | Types and schemas only | Domain, UI, frameworks, database |
| Tooling | Build/test dependencies | Runtime code that ships |

The exact layer names are less important than three properties: the direction is acyclic, every edge is declared, and a lower layer never imports a higher one. A shared "common" layer between everything usually means the layers were not named.

## Cycle handling

A cycle is a design signal, not a configuration problem.

| Cycle shape | Likely cause | Fix |
|---|---|---|
| A ↔ B, both runtime | The split put one concept in two packages | Merge, or extract the shared concept into a third leaf |
| A → B for types, B → A for runtime | Types were not separated from behaviour | Move the shared types to a contract package |
| A → B for a test helper, B → A at runtime | Test code was placed in the production package | Move the helper to a fixture package |
| A → B via a generated client, B → A via a schema | Producer and consumer responsibilities are mixed | Give the schema and client one producer; invert the consumer edge |
| A → B via a path alias | An undeclared edge hidden by tooling | Resolve through a package entry or remove the alias |

Do not break a cycle by disabling the checker or by putting both packages in one build task. That hides the ordering problem and returns as a flaky build or a stale cache artifact.

## Shared types and contracts

| Decision | Choose when | Avoid |
|---|---|---|
| Types inside the producing package | The type is part of that package's public API and consumers already depend on it | Copying the type into consumers |
| Separate contract package | Multiple consumers need the type without the runtime, or the type describes an external boundary | Adding business logic to the contract |
| Generated client package | The contract is machine-generated and the producer controls releases | Hand-editing the generated output |
| Duplicated app-local type | The type is genuinely app-specific and will diverge | Calling the copies "shared" without an owner |

A contract package should be small enough to review in one sitting. It contains the schema or type, compatibility notes and the generated artifact, not a service client with retries, authentication and database access.

## Deep imports

Classify the specifier, not the intention:

| Specifier | Verdict | Why |
|---|---|---|
| `@acme/ui` | Public | Documented root entry |
| `@acme/ui/button` | Public only if documented | A subpath is a contract when the package supports it |
| `@acme/ui/src/button` | Deep import | Reaches internal source |
| `@acme/ui/dist/button.js` | Deep import | Depends on build layout |
| `../../other-package/src/index` | Deep import | Escapes the package boundary |
| `@acme/ui/internal/*` | Deep import unless explicitly exported | Internal namespace |

Enforcement options, strongest first:

1. **Package encapsulation.** The runtime package's `exports` map blocks unlisted paths. Use `nodejs-packaging` for the mechanics and test the packed result.
2. **Project visibility.** Bazel target visibility or an equivalent build-graph rule limits which packages may depend on a target.
3. **Tag or convention rule.** A lint rule or graph constraint maps node tags to allowed dependencies.
4. **Review rule.** A `CODEOWNERS` pattern and a documented convention; weakest because it depends on reviewer attention.

Use one automated mechanism per important boundary. A rule that only exists in documentation is a preference.

## Type-only edges

A type-only import can still create a real build and publication dependency if the declaration is emitted or the consumer needs the type at build time. Treat it as an edge:

- Put shared types in a contract package rather than importing them from an app.
- If the type is erased at runtime, confirm the packaged output does not require the source package.
- Do not use a path alias to hide a dependency that the published manifest must declare.
- Test the consumer's type resolution against the packed or built artifact, not only the workspace link.

## Generated clients

- The producer owns the schema, the generator version and the output.
- The generated package records its source version and generation command in a header or metadata file.
- Consumers import the generated public entry; they never regenerate it locally into their own source tree.
- A breaking schema change is a contract change: it needs the producer and a consumer representative in review.
- If the generated client is committed, the diff must be reproducible; if it is built, the build must be part of the task graph.

## Enforcement rollout

1. Write the matrix and the exception policy.
2. Add the check in report-only mode and capture the baseline.
3. Fix or expire the highest-risk violations.
4. Turn the check into a failing gate for new violations.
5. Remove the baseline when it reaches zero.
6. Re-check after any package split, merge or ownership change.

A gate that cannot explain its violation in one sentence will be disabled under delivery pressure. Configure the message to name the consumer, the dependency and the allowed alternative.

## Reporting template

State: the layer model; the matrix; the cycles found and their resolution; contract packages and producers; the deep-import rule and its enforcement; the baseline; and the checks not run.

## Sources

- Node.js, *Modules: Packages*, v26 documentation — `exports` encapsulation and subpath resolution. https://nodejs.org/api/packages.html — accessed 2026-12-08.
- Nx, *Enforce Module Boundaries*, living documentation — tag-based constraints and dependency rules. https://nx.dev/docs/features/enforce-module-boundaries — accessed 2026-12-08.
- Bazel, *Visibility* — target and transitive visibility, package groups and load visibility. https://bazel.build/concepts/visibility — accessed 2026-12-08.
- TypeScript, *Project References*, last updated 2026-12-07 — build-order edges and declaration boundaries. https://www.typescriptlang.org/docs/handbook/project-references.html — accessed 2026-12-08. Retrieved 2026-12-08.
